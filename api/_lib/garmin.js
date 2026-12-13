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

export const ENDPOINTS = {
  daily: (date) => `/usersummary-service/v2/dailysummaries?startDate=${date}&endDate=${date}`,
  sleep: (date) => `/sleep-service/sleep/dailySleep?date=${date}`,
  hrv: (date) => `/hrv-service/hrv/${date}`,
  activities: ({ start = 0, limit = 20 } = {}) =>
    `/activitylist-service/activities/search/activities?start=${start}&limit=${limit}`,
}

export const FIRST_SYNC_DAYS = 30
export const MAX_DAYS_PER_SYNC = 30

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
 * Which days to fetch. The last synced day is fetched again because it was
 * probably partial (synced mid-day). Capped so one call never hammers Garmin.
 */
export function planSyncWindow(lastSyncedDate, today) {
  const earliest = addDays(today, -(MAX_DAYS_PER_SYNC - 1))
  let from = isIsoDate(lastSyncedDate) ? lastSyncedDate : addDays(today, -(FIRST_SYNC_DAYS - 1))
  if (from < earliest) from = earliest
  if (from > today) from = today
  return { from, to: today }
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

/** One health_daily row from that day's three responses (any may be null). */
const DAY_KEYS = ['calendarDate', 'date', 'summaryDate', 'startDate']

/**
 * A range endpoint answers with a list (or `{ dailySummaries: [...] }`-style
 * wrapper); take the item for `date`, else the only/first item.
 */
export function pickDay(payload, date) {
  if (payload == null || typeof payload !== 'object') return payload ?? null
  let list = Array.isArray(payload) ? payload : null
  if (!list) {
    const inner = Object.values(payload).find((v) => Array.isArray(v) && v.some((x) => x && typeof x === 'object'))
    if (inner && !DAY_KEYS.some((k) => typeof payload[k] === 'string')) list = inner
  }
  if (!list) return payload
  const items = list.filter((x) => x && typeof x === 'object')
  return (
    items.find((x) => DAY_KEYS.some((k) => typeof x[k] === 'string' && x[k].slice(0, 10) === date)) ??
    items[0] ??
    null
  )
}

export function mapDaily(date, { daily: dailyRaw, sleep: sleepRaw, hrv: hrvRaw } = {}) {
  const daily = pickDay(dailyRaw, date)
  const sleep = pickDay(sleepRaw, date)
  const hrv = pickDay(hrvRaw, date)
  const sleepSeconds = pickNum(sleep, 'dailySleepDTO.sleepTimeSeconds', 'sleepTimeSeconds', 'sleepTimeInSeconds', 'durationInSeconds')
  const row = {
    date,
    source: 'garmin',
    steps: pickInt(daily, 'totalSteps', 'steps', 'stepCount'),
    active_kcal: pickInt(daily, 'activeKilocalories', 'activeCalories'),
    resting_hr: pickInt(daily, 'restingHeartRate', 'restingHeartRateInBeatsPerMinute', 'restingHr'),
    stress_avg: pickInt(daily, 'averageStressLevel', 'avgStressLevel', 'stressAvg'),
    body_battery_high: pickInt(daily, 'bodyBatteryHighestValue', 'bodyBatteryHigh'),
    body_battery_low: pickInt(daily, 'bodyBatteryLowestValue', 'bodyBatteryLow'),
    sleep_minutes: sleepSeconds == null ? null : Math.round(sleepSeconds / 60),
    sleep_score: pickInt(
      sleep,
      'dailySleepDTO.sleepScores.overall.value',
      'sleepScores.overall.value',
      'overallSleepScore',
    ),
    hrv_avg: pickInt(hrv, 'hrvSummary.lastNightAvg', 'lastNightAvg', 'hrvSummary.weeklyAvg'),
    raw: { daily: dailyRaw ?? null, sleep: sleepRaw ?? null, hrv: hrvRaw ?? null },
  }
  return row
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
