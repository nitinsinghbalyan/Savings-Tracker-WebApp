import { Link } from 'react-router-dom'
import { addDays, format, startOfWeek } from 'date-fns'
import { ChevronRight } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { HEALTH_TABS } from '../../lib/navSections'
import SyncStatusChip from '../../components/health/SyncStatusChip'
import SportIcon from '../../components/health/SportIcon'
import Bars from '../../components/health/Bars'
import SectionLabel from '../../components/health/SectionLabel'
import { useHealthSync } from '../../hooks/useHealthSync'
import { useHealthQuery } from '../../hooks/useHealthQuery'
import GoalCard from '../../components/health/GoalCard'
import { loadGoalItems } from '../../lib/healthGoalsData'
import { stepsTarget, todayGoals } from '../../lib/healthGoals'
import { getHealthDays, getLatestWorkout, getWorkouts } from '../../lib/health'
import {
  average,
  daySeries,
  extraFromRaw,
  formatHm,
  formatInt,
  formatMinutes,
  isoDay,
  km,
  metricLine,
  shortDayLabel,
  totals,
  typeLabel,
  weekDayDistances,
} from '../../lib/healthStats'

// Used when there is no steps goal (phase 2 goals override it).
const STEP_GOAL = 10000
const INTENSITY_GOAL = 150

async function loadToday() {
  const now = new Date()
  const today = isoDay(now)
  const [days, week, latest, goalData] = await Promise.all([
    getHealthDays({ from: isoDay(addDays(now, -13)), to: today }),
    getWorkouts({ from: startOfWeek(now, { weekStartsOn: 1 }).toISOString() }),
    getLatestWorkout(),
    // Goals are a side card: if they fail to load, Today still shows.
    loadGoalItems(now).catch(() => ({ goals: null, items: [] })),
  ])
  return { days, week, latest, today, goals: goalData.goals, goalItems: goalData.items }
}

function Tile({ tone, label, value, unit, sub }) {
  return (
    <div className={`rounded-[14px] p-3 ${tone}`}>
      <p className="text-xs">{label}</p>
      <p className="n mt-1 text-[22px] font-semibold text-ink">
        {value}
        {unit && value !== '—' && <span className="text-[13px]"> {unit}</span>}
      </p>
      <p className="mt-0.5 truncate text-xs">{sub}</p>
    </div>
  )
}

export default function TodayPage() {
  const { version } = useHealthSync()
  const { data, loading, error } = useHealthQuery(loadToday, version)

  return (
    <>
      <PageHeader title="Health" subtitle="Today" tabs={HEALTH_TABS} />
      <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-1 lg:px-8">
        <SyncStatusChip />
        {error && <p className="alert-error">{error}</p>}
        {loading ? <TodaySkeleton /> : data && <TodayBody {...data} />}
      </main>
    </>
  )
}

function TodaySkeleton() {
  return (
    <div className="space-y-3.5" aria-busy="true" aria-label="Loading">
      <div className="card h-52 animate-pulse" />
      <div className="card h-28 animate-pulse" />
      <div className="card h-40 animate-pulse" />
    </div>
  )
}

function TodayBody({ days, week, latest, today, goals, goalItems }) {
  const day = days.find((d) => d.date === today) ?? null
  const extra = extraFromRaw(day)
  const nothingYet = days.length === 0 && !latest

  if (nothingYet) {
    return (
      <div className="card space-y-2">
        <p className="font-medium text-ink">No Garmin data yet</p>
        <p className="text-sm text-ink-soft">
          Sleep, steps and workouts appear here after the first sync. Check the connection on the
          Garmin sync screen.
        </p>
        <Link to="/health/sync" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent">
          Open Garmin sync ›
        </Link>
      </div>
    )
  }

  const rhrAvg = average(daySeries(days, 'resting_hr', today, 7))
  const hrvAvg = average(daySeries(days, 'hrv_avg', today, 7))
  const weekStartDate = isoDay(startOfWeek(new Date(`${today}T12:00:00`), { weekStartsOn: 1 }))
  const weekIntensity = days
    .filter((d) => d.date >= weekStartDate && d.date <= today)
    .reduce((sum, d) => sum + (extraFromRaw(d).intensityMinutes ?? 0), 0)
  const intensityGoal = extra.intensityGoal ?? INTENSITY_GOAL
  const stepGoal = stepsTarget(goals, STEP_GOAL)
  const stepsPct = day?.steps != null ? Math.round((day.steps / stepGoal) * 100) : null

  const weekTotals = totals(week)
  const perDay = weekDayDistances(week, new Date(`${today}T12:00:00`))
  const useTime = weekTotals.distance === 0
  const todayIndex = perDay.findIndex((d) => d.date === today)

  return (
    <>
      <Link to={`/health/day/${today}`} className="card flex flex-col gap-3.5 text-ink transition hover:border-ink-rule">
        <div className="flex items-center justify-between">
          <SectionLabel>How you&apos;re doing</SectionLabel>
          <span className="text-[13px] text-accent">All daily stats ›</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <Tile
            tone="bg-indigo-50 text-indigo-800"
            label="Sleep"
            value={formatMinutes(day?.sleep_minutes)}
            sub={extra.bedtime ? `Bed ${extra.bedtime}` : day?.sleep_score != null ? `Score ${day.sleep_score}` : 'Last night'}
          />
          <Tile
            tone="bg-emerald-50 text-emerald-800"
            label="Body battery"
            value={formatInt(day?.body_battery_high)}
            sub={
              extra.bodyBatteryCharged != null
                ? `Charged +${extra.bodyBatteryCharged}`
                : day?.body_battery_low != null
                  ? `High · low ${day.body_battery_low}`
                  : 'Today’s high'
            }
          />
          <Tile
            tone="bg-rose-50 text-rose-800"
            label="Resting HR"
            value={formatInt(day?.resting_hr)}
            unit="bpm"
            sub={rhrAvg != null ? `7-day avg ${Math.round(rhrAvg)}` : 'No 7-day average yet'}
          />
          <Tile
            tone="bg-amber-50 text-amber-800"
            label="HRV"
            value={formatInt(day?.hrv_avg)}
            unit="ms"
            sub={hrvAvg != null ? `7-day avg ${Math.round(hrvAvg)}` : 'Overnight average'}
          />
        </div>
      </Link>

      <section className="card flex flex-col gap-2.5" aria-label="Steps">
        <div className="flex items-baseline justify-between">
          <SectionLabel>Steps</SectionLabel>
          <span className="text-xs text-ink-soft">Goal {formatInt(stepGoal)}</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="n text-[28px] font-semibold text-ink">{formatInt(day?.steps)}</span>
          {stepsPct != null && <span className="text-[13px] text-ink-soft">{stepsPct}%</span>}
        </div>
        <div className="h-2.5 rounded-md bg-ink-hairline" aria-hidden="true">
          <div className="h-2.5 rounded-md bg-accent" style={{ width: `${Math.min(100, stepsPct ?? 0)}%` }} />
        </div>
        <div className="flex justify-between text-[13px] text-ink-soft">
          <span>Intensity minutes this week</span>
          <span className="n text-ink">
            {formatInt(weekIntensity)} / {intensityGoal}
          </span>
        </div>
      </section>

      <section className="card flex flex-col gap-3" aria-label="This week">
        <div className="flex items-baseline justify-between">
          <SectionLabel>This week</SectionLabel>
          <Link to="/health/progress" className="text-[13px] text-accent">
            Progress ›
          </Link>
        </div>
        <div className="flex gap-5">
          <div>
            <p className="n text-xl font-semibold text-ink">{km(weekTotals.distance, 1)} km</p>
            <p className="text-xs text-ink-soft">Distance</p>
          </div>
          <div>
            <p className="n text-xl font-semibold text-ink">{formatHm(weekTotals.time)}</p>
            <p className="text-xs text-ink-soft">Time</p>
          </div>
          <div>
            <p className="n text-xl font-semibold text-ink">{weekTotals.count}</p>
            <p className="text-xs text-ink-soft">Workouts</p>
          </div>
        </div>
        <Bars
          values={perDay.map((d) => (useTime ? week.filter((w) => isoDay(new Date(w.started_at)) === d.date).reduce((s, w) => s + (w.duration_s ?? 0), 0) : d.distance))}
          labels={perDay.map((d) => format(new Date(`${d.date}T12:00:00`), 'EEEEE'))}
          highlight={todayIndex}
          ariaLabel={`${useTime ? 'Workout time' : 'Distance'} per day this week`}
        />
      </section>

      {goals !== null && <GoalsCard items={goalItems} />}

      {latest && (
        <Link to={`/health/activity/${latest.id}`} className="card flex items-center gap-3.5 text-ink">
          <SportIcon type={latest.type} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-ink-soft">
              Latest · {shortDayLabel(isoDay(new Date(latest.started_at)))} {format(new Date(latest.started_at), 'h:mm a')}
            </p>
            <p className="my-0.5 truncate text-base font-semibold">{latest.name || typeLabel(latest.type)}</p>
            <p className="n truncate text-[13px]">{metricLine(latest)}</p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink-soft" aria-hidden="true" />
        </Link>
      )}
    </>
  )
}

function GoalsCard({ items }) {
  const shown = todayGoals(items, 2)
  if (shown.length === 0) {
    return (
      <Link to="/health/goals" className="card flex items-center justify-between gap-3 text-ink">
        <div>
          <SectionLabel>Goals</SectionLabel>
          <p className="mt-1 text-[15px] font-medium">Set a fitness goal</p>
          <p className="text-[13px] text-ink-soft">Distance, steps, sleep or weight — it fills in by itself.</p>
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-ink-soft" aria-hidden="true" />
      </Link>
    )
  }
  return (
    <section className="card flex flex-col gap-3.5" aria-label="Goals">
      <div className="flex items-baseline justify-between">
        <SectionLabel>Goals</SectionLabel>
        <Link to="/health/goals" className="inline-flex min-h-11 items-center text-[13px] text-accent -my-3">
          All goals ›
        </Link>
      </div>
      {shown.map((item) => (
        <GoalCard key={item.goal.id} item={item} compact />
      ))}
    </section>
  )
}
