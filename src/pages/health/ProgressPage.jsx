import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'
import { HEALTH_TABS } from '../../lib/navSections'
import SyncStatusChip from '../../components/health/SyncStatusChip'
import SectionLabel from '../../components/health/SectionLabel'
import Bars from '../../components/health/Bars'
import { useHealthSync } from '../../hooks/useHealthSync'
import { useHealthQuery } from '../../hooks/useHealthQuery'
import { getWorkouts } from '../../lib/health'
import {
  buckets,
  cumulativeYear,
  filterSport,
  formatHm,
  formatInt,
  km,
  monthCalendar,
  percentChange,
  weekStreak,
} from '../../lib/healthStats'

const SPORT_OPTIONS = [
  { key: 'run', label: 'Run', noun: ['run', 'runs'] },
  { key: 'ride', label: 'Ride', noun: ['ride', 'rides'] },
  { key: 'walk', label: 'Walk', noun: ['walk', 'walks'] },
  { key: 'all', label: 'All sports', noun: ['workout', 'workouts'] },
]
const PERIOD_OPTIONS = [
  { key: 'weeks', label: 'Weeks' },
  { key: 'months', label: 'Months' },
  { key: 'year', label: 'Year' },
]

// Every workout's light columns (no `raw`), paged — Year view and the
// year-on-year line need the whole history.
const loadAll = () => getWorkouts()

function Segmented({ options, value, onChange, label }) {
  return (
    <div className="flex gap-1 rounded-xl bg-paper-sunk p-1 ring-1 ring-ink-hairline" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => onChange(o.key)}
          aria-pressed={value === o.key}
          className={`min-h-10 flex-1 rounded-[10px] px-2 text-sm font-semibold transition ${
            value === o.key ? 'bg-paper-card text-ink shadow-sm' : 'text-ink-soft'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function ProgressPage() {
  const { version } = useHealthSync()
  // A goal's "View progress" link opens on its sport (?sport=ride).
  const [params] = useSearchParams()
  const [sport, setSport] = useState(() => {
    const asked = params.get('sport') === 'any' ? 'all' : params.get('sport')
    return SPORT_OPTIONS.some((o) => o.key === asked) ? asked : 'run'
  })
  const [period, setPeriod] = useState('weeks')
  const { data, loading, error } = useHealthQuery(loadAll, version)

  return (
    <>
      <PageHeader title="Progress" tabs={HEALTH_TABS} />
      <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-1 lg:px-8">
        <SyncStatusChip />
        <Segmented options={SPORT_OPTIONS} value={sport} onChange={setSport} label="Sport" />
        <Segmented options={PERIOD_OPTIONS} value={period} onChange={setPeriod} label="Period" />
        {error && <p className="alert-error">{error}</p>}
        {loading ? (
          <div className="space-y-3.5" aria-busy="true" aria-label="Loading">
            <div className="card h-32 animate-pulse" />
            <div className="card h-44 animate-pulse" />
          </div>
        ) : (
          data && <ProgressBody workouts={data} sport={sport} period={period} />
        )}
      </main>
    </>
  )
}

function ProgressBody({ workouts, sport, period }) {
  const now = useMemo(() => new Date(), [])
  const option = SPORT_OPTIONS.find((o) => o.key === sport)
  const filtered = useMemo(() => filterSport(workouts, sport), [workouts, sport])
  const list = useMemo(() => buckets(filtered, period, { now, count: period === 'year' ? 5 : 12 }), [filtered, period, now])

  const current = list[list.length - 1]
  const previous = list[list.length - 2]
  // The current period is still running: with nothing logged yet, "▼ 100%" says nothing useful.
  const change = previous && current.distance > 0 ? percentChange(current.distance, previous.distance) : null
  const title = {
    weeks: 'This week',
    months: format(now, 'MMMM'),
    year: format(now, 'yyyy'),
  }[period]
  const versus = { weeks: 'last week', months: previous?.label ?? 'last month', year: previous?.label ?? 'last year' }[period]
  const avg = list.length ? list.reduce((s, b) => s + b.distance, 0) / list.length : 0
  const chartTitle = { weeks: 'Last 12 weeks', months: 'Last 12 months', year: 'By year' }[period]
  const unit = { weeks: 'wk', months: 'mo', year: 'yr' }[period]

  const thisYear = now.getFullYear()
  const cumNow = cumulativeYear(filtered, thisYear, now)
  const cumLast = cumulativeYear(filtered, thisYear - 1, now)
  const calendar = monthCalendar(filtered, now.getFullYear(), now.getMonth())
  const streak = weekStreak(filtered, { now, min: 3 })

  if (!workouts.length) {
    return (
      <div className="card text-sm text-ink-soft">
        No workouts yet. They appear here after the first Garmin sync; older ones come in 100 at a
        time with each sync.
      </div>
    )
  }

  return (
    <>
      <section className="card flex flex-col gap-3" aria-label="Summary">
        <div className="flex items-baseline justify-between gap-2">
          <SectionLabel>
            {title} · {option.label}
          </SectionLabel>
          {change != null && (
            <span className={`text-xs font-medium ${change >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {change >= 0 ? '▲' : '▼'} {Math.abs(change)}% vs {versus}
            </span>
          )}
        </div>
        <p className="n text-[30px] font-semibold text-ink">{km(current.distance, 1)} km</p>
        <dl className="grid grid-cols-3 gap-2">
          {[
            [option.noun[current.count === 1 ? 0 : 1].replace(/^\w/, (c) => c.toUpperCase()), current.count],
            ['Time', formatHm(current.time)],
            ['Climb', `${formatInt(current.climb)} m`],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="n text-base font-semibold text-ink">{value}</dd>
              <dt className="text-xs text-ink-soft">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="card flex flex-col gap-2.5" aria-label={chartTitle}>
        <div className="flex items-baseline justify-between">
          <SectionLabel>{chartTitle}</SectionLabel>
          <span className="n text-xs text-ink-soft">
            avg {km(avg, 1)} km/{unit}
          </span>
        </div>
        <Bars
          values={list.map((b) => b.distance)}
          height={110}
          ariaLabel={`${chartTitle}: distance per ${unit === 'wk' ? 'week' : unit === 'mo' ? 'month' : 'year'}`}
        />
        <div className="flex justify-between text-[11px] text-ink-soft">
          <span>{list[0]?.label}</span>
          <span>{period === 'weeks' ? 'This week' : list[list.length - 1]?.label}</span>
        </div>
      </section>

      <section className="card flex flex-col gap-2.5" aria-label={`${thisYear} versus ${thisYear - 1}`}>
        <SectionLabel>
          {thisYear} vs {thisYear - 1}
        </SectionLabel>
        <YearLines current={cumNow} last={cumLast} />
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          <span>
            <span className="text-accent">━</span> {thisYear} · {km(cumNow[cumNow.length - 1] ?? 0, 0)} km
          </span>
          <span>
            <span>┅</span> {thisYear - 1} · {km(cumLast[cumLast.length - 1] ?? 0, 0)} km
          </span>
        </div>
      </section>

      <section className="card flex flex-col gap-2.5" aria-label={`${format(now, 'MMMM')} calendar`}>
        <div className="flex items-baseline justify-between gap-2">
          <SectionLabel>{format(now, 'MMMM')}</SectionLabel>
          <span className="text-xs text-ink-soft">
            Streak: {streak} week{streak === 1 ? '' : 's'} with 3+ {option.noun[1]}
          </span>
        </div>
        <table className="w-full table-fixed text-center text-xs">
          <thead>
            <tr className="text-ink-soft">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
                <th key={i} scope="col" className="pb-1 font-normal">
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {calendar.map((week, wi) => (
              <tr key={wi}>
                {week.map((cell, ci) => (
                  <td key={ci} className="p-0.5">
                    {cell && (
                      <span
                        className={`n mx-auto flex h-8 w-8 items-center justify-center rounded-full ${
                          cell.active ? 'bg-accent font-semibold text-white' : 'text-ink-muted'
                        }`}
                      >
                        {cell.day}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p className="px-1 text-xs text-ink-soft">
        Best efforts (fastest 1 km, 5 km, 10 km) arrive with the FIT-file update.
      </p>
    </>
  )
}

function YearLines({ current, last }) {
  const max = Math.max(1, ...current, ...last)
  const toPoints = (series) =>
    series.map((v, i) => `${((i / 52) * 320).toFixed(1)},${(112 - (v / max) * 104).toFixed(1)}`).join(' ')
  return (
    <svg width="100%" height="120" viewBox="0 0 320 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 30 H320 M0 60 H320 M0 90 H320" className="stroke-ink-hairline" strokeWidth="1" />
      {last.length > 1 && (
        <polyline
          points={toPoints(last)}
          fill="none"
          className="stroke-ink-soft"
          strokeWidth="2"
          strokeDasharray="5 4"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {current.length > 1 && (
        <polyline points={toPoints(current)} fill="none" className="stroke-accent" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  )
}
