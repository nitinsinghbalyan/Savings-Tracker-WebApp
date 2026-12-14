// Fitness goals (Health phase 2, session 99). Pure: no React, no Supabase.
// A goal stores only its target; progress is worked out here from the
// Garmin days and workouts and the weights logged by hand, so it always
// matches what the other Health screens show.
import { addDays, addMonths, differenceInCalendarDays, format, parseISO, startOfMonth, startOfWeek } from 'date-fns'
import { filterSport, formatHm, formatInt } from './healthStats'

export const GOAL_METRICS = {
  distance: { label: 'Distance', unit: 'km', kind: 'sum', sport: true, step: '0.1' },
  time: { label: 'Time', unit: 'hours', kind: 'sum', sport: true, step: '0.5' },
  count: { label: 'Count', unit: 'workouts', kind: 'sum', sport: true, step: '1' },
  steps: { label: 'Steps', unit: 'steps/day', kind: 'avg', sport: false, step: '500' },
  sleep: { label: 'Sleep', unit: 'h/night', kind: 'avg', sport: false, step: '0.25' },
  weight: { label: 'Weight', unit: 'kg', kind: 'weight', sport: false, step: '0.1' },
}
export const GOAL_METRIC_KEYS = Object.keys(GOAL_METRICS)

export const GOAL_SPORTS = [
  { value: 'run', label: 'Run' },
  { value: 'ride', label: 'Ride' },
  { value: 'walk', label: 'Walk' },
  { value: 'any', label: 'Any' },
]

export const GOAL_PERIODS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
  { value: 'date', label: 'Date' },
]

/** Sensible first targets for the New goal sheet. */
export const DEFAULT_TARGETS = { distance: 20, time: 4, count: 3, steps: 10000, sleep: 7, weight: 74 }

// Losing or gaining more than this per week is not a pace we call on track.
export const MAX_KG_PER_WEEK = 1

const toDate = (value) => (value instanceof Date ? value : parseISO(String(value)))
const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const iso = (d) => format(d, 'yyyy-MM-dd')

/**
 * The days a goal covers: `from` (first day) to `to` (the day after the
 * last), both local midnights. Week and month goals repeat: the window is
 * the one containing `now`. A year goal covers the calendar year it was
 * set in; a date goal runs from its start to its end date.
 */
export function goalWindow(goal, now = new Date()) {
  const today = dayStart(now)
  let from
  let to
  if (goal.period === 'week') {
    from = startOfWeek(today, { weekStartsOn: 1 })
    to = addDays(from, 7)
  } else if (goal.period === 'month') {
    from = startOfMonth(today)
    to = addMonths(from, 1)
  } else if (goal.period === 'year') {
    const year = goal.start_date ? toDate(goal.start_date).getFullYear() : today.getFullYear()
    from = new Date(year, 0, 1)
    to = new Date(year + 1, 0, 1)
  } else {
    from = dayStart(toDate(goal.start_date ?? today))
    to = addDays(dayStart(toDate(goal.end_date ?? today)), 1)
  }
  const totalDays = Math.max(1, differenceInCalendarDays(to, from))
  // Whole days already behind us (today is not over, so it does not count).
  const pastDays = Math.min(totalDays, Math.max(0, differenceInCalendarDays(today, from)))
  return {
    from,
    to,
    fromIso: iso(from),
    lastIso: iso(addDays(to, -1)),
    totalDays,
    pastDays,
    daysLeft: totalDays - pastDays, // including today
    started: today >= from,
    ended: today >= to,
  }
}

const SPORT_NOUN = { run: 'run', ride: 'ride', walk: 'walk', any: 'workout' }
const SPORT_VERB = { run: 'Run', ride: 'Ride', walk: 'Walk' }

function trimNumber(n, digits = 1) {
  const v = Number(n)
  if (!Number.isFinite(v)) return '—'
  return Number.isInteger(v) ? formatInt(v) : v.toFixed(digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
}

function periodPhrase(goal) {
  if (goal.period === 'week') return 'a week'
  if (goal.period === 'month') return 'a month'
  if (goal.period === 'year') {
    const year = goal.start_date ? toDate(goal.start_date).getFullYear() : new Date().getFullYear()
    return `in ${year}`
  }
  return goal.end_date ? `by ${format(toDate(goal.end_date), 'd MMM yyyy')}` : 'by a date'
}

/** "Run 600 km in 2026", "3 rides a week", "10,000 steps a day", "Reach 74 kg". */
export function goalTitle(goal) {
  const t = trimNumber(goal.target)
  const sport = goal.sport ?? 'any'
  switch (goal.metric) {
    case 'distance':
      return sport === 'any' ? `${t} km of workouts ${periodPhrase(goal)}` : `${SPORT_VERB[sport]} ${t} km ${periodPhrase(goal)}`
    case 'time': {
      const unit = Number(goal.target) === 1 ? 'hour' : 'hours'
      return sport === 'any' ? `Work out ${t} ${unit} ${periodPhrase(goal)}` : `${SPORT_VERB[sport]} ${t} ${unit} ${periodPhrase(goal)}`
    }
    case 'count': {
      const noun = SPORT_NOUN[sport] ?? 'workout'
      return `${t} ${noun}${Number(goal.target) === 1 ? '' : 's'} ${periodPhrase(goal)}`
    }
    case 'steps':
      return `${t} steps a day`
    case 'sleep':
      return `Sleep ${trimNumber(goal.target, 2)}h+ a night`
    case 'weight':
      return `Reach ${trimNumber(goal.target)} kg`
    default:
      return 'Goal'
  }
}

/** The New goal sheet's live sentence. */
export function goalPreview(goal) {
  const span = {
    week: 'each week, starting again every Monday',
    month: 'each month',
    year: `over ${goal.start_date ? toDate(goal.start_date).getFullYear() : new Date().getFullYear()}`,
    date: goal.end_date ? `until ${format(toDate(goal.end_date), 'd MMM yyyy')}` : 'until the date you pick',
  }[goal.period]
  const source = goal.metric === 'weight' ? 'from the weights you log' : 'from Garmin'
  const how =
    goal.metric === 'steps' || goal.metric === 'sleep'
      ? `Your average ${goal.metric === 'steps' ? 'steps per day' : 'sleep per night'} is measured ${span}.`
      : goal.metric === 'weight'
        ? `Measured against your latest logged weight, ${span}.`
        : `Counted ${span}.`
  return `${goalTitle(goal)}. ${how} It fills in by itself ${source}.`
}

// ---------------------------------------------------------------- progress

function formatValue(metric, value) {
  if (value == null || !Number.isFinite(value)) return '—'
  switch (metric) {
    case 'distance':
      return `${value >= 100 ? Math.round(value) : value.toFixed(1)} km`
    case 'time':
      return formatHm(Math.round(value * 3600))
    case 'count':
      return formatInt(Math.round(value))
    case 'steps':
      return formatInt(Math.round(value))
    case 'sleep':
      return formatHm(Math.round(value * 3600))
    case 'weight':
      return `${value.toFixed(1)} kg`
    default:
      return String(value)
  }
}

function formatTarget(goal) {
  const t = Number(goal.target)
  switch (goal.metric) {
    case 'distance':
      return `${trimNumber(t)} km`
    case 'time':
      return formatHm(Math.round(t * 3600))
    case 'count':
      return `${formatInt(t)} ${SPORT_NOUN[goal.sport ?? 'any']}${t === 1 ? '' : 's'}`
    case 'steps':
      return `${formatInt(t)} avg`
    case 'sleep':
      return `${formatHm(Math.round(t * 3600))} avg`
    case 'weight':
      return `${t.toFixed(1)} kg`
    default:
      return String(t)
  }
}

function restOf(goal, window) {
  if (goal.period === 'week') return 'for the rest of the week'
  if (goal.period === 'month') return `for the rest of ${format(window.from, 'MMM')}`
  if (goal.period === 'year') return `for the rest of ${window.from.getFullYear()}`
  return `until ${format(addDays(window.to, -1), 'd MMM')}`
}

/** "18 days left", "This week", "December", "Ended 31 Dec 2026", "Starts 1 Jan". */
export function timeLabel(goal, window) {
  if (!window.started) return `Starts ${format(window.from, 'd MMM')}`
  if (window.ended) return `Ended ${format(addDays(window.to, -1), 'd MMM yyyy')}`
  if (goal.period === 'week') return 'This week'
  if (goal.period === 'month') return format(window.from, 'MMMM')
  return window.daysLeft === 1 ? 'Last day' : `${window.daysLeft} days left`
}

function inWindow(workouts, window) {
  return (workouts ?? []).filter((w) => {
    if (!w.started_at) return false
    const t = new Date(w.started_at)
    return t >= window.from && t < window.to
  })
}

function sumProgress(goal, window, workouts) {
  const items = filterSport(inWindow(workouts, window), goal.sport === 'any' ? 'all' : goal.sport)
  let current = 0
  for (const w of items) {
    if (goal.metric === 'distance') current += (Number(w.distance_m) || 0) / 1000
    else if (goal.metric === 'time') current += (Number(w.duration_s) || 0) / 3600
    else current += 1
  }
  const target = Number(goal.target)
  const left = Math.max(0, target - current)
  const done = current >= target
  // Lenient on purpose: only whole days already gone are expected to count.
  const expected = (target * window.pastDays) / window.totalDays
  let status
  if (done) status = 'done'
  else if (window.ended) status = 'missed'
  else if (!items.length) status = 'not_started'
  else status = current + 1e-9 >= expected ? 'on_track' : 'behind'

  let line
  if (status === 'done') line = `Done · ${formatValue(goal.metric, current)}`
  else if (status === 'missed') line = `Missed · ${formatValue(goal.metric, current)} of ${formatTarget(goal)}`
  else {
    const weeksLeft = window.daysLeft / 7
    const need =
      window.daysLeft > 14
        ? `${formatValue(goal.metric, left / weeksLeft)}${goal.metric === 'count' ? ` ${SPORT_NOUN[goal.sport ?? 'any']}s` : ''}/week needed`
        : `${formatValue(goal.metric, left)}${goal.metric === 'count' ? ` more` : ''} to go · ${window.daysLeft} day${window.daysLeft === 1 ? '' : 's'} left`
    line = `${status === 'behind' ? 'Behind' : status === 'not_started' ? 'Not started' : 'On track'} · ${need}`
  }
  return { current, done, status, line }
}

function avgProgress(goal, window, days) {
  const field = goal.metric === 'steps' ? 'steps' : 'sleep_minutes'
  const scale = goal.metric === 'steps' ? 1 : 1 / 60
  const values = (days ?? [])
    .filter((d) => d.date >= window.fromIso && d.date <= window.lastIso && d[field] != null)
    .map((d) => Number(d[field]) * scale)
  const target = Number(goal.target)
  const sum = values.reduce((a, b) => a + b, 0)
  const current = values.length ? sum / values.length : null
  let status
  if (current == null) status = window.ended ? 'missed' : 'not_started'
  else if (window.ended) status = current >= target ? 'done' : 'missed'
  else status = current >= target ? 'on_track' : 'behind'

  let line
  if (status === 'done') line = `Done · avg ${formatValue(goal.metric, current)}`
  else if (status === 'missed') line = current == null ? 'Missed · no data' : `Missed · avg ${formatValue(goal.metric, current)}`
  else if (status === 'not_started') line = 'Not started · no days synced yet'
  else if (status === 'on_track') line = `On track · avg ${formatValue(goal.metric, current)}${goal.metric === 'steps' ? '/day' : ' a night'}`
  else {
    const remaining = Math.max(0, window.totalDays - values.length)
    if (remaining === 0) line = `Behind · avg ${formatValue(goal.metric, current)}`
    else {
      const needed = (target * (values.length + remaining) - sum) / remaining
      line = `Behind · ${formatValue(goal.metric, needed)}${goal.metric === 'steps' ? '/day' : ' a night'} ${restOf(goal, window)}`
    }
  }
  return { current, done: status === 'done', status, line }
}

/** The latest weight on or before `date` (ISO), or null. `weights` any order. */
export function latestWeight(weights, date) {
  let best = null
  for (const w of weights ?? []) {
    if (date && w.date > date) continue
    if (!best || w.date > best.date) best = w
  }
  return best
}

function weightProgress(goal, window, weights, now) {
  const latest = latestWeight(weights, iso(now))
  const target = Number(goal.target)
  const first = (weights ?? []).filter((w) => w.date >= window.fromIso).sort((a, b) => a.date.localeCompare(b.date))[0]
  const start = goal.start_value != null ? Number(goal.start_value) : first ? Number(first.kg) : null
  if (!latest || start == null) {
    return { current: null, start, done: false, status: window.ended ? 'missed' : 'not_started', line: 'Not started · log your weight to begin' }
  }
  const current = Number(latest.kg)
  const towards = Math.sign(target - start) // -1 losing, +1 gaining, 0 already there
  const done = towards === 0 || (towards < 0 ? current <= target : current >= target)
  const left = target - current // signed kg still to change
  const weeksLeft = Math.max(1 / 7, window.daysLeft / 7)
  const perWeek = left / weeksLeft
  const wrongWay = towards !== 0 && Math.sign(current - start) === -towards && Math.abs(current - start) >= 0.05
  let status
  if (done) status = 'done'
  else if (window.ended) status = 'missed'
  else if (wrongWay || Math.abs(perWeek) > MAX_KG_PER_WEEK) status = 'behind'
  else status = 'on_track'
  const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`
  let line
  if (status === 'done') line = `Done · ${current.toFixed(1)} kg`
  else if (status === 'missed') line = `Missed · ${current.toFixed(1)} kg`
  else line = `${status === 'behind' ? 'Behind' : 'On track'} · start ${start.toFixed(1)} kg, ${signed(perWeek)} kg/week needed`
  return { current, start, done, status, line, latestDate: latest.date }
}

/**
 * Progress for one goal. `days` = health_daily rows, `workouts` = workouts
 * (any range; filtered to the goal's window here), `weights` = logged weights.
 * Returns { status: done | missed | on_track | behind | not_started, pct 0–1,
 * valueText, targetText, line, timeLabel, window }.
 */
export function goalProgress(goal, { workouts = [], days = [], weights = [], now = new Date() } = {}) {
  const window = goalWindow(goal, now)
  const kind = GOAL_METRICS[goal.metric]?.kind
  let result
  if (kind === 'sum') result = sumProgress(goal, window, workouts)
  else if (kind === 'avg') result = avgProgress(goal, window, days)
  else result = weightProgress(goal, window, weights, now)

  if (!window.started && result.status !== 'done') {
    result = { ...result, status: 'not_started', line: `Starts ${format(window.from, 'd MMM')}` }
  }

  const target = Number(goal.target)
  let pct = 0
  if (goal.metric === 'weight') {
    if (result.current != null && result.start != null) {
      const span = result.start - target
      pct = span === 0 ? 1 : (result.start - result.current) / span
    }
  } else if (result.current != null && target > 0) {
    pct = result.current / target
  }
  pct = Math.max(0, Math.min(1, pct))
  if (result.status === 'done') pct = 1

  return {
    ...result,
    pct,
    valueText: formatValue(goal.metric, result.current),
    targetText: formatTarget(goal),
    timeLabel: timeLabel(goal, window),
    window,
  }
}

/** The earliest window start among `goals` (for loading just enough data). */
export function goalsDataFrom(goals, now = new Date()) {
  let from = null
  for (const g of goals ?? []) {
    const w = goalWindow(g, now)
    if (!from || w.from < from) from = w.from
  }
  return from ? iso(from) : null
}

export const HEALTH_GOAL_SORTS = [
  { value: 'deadline', label: 'Deadline' },
  { value: 'progress', label: 'Progress' },
  { value: 'priority', label: 'Priority' },
  { value: 'name', label: 'Name' },
]

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 }

/** `items` = [{ goal, progress }]. Stable; ties fall back to deadline, then name. */
export function sortHealthGoals(items, sortBy = 'deadline') {
  const byDeadline = (a, b) => a.progress.window.to - b.progress.window.to
  const byName = (a, b) => goalTitle(a.goal).localeCompare(goalTitle(b.goal))
  const compare = {
    deadline: (a, b) => byDeadline(a, b) || byName(a, b),
    progress: (a, b) => b.progress.pct - a.progress.pct || byDeadline(a, b),
    priority: (a, b) => (PRIORITY_RANK[a.goal.priority] ?? 1) - (PRIORITY_RANK[b.goal.priority] ?? 1) || byDeadline(a, b),
    name: (a, b) => byName(a, b) || byDeadline(a, b),
  }[sortBy] ?? ((a, b) => byDeadline(a, b) || byName(a, b))
  return [...(items ?? [])].sort(compare)
}

/** Split for the Goals screen: in progress (behind first within sort), not started, finished. */
export function groupGoals(items) {
  const active = []
  const notStarted = []
  const finished = []
  for (const item of items ?? []) {
    const s = item.progress.status
    if (s === 'done' || s === 'missed') finished.push(item)
    else if (s === 'not_started') notStarted.push(item)
    else active.push(item)
  }
  return { active, notStarted, finished }
}

/** The Today card: up to `n` goals in progress, behind ones first. */
export function todayGoals(items, n = 2) {
  const live = (items ?? []).filter((i) => i.progress.status === 'behind' || i.progress.status === 'on_track')
  return [...live].sort((a, b) => (a.progress.status === 'behind' ? 0 : 1) - (b.progress.status === 'behind' ? 0 : 1)).slice(0, n)
}

/** Steps target from an active steps goal, else the 10,000 default. */
export function stepsTarget(goals, fallback = 10000) {
  const g = (goals ?? []).find((x) => x.metric === 'steps' && !x.archived_at)
  return g ? Number(g.target) : fallback
}
