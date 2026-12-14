import { useCallback, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight, CircleAlert } from 'lucide-react'
import HealthPageHeader from '../../components/health/HealthPageHeader'
import SyncStatusChip from '../../components/health/SyncStatusChip'
import StatTile from '../../components/health/StatTile'
import SectionLabel from '../../components/health/SectionLabel'
import Bars from '../../components/health/Bars'
import LogWeightSheet from '../../components/health/LogWeightSheet'
import { useHealthSync } from '../../hooks/useHealthSync'
import { useHealthQuery } from '../../hooks/useHealthQuery'
import { failedDatasets, getHealthDays, getHealthGoals, getLatestWeight } from '../../lib/health'
import { stepsTarget } from '../../lib/healthGoals'
import {
  average,
  daySeries,
  extraFromRaw,
  formatHm,
  formatInt,
  formatMinutes,
  isoDay,
  lastValueBefore,
  shortDayLabel,
} from '../../lib/healthStats'

const STEP_GOAL = 10000
const INTENSITY_GOAL = 150
const SLEEP_TARGET_MIN = 7 * 60
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const DATASET_WORDS = {
  daily: 'Steps, heart rate and stress',
  sleep: 'Sleep',
  hrv: 'HRV',
  activities: 'Activities',
}

function joinWords(list) {
  if (list.length <= 1) return list.join('')
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
}

export default function DayPage() {
  const { date } = useParams()
  const today = isoDay(new Date())
  if (!DATE_RE.test(date ?? '') || Number.isNaN(parseISO(date).getTime()) || date > today) {
    return <Navigate to={`/health/day/${today}`} replace />
  }
  return <DayView key={date} date={date} today={today} />
}

function DayView({ date, today }) {
  const { version, state } = useHealthSync()
  // 14 days back: a 7-day sparkline for each stat plus "Last: …" lookups.
  // The weight and a steps goal are extras: if they fail, the day still shows.
  const load = useCallback(async () => {
    const [days, weight, goals] = await Promise.all([
      getHealthDays({ from: isoDay(addDays(parseISO(date), -13)), to: date }),
      getLatestWeight(date).catch(() => null),
      getHealthGoals().catch(() => null),
    ])
    return { days, weight, stepGoal: stepsTarget(goals, STEP_GOAL) }
  }, [date])
  const { data, loading, error } = useHealthQuery(load, version)
  const [weightOpen, setWeightOpen] = useState(false)
  const failed = failedDatasets(state)

  const prev = isoDay(addDays(parseISO(date), -1))
  const next = isoDay(addDays(parseISO(date), 1))
  const isToday = date === today

  return (
    <>
      <HealthPageHeader title="Daily stats" subtitle="Health › Today" backTo="/health" backLabel="Back to Today" />
      <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-3 lg:px-8">
        <SyncStatusChip />

        {failed.length > 0 && (
          <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900 dark:border-amber-500/30" role="status">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-sm leading-snug">
              <b>{joinWords(failed.map((f) => DATASET_WORDS[f.name] ?? f.name))} didn&apos;t sync.</b>{' '}
              {failed.some((f) => f.status === 'rate_limited') ? 'Garmin limited requests, so it' : 'Garmin did not answer, so it'}{' '}
              will retry with the next sync. Everything else is up to date.{' '}
              <Link to="/health/sync" className="font-semibold underline">
                Details
              </Link>
            </p>
          </div>
        )}

        <nav className="card flex items-center justify-between px-3 py-2.5" aria-label="Day">
          <Link to={`/health/day/${prev}`} className="btn-icon text-ink" aria-label="Previous day">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div className="text-center">
            <p className="text-base font-semibold text-ink">{format(parseISO(date), 'EEE, d MMM')}</p>
            <p className="text-xs capitalize text-ink-soft">{isToday ? 'Today' : shortDayLabel(date)}</p>
          </div>
          {isToday ? (
            <span className="btn-icon text-ink-faint opacity-40" aria-hidden="true">
              <ChevronRight className="h-5 w-5" />
            </span>
          ) : (
            <Link to={`/health/day/${next}`} className="btn-icon text-ink" aria-label="Next day">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
        </nav>

        {error && <p className="alert-error">{error}</p>}
        {loading ? (
          <div className="space-y-3.5" aria-busy="true" aria-label="Loading">
            <div className="card h-40 animate-pulse" />
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="card h-28 animate-pulse" />
              ))}
            </div>
          </div>
        ) : (
          data && <DayBody {...data} date={date} onLogWeight={() => setWeightOpen(true)} />
        )}
      </main>
      <LogWeightSheet open={weightOpen} onClose={() => setWeightOpen(false)} initialDate={date} />
    </>
  )
}

function DayBody({ days, weight, stepGoal, date, onLogWeight }) {
  const day = days.find((d) => d.date === date) ?? null
  const extra = extraFromRaw(day)
  const weekStart = isoDay(startOfWeek(parseISO(date), { weekStartsOn: 1 }))
  const weekIntensity = days
    .filter((d) => d.date >= weekStart && d.date <= date)
    .reduce((sum, d) => sum + (extraFromRaw(d).intensityMinutes ?? 0), 0)

  // A blank stat with an earlier value reads "Not synced yet · Last: …".
  const tile = (field, { label, unit, sub, lineClass, format: fmt = formatInt }) => {
    const value = day?.[field]
    if (value == null) {
      const last = lastValueBefore(days, field, date)
      if (last) {
        return (
          <StatTile
            label={label}
            missing
            lastText={`Last: ${fmt(last.value)}${unit ? ` ${unit}` : ''}, ${shortDayLabel(last.date)}`}
          />
        )
      }
      return <StatTile label={label} value="—" sub="Not sent by Garmin yet" />
    }
    return (
      <StatTile
        label={label}
        value={fmt(value)}
        unit={unit}
        sub={sub}
        series={daySeries(days, field, date, 7)}
        lineClass={lineClass}
      />
    )
  }

  const stages = extra.sleepStages
  const stageTotal = stages ? Object.values(stages).reduce((a, b) => a + (b ?? 0), 0) : 0
  const sleepSeries = daySeries(days, 'sleep_minutes', date, 7)
  const sleepAvg = average(sleepSeries)
  const sleepLabels = Array.from({ length: 7 }, (_, i) => format(addDays(parseISO(date), i - 6), 'EEEEE'))

  return (
    <>
      <section className="card flex flex-col gap-3" aria-label="Sleep">
        <div className="flex items-baseline justify-between gap-3">
          <SectionLabel>Sleep</SectionLabel>
          {extra.bedtime && extra.wakeTime && (
            <span className="text-xs text-ink-soft">
              {extra.bedtime} – {extra.wakeTime}
            </span>
          )}
        </div>
        {day?.sleep_minutes != null ? (
          <>
            <div className="flex items-baseline gap-2.5">
              <span className="n text-[30px] font-semibold text-ink">{formatMinutes(day.sleep_minutes)}</span>
              {day.sleep_score != null && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[13px] text-emerald-800">
                  Score {day.sleep_score}
                </span>
              )}
            </div>
            {stages && stageTotal > 0 && (
              <>
                <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-md" aria-hidden="true">
                  <div className="bg-indigo-700" style={{ width: `${(stages.deep / stageTotal) * 100}%` }} />
                  <div className="bg-indigo-400" style={{ width: `${(stages.light / stageTotal) * 100}%` }} />
                  <div className="bg-indigo-200" style={{ width: `${(stages.rem / stageTotal) * 100}%` }} />
                  <div className="bg-rose-300" style={{ width: `${(stages.awake / stageTotal) * 100}%` }} />
                </div>
                <dl className="grid grid-cols-4 gap-1.5 text-xs text-ink-soft">
                  {[
                    ['Deep', stages.deep],
                    ['Light', stages.light],
                    ['REM', stages.rem],
                    ['Awake', stages.awake],
                  ].map(([name, secs]) => (
                    <div key={name}>
                      <dd className="n text-[13px] text-ink">{formatHm(secs)}</dd>
                      <dt>{name}</dt>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </>
        ) : (
          <p className="text-sm text-ink-soft">No sleep recorded for this night yet.</p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        {tile('steps', { label: 'Steps', sub: `Goal ${formatInt(stepGoal)}` })}
        {tile('resting_hr', {
          label: 'Resting HR',
          unit: 'bpm',
          lineClass: 'text-rose-500',
          sub: (() => {
            const avg = average(daySeries(days, 'resting_hr', date, 7))
            return avg != null ? `7-day avg ${Math.round(avg)}` : null
          })(),
        })}
        {tile('hrv_avg', {
          label: 'HRV',
          unit: 'ms',
          lineClass: 'text-amber-500',
          sub: (() => {
            const avg = average(daySeries(days, 'hrv_avg', date, 7))
            return avg != null ? `7-day avg ${Math.round(avg)}` : 'Overnight average'
          })(),
        })}
        {tile('body_battery_high', {
          label: 'Body battery',
          lineClass: 'text-emerald-500',
          sub: `High ${formatInt(day?.body_battery_high)} · Low ${formatInt(day?.body_battery_low)}`,
        })}
        {tile('stress_avg', { label: 'Stress', lineClass: 'text-sky-500', sub: 'Average for the day' })}
        {day?.active_kcal != null || extra.totalKcal != null ? (
          <StatTile
            label="Calories"
            value={formatInt(extra.totalKcal ?? day?.active_kcal)}
            unit="kcal"
            sub={extra.totalKcal != null ? `Active ${formatInt(day?.active_kcal)}` : 'Active calories'}
            series={daySeries(days, 'active_kcal', date, 7)}
            lineClass="text-amber-500"
          />
        ) : (
          tile('active_kcal', { label: 'Calories', unit: 'kcal' })
        )}
        <StatTile
          label="Intensity"
          value={formatInt(extra.intensityMinutes)}
          unit="min"
          sub={`Week ${formatInt(weekIntensity)} / ${extra.intensityGoal ?? INTENSITY_GOAL}`}
          series={Array.from({ length: 7 }, (_, i) => {
            const d = days.find((x) => x.date === isoDay(addDays(parseISO(date), i - 6)))
            return d ? extraFromRaw(d).intensityMinutes : null
          })}
        />
        <StatTile
          label="Weight"
          value={weight ? weight.kg.toFixed(1) : '—'}
          unit="kg"
          sub={weight ? `Logged ${weight.date === date ? (date === isoDay(new Date()) ? 'today' : 'this day') : shortDayLabel(weight.date)}` : 'No weight logged'}
          footer={
            <button type="button" onClick={onLogWeight} className="-mb-2 mt-auto inline-flex min-h-11 items-center text-[13px] font-semibold text-accent">
              + Log weight
            </button>
          }
        />
      </div>

      <section className="card flex flex-col gap-2.5" aria-label="Last 7 days of sleep">
        <div className="flex items-baseline justify-between">
          <SectionLabel>Last 7 days · sleep</SectionLabel>
          {sleepAvg != null && <span className="n text-xs text-ink-soft">avg {formatMinutes(Math.round(sleepAvg))}</span>}
        </div>
        <Bars
          values={sleepSeries.map((v) => v ?? 0)}
          labels={sleepLabels}
          height={80}
          barClass={(v, i) =>
            !v ? 'bg-ink-hairline' : i === 6 ? 'bg-accent' : v < SLEEP_TARGET_MIN ? 'bg-rose-300' : 'bg-accent/30'
          }
          ariaLabel={`Sleep per night, last 7 days${sleepAvg != null ? `, average ${formatMinutes(Math.round(sleepAvg))}` : ''}`}
        />
        <p className="text-xs text-ink-soft">Pink bar: under your 7h target.</p>
      </section>
    </>
  )
}
