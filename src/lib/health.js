import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { supabase } from './supabase'
import { requireUserId } from './auth'
import { assertNoError, isMissingRelationError } from './errors'

// Health: Garmin data written by api/garmin/sync.js. Reads are bounded, and a
// missing table (add_health_tables.sql not run yet) reads as empty so the
// screens can explain the setup instead of erroring.

// ---------------------------------------------------------------- errors

export const SYNC_ERROR_MESSAGES = {
  not_signed_in: 'Your session has expired. Sign in again and retry.',
  garmin_not_configured:
    'Garmin is not connected yet. Create a Personal API key in Garmin Connect and add it to Vercel as GARMIN_PERSONAL_API_KEY.',
  garmin_key_invalid:
    'Garmin rejected the API key. It may have expired: create a new key in Garmin Connect and replace GARMIN_PERSONAL_API_KEY in Vercel.',
  garmin_rate_limited: 'Garmin asked us to slow down. Try again in a few minutes.',
  garmin_unavailable: 'Garmin did not respond. Try again later.',
  garmin_unexpected_response: 'Garmin sent something unexpected. The connection needs a fix on our side.',
  migration_missing: 'The health tables are not set up. Run supabase/add_health_tables.sql in the Supabase SQL editor.',
  server_misconfigured: 'The server is missing its Supabase settings.',
  sync_failed: 'Sync failed. Try again in a moment.',
  network: 'Could not reach the server. Check your connection and retry.',
}

export function syncErrorMessage(code) {
  return SYNC_ERROR_MESSAGES[code] ?? SYNC_ERROR_MESSAGES.sync_failed
}

export class HealthSyncError extends Error {
  constructor(code, detail = null) {
    super(syncErrorMessage(code))
    this.code = code
    this.detail = detail // e.g. "Garmin token endpoint returned 404" — no secrets
  }
}

// ---------------------------------------------------------------- auto-sync settings

export const AUTO_SYNC_INTERVALS = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: 'Every hour' },
  { minutes: 180, label: '3 hours' },
]

const PREFS_KEY = 'garmin-auto-sync'
const DEFAULT_PREFS = { intervalMin: 60, onOpen: true }

/** Per-device auto-sync preference (localStorage; defaults when unavailable). */
export function readAutoSyncPrefs() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? 'null')
    const intervalMin = AUTO_SYNC_INTERVALS.some((i) => i.minutes === parsed?.intervalMin)
      ? parsed.intervalMin
      : DEFAULT_PREFS.intervalMin
    return { intervalMin, onOpen: typeof parsed?.onOpen === 'boolean' ? parsed.onOpen : DEFAULT_PREFS.onOpen }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

export function saveAutoSyncPrefs(prefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // Private mode / storage blocked: the choice lasts for this visit only.
  }
}

// ---------------------------------------------------------------- sync route

async function callSyncRoute({ method, query = '', body }) {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token
  if (!token) throw new HealthSyncError('not_signed_in')

  let response
  try {
    response = await fetch(`/api/garmin/sync${query}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new HealthSyncError('network')
  }
  const payload = await response.json().catch(() => null)
  if (!response.ok) throw new HealthSyncError(payload?.error ?? 'sync_failed', payload?.detail ?? null)
  return payload
}

// One sync at a time across the app: the open-app sync, the Health tab and
// the Sync now button share the same request.
let inflight = null
let lastAttemptAt = 0
const listeners = new Set()

/** Listen for sync start/end: fn({ type: 'start' }) / fn({ type: 'end', result, error }). */
export function subscribeGarminSync(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function isGarminSyncing() {
  return inflight != null
}

export function getLastSyncAttemptAt() {
  return lastAttemptAt
}

function emit(event) {
  for (const fn of listeners) {
    try {
      fn(event)
    } catch {
      // A listener's own failure must not break the others.
    }
  }
}

export function syncGarmin() {
  if (inflight) return inflight
  lastAttemptAt = Date.now()
  const today = format(new Date(), 'yyyy-MM-dd')
  inflight = callSyncRoute({ method: 'POST', body: { today } })
    .then((payload) => {
      if (!payload?.ok) throw new HealthSyncError(payload?.error ?? 'sync_failed')
      return payload
    })
    .then(
      (result) => {
        inflight = null
        emit({ type: 'end', result, error: null })
        return result
      },
      (error) => {
        inflight = null
        emit({ type: 'end', result: null, error })
        throw error
      },
    )
  emit({ type: 'start' })
  return inflight
}

/**
 * `?probe=1`: each Garmin endpoint's status and field names for yesterday —
 * never values.
 */
export async function probeGarmin() {
  const today = format(new Date(), 'yyyy-MM-dd')
  return callSyncRoute({ method: 'GET', query: `?probe=1&today=${today}` })
}

// ---------------------------------------------------------------- sync state

const BASE_STATE = 'last_synced_date, last_synced_at, last_error'
const DETAIL_STATE = 'datasets, log, history_offset, history_complete, key_expires_on'

function isMissingColumn(error) {
  const code = String(error?.code ?? '')
  return code === '42703' || code === 'PGRST204'
}

/**
 * The Garmin sync row. `{ missingTables: true }` before add_health_tables.sql;
 * `hasDetails: false` before add_health_sync_details.sql.
 */
export async function getGarminSyncState() {
  const userId = await requireUserId()
  const query = (columns) =>
    supabase.from('health_sync_state').select(columns).eq('user_id', userId).eq('source', 'garmin').maybeSingle()
  let { data, error } = await query(`${BASE_STATE}, ${DETAIL_STATE}`)
  let hasDetails = true
  if (error && isMissingColumn(error)) {
    hasDetails = false
    ;({ data, error } = await query(BASE_STATE))
  }
  if (error && isMissingRelationError(error)) return { missingTables: true }
  assertNoError(error, 'Failed to load Garmin status')
  return { ...(data ?? {}), exists: Boolean(data), hasDetails }
}

/** Save the key's expiry date (typed by the user; Garmin does not expose it). */
export async function saveKeyExpiry(date) {
  const userId = await requireUserId()
  const { error } = await supabase
    .from('health_sync_state')
    .upsert(
      { user_id: userId, source: 'garmin', key_expires_on: date || null, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,source' },
    )
  assertNoError(error, 'Failed to save the key expiry')
}

const ANSWERED = new Set(['ok', 'empty'])

/** Datasets whose last sync did not answer (rate-limited or failed). */
export function failedDatasets(state) {
  const datasets = state?.datasets && typeof state.datasets === 'object' ? state.datasets : {}
  return Object.entries(datasets)
    .filter(([, v]) => v && typeof v === 'object' && v.status && !ANSWERED.has(v.status))
    .map(([name, v]) => ({ name, status: v.status, lastOkAt: v.last_ok_at ?? null }))
}

export const KEY_WARN_DAYS = 14

/** Days until the key expires (negative once past), or null when unknown. */
export function keyDaysLeft(state, today = new Date()) {
  if (!state?.key_expires_on) return null
  return differenceInCalendarDays(parseISO(state.key_expires_on), today)
}

/**
 * One of: setup · syncing · never · failed · expiring · partial · ok —
 * drives the status chip and the Sync screen's hero.
 */
export function syncStatusOf(state, { syncing = false, today = new Date() } = {}) {
  if (state?.missingTables) return 'setup'
  if (syncing) return 'syncing'
  if (state?.last_error) return 'failed'
  if (!state?.last_synced_at) return 'never'
  const left = keyDaysLeft(state, today)
  if (left != null && left <= KEY_WARN_DAYS) return 'expiring'
  if (failedDatasets(state).length) return 'partial'
  return 'ok'
}

const RETRY_PARTIAL_MIN = 30
const MIN_ATTEMPT_GAP_MS = 10 * 60 * 1000

/**
 * Auto-sync when the last sync is older than the chosen interval (30 min at
 * most after a partial sync), never more than once per 10 minutes.
 */
export function shouldAutoSync(state, { intervalMin = DEFAULT_PREFS.intervalMin, now = Date.now(), lastAttempt = lastAttemptAt } = {}) {
  if (!state || state.missingTables) return false
  if (lastAttempt && now - lastAttempt < MIN_ATTEMPT_GAP_MS) return false
  if (!state.last_synced_at) return true
  const minutes = failedDatasets(state).length ? Math.min(intervalMin, RETRY_PARTIAL_MIN) : intervalMin
  return now - new Date(state.last_synced_at).getTime() > minutes * 60 * 1000
}

// ---------------------------------------------------------------- reads

const DAY_COLUMNS =
  'date, steps, active_kcal, resting_hr, sleep_minutes, sleep_score, hrv_avg, body_battery_high, body_battery_low, stress_avg, raw'

/** health_daily rows from `from` to `to` (inclusive ISO dates), oldest first. */
export async function getHealthDays({ from, to }) {
  const userId = await requireUserId()
  const { data, error } = await supabase
    .from('health_daily')
    .select(DAY_COLUMNS)
    .eq('user_id', userId)
    .eq('source', 'garmin')
    .gte('date', from)
    .lte('date', to)
    .order('date', { ascending: true })
    .limit(400)
  if (error && isMissingRelationError(error)) return []
  assertNoError(error, 'Failed to load health data')
  return data ?? []
}

// Light columns plus the climb out of `raw` (a JSON path, not the whole blob).
const WORKOUT_COLUMNS = 'id, external_id, started_at, type, name, duration_s, distance_m, kcal, avg_hr, climb:raw->elevationGain'
const PAGE = 1000

/**
 * Workouts started in [from, to) (ISO timestamps, either optional), newest
 * first. Pages through PostgREST's row cap so a long history loads whole.
 */
export async function getWorkouts({ from, to } = {}) {
  const userId = await requireUserId()
  const out = []
  for (let offset = 0; offset < 50 * PAGE; offset += PAGE) {
    let query = supabase
      .from('health_workouts')
      .select(WORKOUT_COLUMNS)
      .eq('user_id', userId)
      .eq('source', 'garmin')
    if (from) query = query.gte('started_at', from)
    if (to) query = query.lt('started_at', to)
    const { data, error } = await query
      .order('started_at', { ascending: false })
      .range(offset, offset + PAGE - 1)
    if (error && isMissingRelationError(error)) return []
    assertNoError(error, 'Failed to load workouts')
    out.push(...(data ?? []))
    if (!data || data.length < PAGE) break
  }
  return out
}

export async function getLatestWorkout() {
  const userId = await requireUserId()
  const { data, error } = await supabase
    .from('health_workouts')
    .select(WORKOUT_COLUMNS)
    .eq('user_id', userId)
    .eq('source', 'garmin')
    .order('started_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error && isMissingRelationError(error)) return null
  assertNoError(error, 'Failed to load the latest workout')
  return data ?? null
}

/** One workout with its full Garmin summary (`raw`). */
export async function getWorkout(id) {
  const userId = await requireUserId()
  const { data, error } = await supabase
    .from('health_workouts')
    .select('id, external_id, started_at, type, name, duration_s, distance_m, kcal, avg_hr, raw, updated_at')
    .eq('user_id', userId)
    .eq('id', id)
    .maybeSingle()
  if (error && isMissingRelationError(error)) return null
  // An id that is not a uuid reads as "not found", not as an error.
  if (error && String(error.code) === '22P02') return null
  assertNoError(error, 'Failed to load the workout')
  return data ?? null
}

/** How many workouts are stored and the oldest one's start (history import). */
export async function getWorkoutStats() {
  const userId = await requireUserId()
  const [{ count, error: countError }, { data: oldest, error: oldestError }] = await Promise.all([
    supabase
      .from('health_workouts')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('source', 'garmin'),
    supabase
      .from('health_workouts')
      .select('started_at')
      .eq('user_id', userId)
      .eq('source', 'garmin')
      .not('started_at', 'is', null)
      .order('started_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ])
  const error = countError ?? oldestError
  if (error && isMissingRelationError(error)) return { count: 0, oldest: null }
  assertNoError(error, 'Failed to load workout totals')
  return { count: count ?? 0, oldest: oldest?.started_at ?? null }
}
