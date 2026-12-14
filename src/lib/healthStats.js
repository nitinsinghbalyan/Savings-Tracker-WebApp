// Pure helpers for the Health screens (session 98). No React, no Supabase:
// everything here is unit-tested from a node script.
import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  format,
  getISODay,
  parseISO,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from 'date-fns'

// ---------------------------------------------------------------- sports

export const SPORTS = {
  run: { label: 'Run', chip: 'bg-indigo-50 text-indigo-800 ring-indigo-200', tint: 'bg-indigo-50 text-indigo-700', ink: 'text-indigo-700' },
  ride: { label: 'Ride', chip: 'bg-emerald-50 text-emerald-800 ring-emerald-200', tint: 'bg-emerald-50 text-emerald-700', ink: 'text-emerald-700' },
  walk: { label: 'Walk', chip: 'bg-amber-50 text-amber-800 ring-amber-200', tint: 'bg-amber-50 text-amber-700', ink: 'text-amber-700' },
  strength: { label: 'Strength', chip: 'bg-rose-50 text-rose-800 ring-rose-200', tint: 'bg-rose-50 text-rose-700', ink: 'text-rose-700' },
  yoga: { label: 'Yoga', chip: 'bg-violet-50 text-violet-800 ring-violet-200', tint: 'bg-violet-50 text-violet-700', ink: 'text-violet-700' },
  other: { label: 'Other', chip: 'bg-sky-50 text-sky-800 ring-sky-200', tint: 'bg-sky-50 text-sky-700', ink: 'text-sky-700' },
}

export const SPORT_KEYS = Object.keys(SPORTS)

/** Garmin activityType.typeKey → one of the six sports above. */
export function sportOf(typeKey) {
  const t = String(typeKey ?? '').toLowerCase()
  if (!t) return 'other'
  if (/(^|_)run|running/.test(t)) return 'run'
  if (/cycl|bik|ride/.test(t)) return 'ride'
  if (/walk|hik/.test(t)) return 'walk'
  if (/strength|hiit|weight/.test(t)) return 'strength'
  if (/yoga|pilates/.test(t)) return 'yoga'
  return 'other'
}

/** "trail_running" → "Trail Running". */
export function typeLabel(typeKey) {
  if (!typeKey) return 'Workout'
  return String(typeKey)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Distance-based sports show pace or speed; the rest show time and calories. */
export function hasDistance(workout) {
  return Number(workout?.distance_m) > 0
}

// ---------------------------------------------------------------- formatting

const isNum = (v) => v != null && v !== '' && Number.isFinite(Number(v))

/** 2496 → "41:36"; 4330 → "1:12:10". */
export function formatClock(seconds) {
  if (!isNum(seconds)) return '—'
  const total = Math.round(Number(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** 11520 → "3h 12m"; 1560 → "26m". */
export function formatHm(seconds) {
  if (!isNum(seconds)) return '—'
  const totalMin = Math.round(Number(seconds) / 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}

/** Minutes → "7h 12m" (sleep). */
export function formatMinutes(minutes) {
  return isNum(minutes) ? formatHm(Number(minutes) * 60) : '—'
}

/** Metres → kilometres as a number string: under 100 km two decimals, else one. */
export function km(meters, digits) {
  if (!isNum(meters)) return '—'
  const value = Number(meters) / 1000
  const d = digits ?? (value < 100 ? 2 : 1)
  return value.toFixed(d)
}

/** Seconds per km → "5:47/km". */
export function formatPace(seconds, meters) {
  if (!isNum(seconds) || !(Number(meters) > 0)) return '—'
  const perKm = Number(seconds) / (Number(meters) / 1000)
  let m = Math.floor(perKm / 60)
  let s = Math.round(perKm % 60)
  if (s === 60) {
    m += 1
    s = 0
  }
  return `${m}:${String(s).padStart(2, '0')}/km`
}

/** → "21.4 km/h". */
export function formatSpeed(seconds, meters) {
  if (!(Number(seconds) > 0) || !(Number(meters) > 0)) return '—'
  return `${((Number(meters) / Number(seconds)) * 3.6).toFixed(1)} km/h`
}

export function formatInt(value) {
  return isNum(value) ? Math.round(Number(value)).toLocaleString('en-IN') : '—'
}

/** One-line summary for a workout row, per the design's Activities list. */
export function metricLine(workout) {
  const sport = sportOf(workout?.type)
  const time = formatClock(workout?.duration_s)
  if (hasDistance(workout) && sport !== 'strength' && sport !== 'yoga') {
    const dist = `${km(workout.distance_m, sport === 'ride' ? 1 : 2)} km`
    const rate =
      sport === 'ride'
        ? formatSpeed(workout.duration_s, workout.distance_m)
        : formatPace(workout.duration_s, workout.distance_m)
    return [dist, time, rate].filter((x) => x && x !== '—').join(' · ')
  }
  const kcal = isNum(workout?.kcal) ? `${formatInt(workout.kcal)} kcal` : null
  return [time, kcal].filter((x) => x && x !== '—').join(' · ') || '—'
}

/**
 * Garmin "local" timestamps are epoch ms shifted so that reading them as UTC
 * gives the wall-clock time. → "11:24 PM".
 */
export function formatGarminLocalTime(ms) {
  if (!isNum(ms)) return null
  const d = new Date(Number(ms))
  if (Number.isNaN(d.getTime())) return null
  const h = d.getUTCHours()
  const m = d.getUTCMinutes()
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}

// ---------------------------------------------------------------- raw extras

function get(obj, path) {
  let cur = obj
  for (const key of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined
    cur = cur[key]
  }
  return cur
}

function pick(obj, ...paths) {
  for (const p of paths) {
    const v = get(obj, p)
    if (isNum(v)) return Number(v)
  }
  return null
}

/**
 * What a health_daily row's `raw` holds beyond the columns: sleep stages and
 * times, total calories, intensity minutes. Each is null when Garmin did not
 * send it.
 */
export function extraFromRaw(row) {
  const raw = row?.raw && typeof row.raw === 'object' ? row.raw : {}
  const sleep = raw.sleep && typeof raw.sleep === 'object' ? raw.sleep : null
  const daily = raw.daily && typeof raw.daily === 'object' ? raw.daily : null
  const s = (key) => pick(sleep, key, `dailySleepDTO.${key}`)

  const stages = {
    deep: s('deepSleepSeconds'),
    light: s('lightSleepSeconds'),
    rem: s('remSleepSeconds'),
    awake: s('awakeSleepSeconds'),
  }
  const hasStages = Object.values(stages).some((v) => v != null && v > 0)

  const moderate = pick(daily, 'intensityMinutes.moderate', 'moderateIntensityMinutes')
  const vigorous = pick(daily, 'intensityMinutes.vigorous', 'vigorousIntensityMinutes')
  const intensity = moderate == null && vigorous == null ? null : (moderate ?? 0) + 2 * (vigorous ?? 0)

  return {
    sleepStages: hasStages ? stages : null,
    bedtime: formatGarminLocalTime(s('sleepStartTimestampLocal')),
    wakeTime: formatGarminLocalTime(s('sleepEndTimestampLocal')),
    totalKcal: pick(daily, 'calories.burnedTotal', 'totalKilocalories'),
    intensityMinutes: intensity,
    intensityGoal: pick(daily, 'intensityMinutes.goal', 'intensityMinutesGoal'),
    bodyBatteryCharged: pick(daily, 'bodyBattery.chargedValue', 'bodyBatteryChargedValue'),
  }
}

/** What a workout's `raw` adds on the detail screen; null when not sent. */
export function workoutExtras(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}
  return {
    climb: pick(r, 'elevationGain'),
    movingS: pick(r, 'movingDuration'),
    maxHr: pick(r, 'maxHR', 'maxHeartRate'),
    cadence: pick(r, 'averageRunningCadenceInStepsPerMinute', 'averageBikingCadenceInRevPerMinute'),
    cadenceUnit: isNum(r.averageRunningCadenceInStepsPerMinute) ? 'spm' : isNum(r.averageBikingCadenceInRevPerMinute) ? 'rpm' : null,
    trainingEffect: pick(r, 'aerobicTrainingEffect'),
    vo2max: pick(r, 'vO2MaxValue', 'vo2MaxValue'),
  }
}

// ---------------------------------------------------------------- days

export function isoDay(date) {
  return format(date, 'yyyy-MM-dd')
}

/** Values of `field` for the `count` days ending at `endDate` (oldest first; null gaps). */
export function daySeries(days, field, endDate, count = 7) {
  const byDate = new Map((days ?? []).map((d) => [d.date, d]))
  const end = typeof endDate === 'string' ? parseISO(endDate) : endDate
  const out = []
  for (let i = count - 1; i >= 0; i--) {
    const key = isoDay(addDays(end, -i))
    const v = byDate.get(key)?.[field]
    out.push(isNum(v) ? Number(v) : null)
  }
  return out
}

export function average(values) {
  const nums = (values ?? []).filter((v) => isNum(v)).map(Number)
  if (!nums.length) return null
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

/** The most recent day before `date` with a value for `field`: { value, date }. */
export function lastValueBefore(days, field, date) {
  const sorted = [...(days ?? [])].filter((d) => d.date < date && isNum(d[field])).sort((a, b) => (a.date < b.date ? 1 : -1))
  return sorted[0] ? { value: Number(sorted[0][field]), date: sorted[0].date } : null
}

/** "Sat" for a date in the last week, else "12 Dec". */
export function shortDayLabel(isoDate, today = new Date()) {
  const d = parseISO(isoDate)
  const diff = differenceInCalendarDays(today, d)
  if (diff === 0) return 'today'
  if (diff === 1) return 'yesterday'
  if (diff > 1 && diff < 7) return format(d, 'EEE')
  return format(d, 'd MMM')
}

// ---------------------------------------------------------------- workouts

export function totals(workouts) {
  let distance = 0
  let time = 0
  let climb = 0
  for (const w of workouts ?? []) {
    distance += Number(w.distance_m) || 0
    time += Number(w.duration_s) || 0
    climb += Number(w.climb) || 0
  }
  return { count: (workouts ?? []).length, distance, time, climb }
}

export function filterSport(workouts, sport) {
  if (!sport || sport === 'all') return workouts ?? []
  return (workouts ?? []).filter((w) => sportOf(w.type) === sport)
}

/** Local calendar date of a workout's start. */
export function workoutDay(workout) {
  if (!workout?.started_at) return null
  const d = new Date(workout.started_at)
  return Number.isNaN(d.getTime()) ? null : isoDay(d)
}

const weekStart = (d) => startOfWeek(d, { weekStartsOn: 1 })

/** Distance per day Mon–Sun for the week containing `now`. */
export function weekDayDistances(workouts, now = new Date()) {
  const start = weekStart(now)
  const out = Array.from({ length: 7 }, (_, i) => ({ date: isoDay(addDays(start, i)), distance: 0, count: 0 }))
  for (const w of workouts ?? []) {
    const day = workoutDay(w)
    const slot = out.find((o) => o.date === day)
    if (slot) {
      slot.distance += Number(w.distance_m) || 0
      slot.count += 1
    }
  }
  return out
}

const PERIODS = {
  weeks: { start: weekStart, step: addWeeks, label: (d) => format(d, 'd MMM') },
  months: { start: startOfMonth, step: addMonths, label: (d) => format(d, 'MMM') },
  year: { start: startOfYear, step: (d, n) => addMonths(d, 12 * n), label: (d) => format(d, 'yyyy') },
}

/**
 * Totals per week / month / year, oldest first, the last bucket being the
 * one containing `now`. `count` buckets (Year view: from the oldest workout's
 * year, at most `count`).
 */
export function buckets(workouts, period, { now = new Date(), count = 12 } = {}) {
  const p = PERIODS[period]
  if (!p) throw new Error(`Unknown period ${period}`)
  let n = count
  if (period === 'year') {
    const years = (workouts ?? []).map((w) => (w.started_at ? new Date(w.started_at).getFullYear() : null)).filter(Boolean)
    const oldest = years.length ? Math.min(...years) : now.getFullYear()
    n = Math.min(count, now.getFullYear() - oldest + 1)
  }
  const current = p.start(now)
  const list = []
  for (let i = n - 1; i >= 0; i--) {
    const start = p.step(current, -i)
    list.push({ key: isoDay(start), start, end: p.step(start, 1), label: p.label(start), items: [] })
  }
  for (const w of workouts ?? []) {
    if (!w.started_at) continue
    const t = new Date(w.started_at)
    const b = list.find((x) => t >= x.start && t < x.end)
    if (b) b.items.push(w)
  }
  return list.map(({ key, label, start, items }) => ({ key, label, start, ...totals(items) }))
}

/** Percent change from `before` to `after`, or null when there is no base. */
export function percentChange(after, before) {
  if (!(before > 0)) return null
  return Math.round(((after - before) / before) * 100)
}

/**
 * Cumulative distance by week of year for `year`, one point per week
 * (stops at `now` for the current year).
 */
export function cumulativeYear(workouts, year, now = new Date()) {
  const start = new Date(year, 0, 1)
  const weekly = new Array(53).fill(0)
  for (const w of workouts ?? []) {
    if (!w.started_at) continue
    const t = new Date(w.started_at)
    if (t.getFullYear() !== year) continue
    const idx = Math.min(52, Math.floor(differenceInCalendarDays(t, start) / 7))
    weekly[idx] += Number(w.distance_m) || 0
  }
  const lastIdx = year === now.getFullYear() ? Math.min(52, Math.floor(differenceInCalendarDays(now, start) / 7)) : 52
  const out = []
  let sum = 0
  for (let i = 0; i <= lastIdx; i++) {
    sum += weekly[i]
    out.push(sum)
  }
  return out
}

/** Month grid (Mon-first): weeks of { day, date, active } with null padding. */
export function monthCalendar(workouts, year, month) {
  const first = new Date(year, month, 1)
  const days = new Date(year, month + 1, 0).getDate()
  const active = new Set((workouts ?? []).map(workoutDay).filter(Boolean))
  const cells = Array.from({ length: getISODay(first) - 1 }, () => null)
  for (let d = 1; d <= days; d++) {
    const date = isoDay(new Date(year, month, d))
    cells.push({ day: d, date, active: active.has(date) })
  }
  while (cells.length % 7) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

/**
 * Consecutive weeks with at least `min` workouts, ending this week when it
 * already qualifies, otherwise ending last week.
 */
export function weekStreak(workouts, { now = new Date(), min = 3 } = {}) {
  const counts = new Map()
  for (const w of workouts ?? []) {
    if (!w.started_at) continue
    const key = isoDay(weekStart(new Date(w.started_at)))
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  let cursor = weekStart(now)
  if ((counts.get(isoDay(cursor)) ?? 0) < min) cursor = addWeeks(cursor, -1)
  let streak = 0
  while ((counts.get(isoDay(cursor)) ?? 0) >= min) {
    streak += 1
    cursor = addWeeks(cursor, -1)
  }
  return streak
}

/** "just now" · "8 min ago" · "3 h ago" · "yesterday" · "12 Dec". */
export function relativeTime(iso, now = new Date()) {
  if (!iso) return null
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return null
  const min = Math.floor((now.getTime() - t.getTime()) / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  if (min < 24 * 60 && differenceInCalendarDays(now, t) === 0) return `${Math.floor(min / 60)} h ago`
  if (differenceInCalendarDays(now, t) === 1) return `yesterday ${format(t, 'h:mm a')}`
  return format(t, 'd MMM, h:mm a')
}

/** "8:37 PM" today, else "Sat 9:10 PM" this week, else "12 Dec". */
export function clockLabel(iso, now = new Date()) {
  if (!iso) return null
  const t = new Date(iso)
  if (Number.isNaN(t.getTime())) return null
  const diff = differenceInCalendarDays(now, t)
  if (diff === 0) return format(t, 'h:mm a')
  if (diff > 0 && diff < 7) return format(t, 'EEE h:mm a')
  return format(t, 'd MMM')
}
