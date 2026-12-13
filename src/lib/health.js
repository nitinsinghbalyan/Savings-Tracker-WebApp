import { format, subDays } from 'date-fns'
import { supabase } from './supabase'
import { requireUserId } from './auth'
import { assertNoError, isMissingRelationError } from './errors'

// Health (beta): Garmin data written by api/garmin/sync.js. Reads are
// bounded, and a missing table (add_health_tables.sql not run yet) reads as
// empty so the page can explain the setup instead of erroring.

/** Re-sync automatically when the last sync is older than this. */
export const GARMIN_AUTO_SYNC_AFTER_MS = 6 * 60 * 60 * 1000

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

/** Ask the server to pull new Garmin data. Resolves to the server's summary. */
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

export async function syncGarmin() {
  const today = format(new Date(), 'yyyy-MM-dd')
  const payload = await callSyncRoute({ method: 'POST', body: { today } })
  if (!payload?.ok) throw new HealthSyncError(payload?.error ?? 'sync_failed')
  return payload
}

/**
 * `?probe=1`: each Garmin endpoint's status and field names for yesterday —
 * never values. Used once after setup to confirm the endpoint paths.
 */
export async function probeGarmin() {
  const today = format(new Date(), 'yyyy-MM-dd')
  return callSyncRoute({ method: 'GET', query: `?probe=1&today=${today}` })
}

export async function getGarminSyncState() {
  const userId = await requireUserId()
  const { data, error } = await supabase
    .from('health_sync_state')
    .select('last_synced_date, last_synced_at, last_error')
    .eq('user_id', userId)
    .eq('source', 'garmin')
    .maybeSingle()
  if (error && isMissingRelationError(error)) return { missingTables: true }
  assertNoError(error, 'Failed to load Garmin status')
  return data ?? null
}

export async function getHealthDaily({ days = 14 } = {}) {
  const userId = await requireUserId()
  const since = format(subDays(new Date(), days - 1), 'yyyy-MM-dd')
  const { data, error } = await supabase
    .from('health_daily')
    .select(
      'date, steps, active_kcal, resting_hr, sleep_minutes, sleep_score, hrv_avg, body_battery_high, body_battery_low, stress_avg',
    )
    .eq('user_id', userId)
    .eq('source', 'garmin')
    .gte('date', since)
    .order('date', { ascending: false })
    .limit(days)
  if (error && isMissingRelationError(error)) return []
  assertNoError(error, 'Failed to load health data')
  return data ?? []
}

export async function getHealthWorkouts({ limit = 20 } = {}) {
  const userId = await requireUserId()
  const { data, error } = await supabase
    .from('health_workouts')
    .select('external_id, started_at, type, name, duration_s, distance_m, kcal, avg_hr')
    .eq('user_id', userId)
    .eq('source', 'garmin')
    .order('started_at', { ascending: false })
    .limit(limit)
  if (error && isMissingRelationError(error)) return []
  assertNoError(error, 'Failed to load workouts')
  return data ?? []
}

/** Auto-sync when never synced or the last sync is older than the threshold. */
export function shouldAutoSync(state, now = Date.now()) {
  if (state?.missingTables) return false
  if (!state?.last_synced_at) return true
  return now - new Date(state.last_synced_at).getTime() > GARMIN_AUTO_SYNC_AFTER_MS
}

export function formatDuration(seconds) {
  if (seconds == null) return '—'
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}

export function formatWorkoutType(type) {
  if (!type) return 'Workout'
  return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}
