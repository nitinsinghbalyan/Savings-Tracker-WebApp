// POST /api/garmin/sync — pull the signed-in user's Garmin data into Supabase.
// GET  /api/garmin/sync?probe=1 — check each Garmin endpoint (status + field
//                                 names only, no values) for the same user.
//
// Security model (decisions.md 2026-12-13):
// - The Garmin Personal API key lives only in the GARMIN_PERSONAL_API_KEY
//   env var on Vercel. It never reaches the browser or the repo.
// - The caller must send their Supabase access token. Every database write
//   goes through a client carrying that token, so row-level security
//   (user_id = auth.uid()) applies — there is no service-role key.

import { createClient } from '@supabase/supabase-js'
import {
  ENDPOINTS,
  addDays,
  GARMIN_HOST,
  SLEEP_DAY_PATH,
  TOKEN_PATH,
  activitiesFrom,
  dailyHasData,
  dateRange,
  describeShape,
  isIsoDate,
  mapActivity,
  mapDaily,
  pickDay,
  planSyncWindow,
  tokenFrom,
} from '../_lib/garmin.js'

const TOKEN_TTL_MS = 23 * 60 * 60 * 1000 // Garmin's token lasts 24 h
const SLEEP_FALLBACK_CONCURRENCY = 2

class GarminError extends Error {
  constructor(code, status, message) {
    super(message ?? code)
    this.code = code
    this.status = status
  }
}

function isMissingTable(error) {
  const code = String(error?.code ?? '')
  return code === '42P01' || code === 'PGRST205'
}

async function readJson(response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export function createHandler({
  fetchImpl = globalThis.fetch,
  createClientImpl = createClient,
  env = process.env,
  now = () => new Date(),
} = {}) {
  let tokenCache = null // { key, token, expiresAt } — per warm instance

  async function getGarminToken(apiKey) {
    if (tokenCache && tokenCache.key === apiKey && tokenCache.expiresAt > now().getTime()) {
      return tokenCache.token
    }
    let response = await fetchImpl(`${GARMIN_HOST}${TOKEN_PATH}`, {
      method: 'POST',
      headers: { Authorization: `ApiKey ${apiKey}`, Accept: '*/*' },
    })
    if (response.status === 405) {
      response = await fetchImpl(`${GARMIN_HOST}${TOKEN_PATH}`, {
        method: 'GET',
        headers: { Authorization: `ApiKey ${apiKey}`, Accept: '*/*' },
      })
    }
    if (response.status === 401 || response.status === 403) {
      throw new GarminError('garmin_key_invalid', 502, `Garmin token endpoint returned ${response.status}`)
    }
    if (!response.ok) {
      throw new GarminError('garmin_unavailable', 502, `Garmin token endpoint returned ${response.status}`)
    }
    const token = tokenFrom(await readJson(response))
    if (!token) throw new GarminError('garmin_unexpected_response', 502, 'No token in Garmin response')
    tokenCache = { key: apiKey, token, expiresAt: now().getTime() + TOKEN_TTL_MS }
    return token
  }

  async function garminGet(token, path) {
    const response = await fetchImpl(`${GARMIN_HOST}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    if (response.status === 401 || response.status === 403) {
      tokenCache = null
      throw new GarminError('garmin_key_invalid', 502, `Garmin returned ${response.status} for ${path.split('?')[0]}`)
    }
    if (response.status === 429) {
      throw new GarminError('garmin_rate_limited', 502, `Garmin returned 429 for ${path.split('?')[0]}`)
    }
    return { status: response.status, ok: response.ok, body: response.ok ? await readJson(response) : null }
  }

  /** Fetch one endpoint, tolerating a 404/5xx for that day (returns null). */
  async function tryGet(token, path) {
    const { ok, body } = await garminGet(token, path)
    return ok ? body : null
  }

  async function mapLimit(items, limit, fn) {
    const out = new Array(items.length)
    let next = 0
    async function worker() {
      while (next < items.length) {
        const i = next++
        out[i] = await fn(items[i], i)
      }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
    return out
  }

  return async function handler(req, res) {
    const send = (status, body) => {
      res.statusCode = status
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cache-Control', 'no-store')
      res.end(JSON.stringify(body))
    }

    if (req.method !== 'POST' && req.method !== 'GET') {
      res.setHeader('Allow', 'GET, POST')
      return send(405, { error: 'method_not_allowed' })
    }

    const auth = String(req.headers?.authorization ?? '')
    const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
    if (!jwt) return send(401, { error: 'not_signed_in' })

    const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL
    const supabaseAnonKey = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY
    if (!supabaseUrl || !supabaseAnonKey) return send(500, { error: 'server_misconfigured' })

    const db = createClientImpl(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
    const { data: userData, error: userError } = await db.auth.getUser(jwt)
    const userId = userData?.user?.id
    if (userError || !userId) return send(401, { error: 'not_signed_in' })

    const apiKey = env.GARMIN_PERSONAL_API_KEY
    if (!apiKey) return send(503, { error: 'garmin_not_configured' })

    const url = new URL(req.url ?? '/', 'http://localhost')
    let body = {}
    if (req.method === 'POST') {
      if (req.body && typeof req.body === 'object') body = req.body
      else if (typeof req.body === 'string' && req.body) {
        try {
          body = JSON.parse(req.body)
        } catch {
          body = {}
        }
      }
    }
    // The browser sends its local date: Garmin days are local calendar days,
    // and the server clock is UTC (India is +5:30).
    const clientToday = body.today ?? url.searchParams.get('today')
    const today = isIsoDate(clientToday) ? clientToday : now().toISOString().slice(0, 10)

    try {
      const token = await getGarminToken(apiKey)

      if (url.searchParams.get('probe') === '1') {
        const day = isIsoDate(url.searchParams.get('date'))
          ? url.searchParams.get('date')
          : new Date(new Date(`${today}T00:00:00Z`).getTime() - 86400000).toISOString().slice(0, 10)
        const checks = {}
        for (const [name, build] of Object.entries(ENDPOINTS)) {
          const path =
            name === 'activities' ? build({ start: 0, limit: 3 }) : build({ from: addDays(day, -1), to: day })
          try {
            const r = await garminGet(token, path)
            checks[name] = { path, status: r.status, shape: describeShape(r.body) }
          } catch (err) {
            checks[name] = { path, error: err.code ?? 'failed' }
          }
        }
        return send(200, { probe: true, date: day, token: 'ok', checks })
      }

      // Confirms the migration ran before calling Garmin.
      const { error: stateError } = await db
        .from('health_sync_state')
        .select('last_synced_date')
        .eq('user_id', userId)
        .eq('source', 'garmin')
        .maybeSingle()
      if (stateError) {
        if (isMissingTable(stateError)) return send(409, { error: 'migration_missing' })
        throw stateError
      }

      const { from, to } = planSyncWindow(today)
      const days = dateRange(from, to)

      // Sequential on purpose: four calls, gentle on an unpublished rate limit.
      const daily = await tryGet(token, ENDPOINTS.daily({ from, to }))
      const hrv = await tryGet(token, ENDPOINTS.hrv({ from, to }))
      let sleep = await tryGet(token, ENDPOINTS.sleep({ from, to }))
      if (!days.some((date) => pickDay(sleep, date) != null)) {
        // Range call refused, or no night in it could be matched to a date:
        // fall back to one night at a time (the path proven on production).
        const nights = await mapLimit(days, SLEEP_FALLBACK_CONCURRENCY, (date) =>
          tryGet(token, SLEEP_DAY_PATH(date)),
        )
        sleep = nights
          .map((n, i) => (n && typeof n === 'object' ? { ...n, calendarDate: n.calendarDate ?? days[i] } : null))
          .filter(Boolean)
      }

      const dailyRows = days
        .map((date) => mapDaily(date, { daily, sleep, hrv }))
        .filter(dailyHasData)
        .map((row) => ({ ...row, user_id: userId, updated_at: now().toISOString() }))

      const activitiesPayload = await tryGet(token, ENDPOINTS.activities({ start: 0, limit: 30 }))
      const workoutRows = activitiesFrom(activitiesPayload)
        .map(mapActivity)
        .filter((w) => w && (!w.started_at || w.started_at.slice(0, 10) >= from))
        .map((w) => ({ ...w, user_id: userId, updated_at: now().toISOString() }))

      if (dailyRows.length) {
        const { error } = await db
          .from('health_daily')
          .upsert(dailyRows, { onConflict: 'user_id,source,date' })
        if (error) throw error
      }
      if (workoutRows.length) {
        const { error } = await db
          .from('health_workouts')
          .upsert(workoutRows, { onConflict: 'user_id,source,external_id' })
        if (error) throw error
      }

      const syncedAt = now().toISOString()
      const { error: saveStateError } = await db.from('health_sync_state').upsert(
        {
          user_id: userId,
          source: 'garmin',
          last_synced_date: to,
          last_synced_at: syncedAt,
          last_error: null,
          updated_at: syncedAt,
        },
        { onConflict: 'user_id,source' },
      )
      if (saveStateError) throw saveStateError

      return send(200, {
        ok: true,
        from,
        to,
        days: dailyRows.length,
        workouts: workoutRows.length,
        lastSyncedAt: syncedAt,
      })
    } catch (err) {
      const code = err instanceof GarminError ? err.code : isMissingTable(err) ? 'migration_missing' : 'sync_failed'
      // Best-effort: remember the failure so the app can show it.
      await db
        .from('health_sync_state')
        .upsert(
          {
            user_id: userId,
            source: 'garmin',
            last_error: code,
            updated_at: now().toISOString(),
          },
          { onConflict: 'user_id,source' },
        )
        .then(
          () => {},
          () => {},
        )
      const status = err instanceof GarminError ? err.status : code === 'migration_missing' ? 409 : 500
      // `detail` carries Garmin's status code and path, never the key or token.
      const detail = err instanceof GarminError ? err.message : undefined
      console.error('[garmin/sync]', code, detail ?? err?.message ?? err)
      return send(status, detail ? { error: code, detail } : { error: code })
    }
  }
}

export default createHandler()
