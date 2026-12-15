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
// - The key belongs to one Garmin account, so only one app login may use it:
//   GARMIN_OWNER_USER_ID (Vercel env, the owner's Supabase auth user id).
//   Any other login gets 403 garmin_not_owner; unset, every login gets 503
//   garmin_owner_not_set. Both happen before Garmin is called or anything is
//   written (decisions.md 2026-12-15).

import { createClient } from '@supabase/supabase-js'
import {
  ENDPOINTS,
  GARMIN_HOST,
  HISTORY_PAGE,
  SLEEP_DAY_PATH,
  TOKEN_PATH,
  activitiesFrom,
  addDays,
  appendLog,
  dailyHasData,
  datasetAnswered,
  datasetStatus,
  dateRange,
  describeShape,
  isIsoDate,
  logMessage,
  mapActivity,
  mapDaily,
  pickDay,
  planSyncWindow,
  rowForDatasets,
  tokenFrom,
} from '../_lib/garmin.js'

const TOKEN_TTL_MS = 23 * 60 * 60 * 1000 // Garmin's token lasts 24 h
const SLEEP_FALLBACK_CONCURRENCY = 2

class GarminError extends Error {
  constructor(code, status, message, datasets = null) {
    super(message ?? code)
    this.code = code
    this.status = status
    this.datasets = datasets
  }
}

const FAILURE_MESSAGES = {
  garmin_key_invalid: 'Garmin rejected the key',
  garmin_rate_limited: 'Limited by Garmin (429)',
  garmin_unavailable: 'No response from Garmin',
  garmin_unexpected_response: 'Garmin sent something unexpected',
  migration_missing: 'Health tables missing',
  sync_failed: 'Sync failed',
}

const BASE_STATE_COLUMNS = 'last_synced_date, last_synced_at'
const DETAIL_STATE_COLUMNS = 'datasets, log, history_offset, history_complete'

function isMissingTable(error) {
  const code = String(error?.code ?? '')
  return code === '42P01' || code === 'PGRST205'
}

/** add_health_sync_details.sql not run yet: the detail columns are missing. */
function isMissingColumn(error) {
  const code = String(error?.code ?? '')
  return code === '42703' || code === 'PGRST204'
}

/**
 * The user's sync state. `hasDetails` is false until the details migration
 * runs; the sync then works as before, without history import or the log.
 */
async function loadState(db, userId) {
  const query = (columns) =>
    db.from('health_sync_state').select(columns).eq('user_id', userId).eq('source', 'garmin').maybeSingle()
  let { data, error } = await query(`${BASE_STATE_COLUMNS}, ${DETAIL_STATE_COLUMNS}`)
  let hasDetails = true
  if (error && isMissingColumn(error)) {
    hasDetails = false
    ;({ data, error } = await query(BASE_STATE_COLUMNS))
  }
  if (error) {
    if (isMissingTable(error)) return { missingTable: true }
    throw error
  }
  return {
    exists: Boolean(data),
    hasDetails,
    datasets: data?.datasets && typeof data.datasets === 'object' ? data.datasets : {},
    log: Array.isArray(data?.log) ? data.log : [],
    historyOffset: Number.isInteger(data?.history_offset) ? data.history_offset : 0,
    historyComplete: data?.history_complete === true,
  }
}

/** Upsert the state row; the detail columns only when they exist. */
async function saveState(db, userId, state, { base, details }) {
  const row = { user_id: userId, source: 'garmin', ...base }
  const upsert = (r) => db.from('health_sync_state').upsert(r, { onConflict: 'user_id,source' })
  if (state.hasDetails) {
    const { error } = await upsert({ ...row, ...details })
    if (!error) return
    if (!isMissingColumn(error)) throw error
  }
  const { error } = await upsert(row)
  if (error) throw error
}

/** Saved `raw` per date for the sync window, to merge partial replies into. */
async function loadSavedRaw(db, userId, from, to) {
  const { data, error } = await db
    .from('health_daily')
    .select('date, raw')
    .eq('user_id', userId)
    .eq('source', 'garmin')
    .gte('date', from)
    .lte('date', to)
  if (error) throw error
  return new Map((data ?? []).map((r) => [r.date, r.raw]))
}

/** Per-dataset status plus when it last answered. */
function mergeDatasets(previous, statuses, syncedAt) {
  const out = { ...(previous && typeof previous === 'object' ? previous : {}) }
  for (const [name, status] of Object.entries(statuses)) {
    const before = out[name] && typeof out[name] === 'object' ? out[name] : {}
    out[name] = {
      status,
      last_ok_at: syncedAt && datasetAnswered(status) ? syncedAt : before.last_ok_at ?? null,
    }
  }
  return out
}

/** Supabase user ids are UUIDs; compare them trimmed and lower-case. */
function normaliseUserId(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : ''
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
    return { status: response.status, ok: response.ok, body: response.ok ? await readJson(response) : null }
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

    // Owner lock: checked before the key, Garmin and any database write.
    const ownerId = normaliseUserId(env.GARMIN_OWNER_USER_ID)
    if (!ownerId) {
      // The caller's own id only, so the owner can copy it into Vercel.
      return send(503, { error: 'garmin_owner_not_set', userId })
    }
    if (normaliseUserId(userId) !== ownerId) return send(403, { error: 'garmin_not_owner' })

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

    let stateForError = null
    try {
      const probe = url.searchParams.get('probe') === '1'
      if (!probe) {
        // Confirms the migration ran before calling Garmin, and reads the
        // history-import position when add_health_sync_details.sql has run.
        const state = await loadState(db, userId)
        if (state.missingTable) return send(409, { error: 'migration_missing' })
        stateForError = state
      }
      const token = await getGarminToken(apiKey)

      if (probe) {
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

      const state = stateForError
      const { from, to } = planSyncWindow(today)
      const days = dateRange(from, to)
      const statuses = {}

      // Sequential on purpose: four or five calls, gentle on an unpublished
      // rate limit. Each dataset fails on its own (a 429 on HRV keeps the
      // rest of the sync).
      const dailyReply = await garminGet(token, ENDPOINTS.daily({ from, to }))
      statuses.daily = datasetStatus(dailyReply.status, dailyReply.body)
      const hrvReply = await garminGet(token, ENDPOINTS.hrv({ from, to }))
      statuses.hrv = datasetStatus(hrvReply.status, hrvReply.body)
      const sleepReply = await garminGet(token, ENDPOINTS.sleep({ from, to }))
      statuses.sleep = datasetStatus(sleepReply.status, sleepReply.body)
      let sleep = sleepReply.ok ? sleepReply.body : null
      const sleepMatched = days.some((date) => pickDay(sleep, date) != null)
      // Range call refused (not rate-limited) or no night matched a date:
      // fall back to one night at a time (the path proven on production).
      if (!sleepMatched && sleepReply.status !== 429 && sleepReply.status < 500) {
        const nights = await mapLimit(days, SLEEP_FALLBACK_CONCURRENCY, (date) =>
          garminGet(token, SLEEP_DAY_PATH(date)),
        )
        sleep = nights
          .map((n, i) =>
            n.ok && n.body && typeof n.body === 'object'
              ? { ...n.body, calendarDate: n.body.calendarDate ?? days[i] }
              : null,
          )
          .filter(Boolean)
        if (sleep.length) statuses.sleep = 'ok'
        else if (nights.some((n) => n.status === 429)) statuses.sleep = 'rate_limited'
        else if (nights.every((n) => n.ok)) statuses.sleep = 'empty'
        else statuses.sleep = `failed:${nights.find((n) => !n.ok)?.status ?? 0}`
      }

      const activitiesReply = await garminGet(token, ENDPOINTS.activities({ start: 0, limit: 30 }))
      statuses.activities = datasetStatus(activitiesReply.status, activitiesReply.body)

      // History import: one older page per sync until Garmin returns a short one.
      let historyRows = []
      let historyOffset = state.historyOffset
      let historyComplete = state.historyComplete
      if (state.hasDetails && !historyComplete && datasetAnswered(statuses.activities)) {
        const page = await garminGet(token, ENDPOINTS.activities({ start: historyOffset, limit: HISTORY_PAGE }))
        if (page.ok) {
          const list = activitiesFrom(page.body)
          historyRows = list.map(mapActivity).filter(Boolean)
          historyOffset += list.length
          historyComplete = list.length < HISTORY_PAGE
        }
      }

      const answered = Object.fromEntries(Object.entries(statuses).map(([k, v]) => [k, datasetAnswered(v)]))
      if (!Object.values(answered).some(Boolean)) {
        // Nothing answered: a failed sync, reported as before.
        const limited = Object.values(statuses).includes('rate_limited')
        throw new GarminError(
          limited ? 'garmin_rate_limited' : 'garmin_unavailable',
          502,
          limited ? 'Garmin returned 429 for every dataset' : 'Garmin did not answer any dataset',
          statuses,
        )
      }

      const syncedAt = now().toISOString()
      const savedRaw = await loadSavedRaw(db, userId, from, to)
      const dailyRows = days
        .map((date) => mapDaily(date, { daily: dailyReply.ok ? dailyReply.body : null, sleep, hrv: hrvReply.ok ? hrvReply.body : null }))
        .map((row) => rowForDatasets(row, answered, savedRaw.get(row.date)))
        .filter(dailyHasData)
        .map((row) => ({ ...row, user_id: userId, updated_at: syncedAt }))

      const recent = answered.activities
        ? activitiesFrom(activitiesReply.body)
            .map(mapActivity)
            .filter((w) => w && (!w.started_at || w.started_at.slice(0, 10) >= from))
        : []
      // One row per activity even when the recent list and history page overlap.
      const byId = new Map()
      for (const w of [...historyRows, ...recent]) byId.set(w.external_id, w)
      const workoutRows = [...byId.values()].map((w) => ({ ...w, user_id: userId, updated_at: syncedAt }))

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

      const { outcome, message } = logMessage(statuses)
      const datasets = mergeDatasets(state.datasets, statuses, syncedAt)
      await saveState(db, userId, state, {
        base: {
          last_synced_date: to,
          last_synced_at: syncedAt,
          last_error: null,
          updated_at: syncedAt,
        },
        details: {
          datasets,
          log: appendLog(state.log, { at: syncedAt, outcome, message }),
          history_offset: historyOffset,
          history_complete: historyComplete,
        },
      })

      return send(200, {
        ok: true,
        partial: outcome !== 'ok',
        from,
        to,
        days: dailyRows.length,
        workouts: workoutRows.length,
        datasets: statuses,
        history: state.hasDetails ? { offset: historyOffset, complete: historyComplete } : null,
        lastSyncedAt: syncedAt,
      })
    } catch (err) {
      const code = err instanceof GarminError ? err.code : isMissingTable(err) ? 'migration_missing' : 'sync_failed'
      const at = now().toISOString()
      // Best-effort: remember the failure so the app can show it.
      if (stateForError && !stateForError.missingTable) {
        const failed = err instanceof GarminError && err.datasets ? err.datasets : null
        await saveState(db, userId, stateForError, {
          base: { last_error: code, updated_at: at },
          details: {
            log: appendLog(stateForError.log, { at, outcome: 'failed', message: FAILURE_MESSAGES[code] ?? 'Sync failed' }),
            ...(failed ? { datasets: mergeDatasets(stateForError.datasets, failed, null) } : {}),
          },
        }).catch(() => {})
      } else {
        await db
          .from('health_sync_state')
          .upsert({ user_id: userId, source: 'garmin', last_error: code, updated_at: at }, { onConflict: 'user_id,source' })
          .then(
            () => {},
            () => {},
          )
      }
      const status = err instanceof GarminError ? err.status : code === 'migration_missing' ? 409 : 500
      // `detail` carries Garmin's status code and path, never the key or token.
      const detail = err instanceof GarminError ? err.message : undefined
      console.error('[garmin/sync]', code, detail ?? err?.message ?? err)
      const payload = { error: code }
      if (detail) payload.detail = detail
      if (err instanceof GarminError && err.datasets) payload.datasets = err.datasets
      return send(status, payload)
    }
  }
}

export default createHandler()
