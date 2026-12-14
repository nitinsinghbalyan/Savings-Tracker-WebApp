import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { addMonths, format, startOfMonth } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { HEALTH_TABS } from '../../lib/navSections'
import SyncStatusChip from '../../components/health/SyncStatusChip'
import SportIcon from '../../components/health/SportIcon'
import SectionLabel from '../../components/health/SectionLabel'
import { useHealthSync } from '../../hooks/useHealthSync'
import { useHealthQuery } from '../../hooks/useHealthQuery'
import { getWorkouts } from '../../lib/health'
import {
  SPORTS,
  SPORT_KEYS,
  filterSport,
  formatHm,
  formatInt,
  hasDistance,
  isoDay,
  km,
  metricLine,
  sportOf,
  totals,
  typeLabel,
  workoutDay,
} from '../../lib/healthStats'

const PAGE_SIZES = [10, 50]

function dayHeading(date, today) {
  const yesterday = isoDay(new Date(new Date(`${today}T12:00:00`).getTime() - 86400000))
  if (date === today) return 'Today'
  if (date === yesterday) return 'Yesterday'
  return format(new Date(`${date}T12:00:00`), 'EEE, d MMM')
}

export default function ActivitiesPage() {
  const { version } = useHealthSync()
  const thisMonth = startOfMonth(new Date())
  const [monthKey, setMonthKey] = useState(() => isoDay(thisMonth))
  const [sport, setSport] = useState('all')
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(0)

  const month = useMemo(() => new Date(`${monthKey}T00:00:00`), [monthKey])
  const load = useCallback(
    () => getWorkouts({ from: month.toISOString(), to: addMonths(month, 1).toISOString() }),
    [month],
  )
  const { data, loading, error } = useHealthQuery(load, version)

  const filtered = useMemo(() => filterSport(data ?? [], sport), [data, sport])
  const sums = totals(filtered)
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(page, pageCount - 1)
  const shown = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize)
  const today = isoDay(new Date())

  const groups = []
  for (const w of shown) {
    const day = workoutDay(w) ?? 'unknown'
    const last = groups[groups.length - 1]
    if (last?.day === day) last.items.push(w)
    else groups.push({ day, items: [w] })
  }

  const isCurrentMonth = monthKey === isoDay(thisMonth)
  const changeMonth = (delta) => {
    setMonthKey(isoDay(addMonths(month, delta)))
    setPage(0)
  }
  const chooseSport = (key) => {
    setSport(key)
    setPage(0)
  }

  return (
    <>
      <PageHeader title="Activities" tabs={HEALTH_TABS} />
      <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-1 lg:px-8">
        <SyncStatusChip />

        <div className="flex flex-wrap gap-2" role="group" aria-label="Sport">
          {['all', ...SPORT_KEYS].map((key) => {
            const active = sport === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => chooseSport(key)}
                aria-pressed={active}
                className={`min-h-10 rounded-full px-3.5 text-sm ring-1 transition ${
                  active
                    ? 'bg-accent font-semibold text-white ring-accent'
                    : key === 'all'
                      ? 'bg-paper-card text-ink ring-ink-rule'
                      : SPORTS[key].chip
                }`}
              >
                {key === 'all' ? 'All' : SPORTS[key].label}
              </button>
            )
          })}
        </div>

        <section className="card flex flex-col gap-3" aria-label="Month">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => changeMonth(-1)} className="btn-icon text-ink" aria-label="Previous month">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <span className="text-base font-semibold text-ink">{format(month, 'MMMM yyyy')}</span>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              disabled={isCurrentMonth}
              className="btn-icon text-ink disabled:opacity-30"
              aria-label="Next month"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <dl className="grid grid-cols-4 gap-1.5 text-center">
            {[
              ['Activities', loading ? '…' : sums.count],
              ['km', loading ? '…' : km(sums.distance, 1)],
              ['Time', loading ? '…' : formatHm(sums.time)],
              ['Climb', loading ? '…' : `${formatInt(sums.climb)} m`],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="n text-base font-semibold text-ink">{value}</dd>
                <dt className="text-[11px] text-ink-soft">{label}</dt>
              </div>
            ))}
          </dl>
        </section>

        {error && <p className="alert-error">{error}</p>}
        {loading ? (
          <div className="space-y-3.5" aria-busy="true" aria-label="Loading">
            <div className="card h-28 animate-pulse" />
            <div className="card h-28 animate-pulse" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="card text-sm text-ink-soft">
            No {sport === 'all' ? 'activities' : SPORTS[sport].label.toLowerCase()} in {format(month, 'MMMM')}.
            {!isCurrentMonth && ' Older workouts come in 100 at a time with each sync; see Garmin sync for progress.'}
          </div>
        ) : (
          <>
            {groups.map((group) => {
              const t = totals(group.items)
              return (
                <section key={group.day} className="card px-4 py-1" aria-label={dayHeading(group.day, today)}>
                  <div className="flex justify-between pb-0.5 pt-3">
                    <SectionLabel>{dayHeading(group.day, today)}</SectionLabel>
                    <span className="n text-xs text-ink-soft">
                      {t.distance > 0 ? `${km(t.distance)} km` : formatHm(t.time)}
                    </span>
                  </div>
                  <ul className="divide-y divide-ink-hairline">
                    {group.items.map((w) => (
                      <li key={w.id}>
                        <WorkoutRow workout={w} />
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}

            <div className="card flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                Show
                {PAGE_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setPageSize(size)
                      setPage(0)
                    }}
                    aria-pressed={pageSize === size}
                    className={`min-h-9 rounded-full px-3 ${
                      pageSize === size ? 'bg-accent font-semibold text-white' : 'ring-1 ring-ink-rule'
                    }`}
                  >
                    {size}
                  </button>
                ))}
                <span className="n text-[13px]">
                  · {safePage * pageSize + 1}–{safePage * pageSize + shown.length} of {filtered.length}
                </span>
              </div>
              {pageCount > 1 && (
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={safePage === 0}
                    onClick={() => setPage(safePage - 1)}
                  >
                    Previous
                  </button>
                  <span className="text-sm text-ink">
                    Page {safePage + 1} of {pageCount}
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={safePage >= pageCount - 1}
                    onClick={() => setPage(safePage + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </>
  )
}

function WorkoutRow({ workout: w }) {
  const sport = sportOf(w.type)
  const time = w.started_at ? format(new Date(w.started_at), 'h:mm a') : null
  const detail = [
    w.avg_hr != null ? `Avg HR ${w.avg_hr}` : null,
    !hasDistance(w) && (sport === 'strength' || sport === 'yoga') ? 'No GPS' : null,
    time,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <Link to={`/health/activity/${w.id}`} className="flex items-center gap-3 py-3 text-ink">
      <SportIcon type={w.type} />
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-1.5 text-xs font-semibold uppercase ${SPORTS[sport].ink}`}>
          {typeLabel(w.type)}
          {w.source === 'manual' && (
            <span className="rounded-full bg-paper-sunk px-1.5 py-px text-[10px] font-medium normal-case tracking-normal text-ink-soft ring-1 ring-ink-hairline">
              By hand
            </span>
          )}
        </p>
        <p className="my-px truncate text-base font-semibold">{w.name || typeLabel(w.type)}</p>
        <p className="n truncate text-xs">{metricLine(w)}</p>
        {detail && <p className="mt-0.5 truncate text-xs text-ink-soft">{detail}</p>}
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-ink-soft" aria-hidden="true" />
    </Link>
  )
}
