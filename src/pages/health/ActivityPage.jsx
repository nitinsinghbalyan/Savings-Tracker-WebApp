import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Route } from 'lucide-react'
import HealthPageHeader from '../../components/health/HealthPageHeader'
import SportIcon from '../../components/health/SportIcon'
import { useHealthSync } from '../../hooks/useHealthSync'
import { useHealthQuery } from '../../hooks/useHealthQuery'
import { getWorkout } from '../../lib/health'
import {
  clockLabel,
  formatClock,
  formatInt,
  formatPace,
  formatSpeed,
  hasDistance,
  km,
  sportOf,
  typeLabel,
  workoutExtras,
} from '../../lib/healthStats'

export default function ActivityPage() {
  const { id } = useParams()
  const { version } = useHealthSync()
  const load = useCallback(() => getWorkout(id), [id])
  const { data: workout, loading, error } = useHealthQuery(load, version)

  if (loading) {
    return (
      <>
        <HealthPageHeader title="Activity" backTo="/health/activities" backLabel="Back to activities" />
        <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-3" aria-busy="true" aria-label="Loading">
          <div className="card h-32 animate-pulse" />
          <div className="card h-40 animate-pulse" />
        </main>
      </>
    )
  }

  if (error || !workout) {
    return (
      <>
        <HealthPageHeader title="Activity" backTo="/health/activities" backLabel="Back to activities" />
        <main className="mx-auto max-w-content space-y-3 px-[18px] pb-8 pt-3">
          <div className="card space-y-2 text-sm text-ink-soft">
            <p>{error ?? 'This activity is not here. It may have been removed in Garmin Connect.'}</p>
            <Link to="/health/activities" className="inline-flex min-h-11 items-center font-semibold text-accent">
              All activities ›
            </Link>
          </div>
        </main>
      </>
    )
  }

  return <ActivityBody workout={workout} />
}

function ActivityBody({ workout: w }) {
  const sport = sportOf(w.type)
  const extra = workoutExtras(w.raw)
  const started = w.started_at ? new Date(w.started_at) : null
  const distanceBased = hasDistance(w) && sport !== 'strength' && sport !== 'yoga'
  const moving = extra.movingS ?? w.duration_s

  const stats = distanceBased
    ? [
        ['Distance', `${km(w.distance_m)} km`],
        ['Moving time', formatClock(moving)],
        sport === 'ride'
          ? ['Avg speed', formatSpeed(moving, w.distance_m)]
          : ['Avg pace', formatPace(moving, w.distance_m)],
        ['Avg HR', formatInt(w.avg_hr)],
        ['Climb', extra.climb != null ? `${formatInt(extra.climb)} m` : '—'],
        ['Calories', formatInt(w.kcal)],
      ]
    : [
        ['Time', formatClock(w.duration_s)],
        ['Avg HR', formatInt(w.avg_hr)],
        ['Max HR', formatInt(extra.maxHr)],
        ['Calories', formatInt(w.kcal)],
      ]

  const subtitle = [started ? format(started, 'EEE, d MMM · h:mm a') : null, typeLabel(w.type)].filter(Boolean).join(' · ')
  const effectSent = extra.trainingEffect != null || extra.vo2max != null

  return (
    <>
      <HealthPageHeader
        title={w.name || typeLabel(w.type)}
        subtitle={subtitle}
        backTo="/health/activities"
        backLabel="Back to activities"
      />
      <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-3 lg:px-8">
        <section
          className={`card grid gap-x-2 gap-y-3.5 ${stats.length === 6 ? 'grid-cols-3' : 'grid-cols-2'}`}
          aria-label="Summary"
        >
          {stats.map(([label, value]) => (
            <div key={label}>
              <p className="n text-[19px] font-semibold text-ink">{value}</p>
              <p className="text-xs text-ink-soft">{label}</p>
            </div>
          ))}
        </section>

        <section className="card flex flex-col gap-2 text-[13px]" aria-label="Details">
          <Row label="Source" value="Garmin · activity summary" />
          {w.updated_at && <Row label="Synced" value={clockLabel(w.updated_at)} />}
          {extra.cadence != null && <Row label="Avg cadence" value={`${formatInt(extra.cadence)} ${extra.cadenceUnit}`} mono />}
          {distanceBased && extra.maxHr != null && <Row label="Max HR" value={formatInt(extra.maxHr)} mono />}
          {effectSent ? (
            <>
              {extra.trainingEffect != null && <Row label="Aerobic training effect" value={extra.trainingEffect.toFixed(1)} mono />}
              {extra.vo2max != null && <Row label="VO2 max" value={formatInt(extra.vo2max)} mono />}
            </>
          ) : (
            <div className="flex justify-between gap-3">
              <span className="text-ink-soft">Training effect, VO2 max</span>
              <span className="text-amber-800">Not sent by Garmin</span>
            </div>
          )}
        </section>

        <div className="flex gap-3 rounded-2xl bg-paper-card/60 px-3.5 py-3 ring-1 ring-ink-hairline">
          <SportIcon type={w.type} />
          <p className="flex-1 text-[13px] leading-snug text-ink-soft">
            <Route className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden="true" />
            Route map, splits, the pace and heart-rate chart and heart-rate zones arrive with the
            FIT-file update.
          </p>
        </div>
      </main>
    </>
  )
}

function Row({ label, value, mono = false }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-ink-soft">{label}</span>
      <span className={`text-right text-ink ${mono ? 'n' : ''}`}>{value}</span>
    </div>
  )
}
