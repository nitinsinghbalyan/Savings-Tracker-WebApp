// Garmin Connect Personal API helpers for api/garmin/sync.js.
// Files under api/_lib are not routes (Vercel skips `_` paths).
//
// Paths follow Garmin's official client (github.com/garmin/connect-personal-api-python,
// README endpoint table) and the Personal API docs:
// https://developer.garmin.com/gc-developer-program/personal/swagger-docs/
// They stay in ONE map; `?probe=1` on the sync route reports each one's
// status + field names so a wrong one can be fixed here.

export const GARMIN_HOST = 'https://personal.connectapi.garmin.com'
export const TOKEN_PATH = '/personalapitoken-service/personal-api/personal-api-key/token'

// Range endpoints: one call covers the whole window (a per-day loop made ~90
// calls on the first sync and Garmin answered 429). Field names verified
// against github.com/Samiu1/garmin-connect-mcp src/tools/health.ts.
export const ENDPOINTS = {
  daily: ({ from, to }) => `/usersummary-service/v2/dailysummaries?startDate=${from}&endDate=${to}`,
  sleep: ({ from, to }) => `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${from}&endDate=${to}`,
  hrv: ({ from, to }) => `/hrv-service/hrv/daily/${from}/${to}`,
  activities: ({ start = 0, limit = 20 } = {}) =>
    `/activitylist-service/activities/search/activities?start=${start}&limit=${limit}`,
}

/** Fallback when the sleep range call fails: one night at a time (proven path). */
export const SLEEP_DAY_PATH = (date) => `/sleep-service/sleep/dailySleep?date=${date}`

export const SYNC_DAYS = 30

/** Older activity summaries pulled per sync until Garmin returns a short page. */
export const HISTORY_PAGE = 100

/** Recent syncs kept in health_sync_state.log. */
export const LOG_LIMIT = 10

/**
 * Which health_daily columns each dataset owns. A partial sync writes only
 * the columns of datasets that answered, so a 429 on HRV never blanks the
 * HRV already saved.
 */
export const DATASET_FIELDS = {
  daily: ['steps', 'active_kcal', 'resting_hr', 'stress_avg', 'body_battery_high', 'body_battery_low'],
  sleep: ['sleep_minutes', 'sleep_score'],
  hrv: ['hrv_avg'],
}

export const DATASET_LABELS = {
  daily: 'Daily stats',
  sleep: 'Sleep',
  hrv: 'HRV',
  activities: 'Activities',
}

/** `ok` | `empty` | `rate_limited` | `failed:<status>` from one Garmin reply. */
export function datasetStatus(status, body) {
  if (status === 429) return 'rate_limited'
  if (status < 200 || status >= 300) return `failed:${status}`
  if (body == null) return 'empty'
  if (Array.isArray(body)) return body.length ? 'ok' : 'empty'
  if (typeof body === 'object') return Object.keys(body).length ? 'ok' : 'empty'
  return 'ok'
}

/** True when the dataset answered (with or without data). */
export function datasetAnswered(status) {
  return status === 'ok' || status === 'empty'
}

/**
 * Keep only the columns of datasets that answered, plus `raw` merged over the
 * day's saved raw (so a failed dataset keeps its last good copy).
 */
export function rowForDatasets(row, answered, savedRaw = null) {
  const out = { date: row.date, source: row.source }
  const raw = savedRaw && typeof savedRaw === 'object' ? { ...savedRaw } : {}
  for (const [name, fields] of Object.entries(DATASET_FIELDS)) {
    if (!answered[name]) continue
    for (const f of fields) out[f] = row[f]
    raw[name] = row.raw?.[name] ?? null
  }
  out.raw = raw
  return out
}

/** One line for the Recent syncs list. Statuses only, never values. */
export function logMessage(datasets) {
  const entries = Object.entries(datasets)
  const limited = entries.filter(([, s]) => s === 'rate_limited').map(([n]) => DATASET_LABELS[n] ?? n)
  const failed = entries.filter(([, s]) => String(s).startsWith('failed')).map(([n]) => DATASET_LABELS[n] ?? n)
  if (!limited.length && !failed.length) return { outcome: 'ok', message: 'All data synced' }
  const parts = []
  if (limited.length) parts.push(`${limited.join(', ')}: limited by Garmin (429)`)
  if (failed.length) parts.push(`${failed.join(', ')}: Garmin did not answer`)
  const anyAnswered = entries.some(([, s]) => datasetAnswered(s))
  return { outcome: anyAnswered ? 'partial' : 'failed', message: parts.join(' · ') }
}

/** Prepend a log entry, newest first, capped at LOG_LIMIT. */
export function appendLog(log, entry) {
  const list = Array.isArray(log) ? log.filter((x) => x && typeof x === 'object') : []
  return [entry, ...list].slice(0, LOG_LIMIT)
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function isIsoDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

export function addDays(isoDate, n) {
  const d = new Date(`${isoDate}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Inclusive list of ISO dates from `from` to `to`. */
export function dateRange(from, to) {
  const out = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

/**
 * Which days to fetch: always the last SYNC_DAYS days. With range endpoints
 * that is still 3–4 calls, and re-reading recent days picks up values Garmin
 * revises after the watch syncs (sleep, Body Battery).
 */
export function planSyncWindow(today) {
  return { from: addDays(today, -(SYNC_DAYS - 1)), to: today }
}

function get(obj, path) {
  let cur = obj
  for (const key of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = cur[key]
  }
  return cur
}

/** First path that holds a finite number, rounded to an integer. */
function pickInt(obj, ...paths) {
  for (const path of paths) {
    const v = Number(get(obj, path))
    if (get(obj, path) != null && Number.isFinite(v)) return Math.round(v)
  }
  return null
}

function pickNum(obj, ...paths) {
  for (const path of paths) {
    const v = Number(get(obj, path))
    if (get(obj, path) != null && Number.isFinite(v)) return v
  }
  return null
}

function pickStr(obj, ...paths) {
  for (const path of paths) {
    const v = get(obj, path)
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  return null
}

const DAY_KEYS = ['calendarDate', 'date', 'summaryDate', 'startDate']

function dayOf(item) {
  for (const k of DAY_KEYS) if (typeof item?.[k] === 'string') return item[k].slice(0, 10)
  return null
}

/** The list inside a range reply: an array, or the first array in a wrapper object. */
export function listFrom(payload) {
  if (Array.isArray(payload)) return payload.filter((x) => x && typeof x === 'object')
  if (payload && typeof payload === 'object' && !dayOf(payload)) {
    const inner = Object.values(payload).find((v) => Array.isArray(v) && v.some((x) => x && typeof x === 'object'))
    if (inner) return inner.filter((x) => x && typeof x === 'object')
  }
  return null
}

/**
 * The item for `date` in a range reply, or the reply itself when it is a
 * single day's object. Never another day's item.
 */
export function pickDay(payload, date) {
  if (payload == null || typeof payload !== 'object') return null
  const list = listFrom(payload)
  if (!list) {
    const d = dayOf(payload)
    return d == null || d === date ? payload : null
  }
  const match = list.find((x) => dayOf(x) === date)
  if (match) return match
  return list.length === 1 && dayOf(list[0]) == null ? list[0] : null
}

/** One health_daily row for `date` from the range replies (any may be null). */
export function mapDaily(date, { daily: dailyRaw, sleep: sleepRaw, hrv: hrvRaw } = {}) {
  const daily = pickDay(dailyRaw, date)
  const sleep = pickDay(sleepRaw, date)
  const hrv = pickDay(hrvRaw, date)
  const sleepSeconds = pickNum(sleep, 'sleepTimeSeconds', 'dailySleepDTO.sleepTimeSeconds')
  return {
    date,
    source: 'garmin',
    steps: pickInt(daily, 'movement.steps', 'totalSteps'),
    active_kcal: pickInt(daily, 'calories.burnedActive', 'activeKilocalories'),
    resting_hr: pickInt(daily, 'heartRate.restingValue', 'restingHeartRate'),
    stress_avg: pickInt(daily, 'stress.avgLevel', 'averageStressLevel'),
    body_battery_high: pickInt(daily, 'bodyBattery.maxValue', 'bodyBatteryHighestValue'),
    body_battery_low: pickInt(daily, 'bodyBattery.minValue', 'bodyBatteryLowestValue'),
    sleep_minutes: sleepSeconds == null ? null : Math.round(sleepSeconds / 60),
    sleep_score: pickInt(
      sleep,
      'sleepScores.overall.value',
      'sleepScores.overall',
      'dailySleepDTO.sleepScores.overall.value',
    ),
    hrv_avg: pickInt(hrv, 'lastNightAvg', 'hrvSummary.lastNightAvg', 'lastNightAverage'),
    // The day's own items only — never the whole 30-day reply per row.
    raw: { daily: daily ?? null, sleep: sleep ?? null, hrv: hrv ?? null },
  }
}

/** True when a day row carries at least one real number (skip empty days). */
export function dailyHasData(row) {
  return [
    'steps',
    'active_kcal',
    'resting_hr',
    'stress_avg',
    'body_battery_high',
    'body_battery_low',
    'sleep_minutes',
    'sleep_score',
    'hrv_avg',
  ].some((k) => row[k] != null)
}

function toIsoTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  // Garmin returns "2026-12-12 05:30:00" (GMT) — make it ISO + Z.
  const s = value.includes('T') ? value : value.replace(' ', 'T')
  const withZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(s) ? s : `${s}Z`
  const d = new Date(withZone)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

/** One health_workouts row, or null when the activity has no id. */
export function mapActivity(activity) {
  const id = activity?.activityId ?? activity?.id
  if (id == null) return null
  return {
    source: 'garmin',
    external_id: String(id),
    started_at: toIsoTimestamp(activity.startTimeGMT) ?? toIsoTimestamp(activity.startTimeLocal),
    type: pickStr(activity, 'activityType.typeKey', 'activityType'),
    name: pickStr(activity, 'activityName', 'name'),
    duration_s: pickInt(activity, 'duration', 'elapsedDuration', 'movingDuration'),
    distance_m: pickNum(activity, 'distance'),
    kcal: pickInt(activity, 'calories', 'activeKilocalories'),
    avg_hr: pickInt(activity, 'averageHR', 'averageHeartRate'),
    raw: activity,
  }
}

/** Activities list may be an array or wrapped ({ activityList: [...] }). */
export function activitiesFrom(payload) {
  if (Array.isArray(payload)) return payload
  for (const key of ['activityList', 'activities', 'items']) {
    if (Array.isArray(payload?.[key])) return payload[key]
  }
  return []
}

/** The token response field name is not documented publicly — accept the usual ones. */
export function tokenFrom(payload) {
  if (typeof payload === 'string') {
    const t = payload.trim().replace(/^"|"$/g, '')
    return t.length > 20 && !/\s/.test(t) ? t : null
  }
  const value =
    payload?.access_token ?? payload?.accessToken ?? payload?.token ?? payload?.personalApiToken
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

/** Field names only, never values — safe to return from `?probe=1`. */
export function describeShape(payload) {
  if (payload == null) return null
  if (Array.isArray(payload)) {
    const first = payload.find((x) => x && typeof x === 'object')
    return { type: 'array', length: payload.length, itemKeys: first ? Object.keys(first).slice(0, 40) : [] }
  }
  if (typeof payload === 'object') {
    const keys = Object.keys(payload)
    const nested = {}
    for (const k of keys.slice(0, 40)) {
      const v = payload[k]
      if (v && typeof v === 'object' && !Array.isArray(v)) nested[k] = Object.keys(v).slice(0, 25)
    }
    return { type: 'object', keys: keys.slice(0, 60), nested }
  }
  return { type: typeof payload }
}
