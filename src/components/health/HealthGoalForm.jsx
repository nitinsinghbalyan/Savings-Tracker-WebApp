import { useEffect, useState } from 'react'
import { addMonths, format } from 'date-fns'
import HealthSheet, { ChoiceChips, UnitInput } from './HealthSheet'
import { archiveHealthGoal, getLatestWeight, saveHealthGoal } from '../../lib/health'
import {
  DEFAULT_TARGETS,
  GOAL_METRIC_KEYS,
  GOAL_METRICS,
  GOAL_PERIODS,
  GOAL_SPORTS,
  goalPreview,
  goalTitle,
} from '../../lib/healthGoals'
import { isoDay } from '../../lib/healthStats'
import { PRIORITIES } from '../../lib/constants'
import { showNativePicker } from '../../lib/datePicker'

const METRIC_OPTIONS = GOAL_METRIC_KEYS.map((k) => ({ value: k, label: GOAL_METRICS[k].label }))
const DEFAULT_PERIOD = { distance: 'month', time: 'week', count: 'week', steps: 'month', sleep: 'week', weight: 'date' }
// Reaching a weight is a one-off: it has a deadline, it does not repeat weekly or monthly.
const periodsFor = (metric) => (metric === 'weight' ? GOAL_PERIODS.filter((p) => p.value === 'year' || p.value === 'date') : GOAL_PERIODS)

/** New fitness goal, and editing one (design: "New fitness goal" sheet). */
export default function HealthGoalForm({ open, onClose, goal, onSaved }) {
  if (!open) return null
  return <GoalForm onClose={onClose} goal={goal} onSaved={onSaved} />
}

function initialValues(goal) {
  const today = new Date()
  if (goal) {
    return {
      metric: goal.metric,
      sport: goal.sport ?? 'run',
      target: String(goal.target),
      period: goal.period,
      endDate: goal.end_date ?? isoDay(addMonths(today, 3)),
      startValue: goal.start_value == null ? '' : String(goal.start_value),
      priority: goal.priority ?? 'medium',
    }
  }
  return {
    metric: 'distance',
    sport: 'run',
    target: String(DEFAULT_TARGETS.distance),
    period: DEFAULT_PERIOD.distance,
    endDate: isoDay(addMonths(today, 3)),
    startValue: '',
    priority: 'medium',
  }
}

function GoalForm({ onClose, goal, onSaved }) {
  const [v, setV] = useState(() => initialValues(goal))
  const [latestKg, setLatestKg] = useState(null)
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const set = (key) => (value) => setV((prev) => ({ ...prev, [key]: value }))
  const metric = GOAL_METRICS[v.metric]
  const today = isoDay(new Date())

  // A weight goal measures from your weight when it is set.
  useEffect(() => {
    let cancelled = false
    getLatestWeight().then(
      (row) => {
        if (cancelled || !row) return
        setLatestKg(row.kg)
        setV((prev) => (prev.startValue === '' ? { ...prev, startValue: row.kg.toFixed(1) } : prev))
      },
      () => {},
    )
    return () => {
      cancelled = true
    }
  }, [])

  const pickMetric = (next) =>
    setV((prev) => {
      if (prev.metric === next) return prev
      let period = goal ? prev.period : DEFAULT_PERIOD[next]
      if (!periodsFor(next).some((p) => p.value === period)) period = DEFAULT_PERIOD[next]
      return { ...prev, metric: next, target: String(DEFAULT_TARGETS[next]), period }
    })

  const draft = {
    metric: v.metric,
    sport: metric.sport ? v.sport : null,
    target: Number(v.target),
    period: v.period,
    start_date: goal?.start_date ?? today,
    end_date: v.period === 'date' ? v.endDate : null,
    start_value: v.metric === 'weight' ? v.startValue : null,
    priority: v.priority,
  }

  const errors = {}
  const target = Number(v.target)
  if (!(target > 0)) errors.target = 'Enter a target above 0'
  else if (v.metric === 'steps' && target > 100000) errors.target = 'At most 100,000 steps a day'
  else if (v.metric === 'sleep' && target > 14) errors.target = 'At most 14 hours a night'
  else if (v.metric === 'weight' && !(target >= 20 && target <= 400)) errors.target = 'Between 20 and 400 kg'
  if (v.period === 'date' && !(v.endDate > today)) errors.endDate = 'Pick a day after today'
  if (v.metric === 'weight' && !(Number(v.startValue) >= 20 && Number(v.startValue) <= 400)) errors.startValue = 'Enter your weight now (20–400 kg)'
  const shown = touched ? errors : {}

  const submit = async () => {
    setTouched(true)
    if (Object.keys(errors).length) return
    setSaving(true)
    setError(null)
    try {
      await saveHealthGoal({ ...draft, id: goal?.id })
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err?.message ?? 'Failed to save the goal')
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Remove "${goalTitle(goal)}"?`)) return
    setSaving(true)
    setError(null)
    try {
      await archiveHealthGoal(goal.id)
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err?.message ?? 'Failed to remove the goal')
      setSaving(false)
    }
  }

  return (
    <HealthSheet
      open
      onClose={onClose}
      title={goal ? 'Edit goal' : 'New fitness goal'}
      busy={saving}
      onSubmit={submit}
      footer={
        <>
          <button type="submit" className="btn-primary min-h-12 w-full text-base" disabled={saving}>
            {saving ? 'Saving…' : goal ? 'Save changes' : 'Create goal'}
          </button>
          {goal ? (
            <button type="button" onClick={remove} className="btn-danger min-h-11 w-full" disabled={saving}>
              Remove goal
            </button>
          ) : (
            <button type="button" onClick={onClose} className="btn-secondary min-h-11 w-full" disabled={saving}>
              Cancel
            </button>
          )}
        </>
      }
    >
      <ChoiceChips label="What to track" options={METRIC_OPTIONS} value={v.metric} onChange={pickMetric} />
      {metric.sport && <ChoiceChips label="Sport" options={GOAL_SPORTS} value={v.sport} onChange={set('sport')} />}

      <UnitInput
        id="goal-target"
        label={v.metric === 'weight' ? 'Target weight' : 'Target'}
        unit={metric.unit}
        step={metric.step}
        min="0"
        value={v.target}
        onChange={set('target')}
        error={shown.target}
      />

      {v.metric === 'weight' && (
        <UnitInput
          id="goal-start"
          label="Your weight now"
          unit="kg"
          step="0.1"
          min="20"
          max="400"
          value={v.startValue}
          onChange={set('startValue')}
          error={shown.startValue}
          hint={latestKg != null ? `From your last logged weight (${latestKg.toFixed(1)} kg)` : 'Progress is measured from here'}
        />
      )}

      <div>
        <ChoiceChips label="By when" options={periodsFor(v.metric)} value={v.period} onChange={set('period')} grid />
        {v.period === 'date' && (
          <div className="mt-2">
            <label htmlFor="goal-end" className="sr-only">
              End date
            </label>
            <input
              id="goal-end"
              type="date"
              value={v.endDate}
              min={today}
              onChange={(e) => set('endDate')(e.target.value)}
              onClick={showNativePicker}
              className="input-field min-h-12"
              aria-invalid={shown.endDate ? 'true' : undefined}
            />
            {shown.endDate && <p className="mt-1.5 text-[13px] text-rose-700">{shown.endDate}</p>}
          </div>
        )}
      </div>

      <p className="rounded-xl bg-indigo-50 px-3.5 py-3 text-sm leading-snug text-indigo-900 dark:bg-indigo-500/15 dark:text-indigo-100" aria-live="polite">
        {target > 0 && !(v.period === 'date' && !v.endDate) ? goalPreview(draft) : 'Pick a target to see the goal.'}
        {v.period === 'year' && !goal && ` Ends ${format(new Date(new Date().getFullYear(), 11, 31), 'd MMM')}.`}
      </p>

      <div>
        <p className="mb-2 text-[15px] font-medium text-ink" id="goal-priority-label">
          Priority
        </p>
        <div role="radiogroup" aria-labelledby="goal-priority-label" className="grid grid-cols-3 gap-2">
          {PRIORITIES.map((p) => (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={v.priority === p.value}
              onClick={() => set('priority')(p.value)}
              className={`inline-flex min-h-12 items-center justify-center rounded-full text-[15px] font-medium ring-1 ring-inset transition active:scale-95 ${
                v.priority === p.value ? p.selected : p.idle
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="alert-error">{error}</p>}
    </HealthSheet>
  )
}
