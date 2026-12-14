import { useState } from 'react'
import { format } from 'date-fns'
import HealthSheet, { ChoiceChips, UnitInput } from './HealthSheet'
import { addManualWorkout, updateManualWorkout } from '../../lib/health'
import { SPORTS, isoDay, sportOf } from '../../lib/healthStats'
import { showNativePicker } from '../../lib/datePicker'

// Sport chip → the type key stored on the workout (the same keys Garmin
// uses, so sportOf() files hand-added workouts with the watch's).
const TYPE_FOR = {
  run: 'running',
  ride: 'cycling',
  walk: 'walking',
  strength: 'strength_training',
  yoga: 'yoga',
  other: 'other',
}
const SPORT_OPTIONS = Object.entries(SPORTS).map(([value, s]) => ({ value, label: s.label }))
const NO_DISTANCE = new Set(['strength', 'yoga'])

/**
 * + → Add a workout by hand, and Edit on a hand-added workout. Stored in
 * health_workouts with source 'manual'; Garmin workouts are never editable.
 */
export default function ManualWorkoutSheet({ open, onClose, workout, onSaved }) {
  if (!open) return null
  return <WorkoutForm onClose={onClose} workout={workout} onSaved={onSaved} />
}

function initialValues(workout) {
  if (!workout) {
    const now = new Date()
    return { sport: 'run', name: '', date: isoDay(now), time: format(now, 'HH:mm'), hours: '0', minutes: '30', distanceKm: '', avgHr: '', kcal: '' }
  }
  const start = workout.started_at ? new Date(workout.started_at) : new Date()
  const totalMin = Math.round((Number(workout.duration_s) || 0) / 60)
  return {
    sport: sportOf(workout.type),
    name: workout.name ?? '',
    date: isoDay(start),
    time: format(start, 'HH:mm'),
    hours: String(Math.floor(totalMin / 60)),
    minutes: String(totalMin % 60),
    distanceKm: workout.distance_m ? String(Math.round(Number(workout.distance_m) / 10) / 100) : '',
    avgHr: workout.avg_hr ? String(workout.avg_hr) : '',
    kcal: workout.kcal ? String(workout.kcal) : '',
  }
}

const inRange = (v, lo, hi) => v === '' || (Number.isFinite(Number(v)) && Number(v) >= lo && Number(v) <= hi)

function validate(v, now) {
  const errors = {}
  const durationMin = (Number(v.hours) || 0) * 60 + (Number(v.minutes) || 0)
  if (!(durationMin > 0)) errors.duration = 'Enter how long it took'
  else if (durationMin > 24 * 60) errors.duration = 'At most 24 hours'
  if (!inRange(v.hours, 0, 24) || !inRange(v.minutes, 0, 59)) errors.duration = 'Hours 0–24, minutes 0–59'
  if (!v.date || !v.time) errors.when = 'Pick a date and time'
  else if (new Date(`${v.date}T${v.time}`) > now) errors.when = 'That time has not happened yet'
  if (!NO_DISTANCE.has(v.sport) && !inRange(v.distanceKm, 0, 1000)) errors.distance = 'Between 0 and 1,000 km'
  if (!inRange(v.avgHr, 30, 250)) errors.avgHr = 'Between 30 and 250 bpm'
  if (!inRange(v.kcal, 0, 10000)) errors.kcal = 'Between 0 and 10,000 kcal'
  return { errors, durationMin }
}

function WorkoutForm({ onClose, workout, onSaved }) {
  const [v, setV] = useState(() => initialValues(workout))
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const set = (key) => (value) => setV((prev) => ({ ...prev, [key]: value }))
  const now = new Date()
  const { errors, durationMin } = validate(v, now)
  const shown = touched ? errors : {}
  const showDistance = !NO_DISTANCE.has(v.sport)

  const submit = async () => {
    setTouched(true)
    if (Object.keys(errors).length) return
    setSaving(true)
    setError(null)
    const input = {
      type: TYPE_FOR[v.sport],
      name: v.name.trim() || `${SPORTS[v.sport].label}`,
      startedAt: new Date(`${v.date}T${v.time}`).toISOString(),
      durationMin,
      distanceKm: showDistance && v.distanceKm !== '' && Number(v.distanceKm) > 0 ? v.distanceKm : null,
      avgHr: v.avgHr,
      kcal: v.kcal,
    }
    try {
      const id = workout ? (await updateManualWorkout(workout.id, input), workout.id) : await addManualWorkout(input)
      onSaved?.(id)
      onClose()
    } catch (err) {
      setError(err?.message ?? 'Failed to save the workout')
      setSaving(false)
    }
  }

  return (
    <HealthSheet
      open
      onClose={onClose}
      title={workout ? 'Edit workout' : 'Add a workout'}
      busy={saving}
      onSubmit={submit}
      footer={
        <button type="submit" className="btn-primary min-h-12 w-full text-base" disabled={saving}>
          {saving ? 'Saving…' : workout ? 'Save changes' : 'Add workout'}
        </button>
      }
    >
      {!workout && <p className="-mt-1 text-[13px] text-ink-soft">For workouts done without the watch. Garmin workouts arrive by themselves.</p>}
      <ChoiceChips label="Sport" options={SPORT_OPTIONS} value={v.sport} onChange={set('sport')} />

      <div>
        <label htmlFor="workout-name" className="mb-2 block text-[15px] font-medium text-ink">
          Name <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input
          id="workout-name"
          type="text"
          value={v.name}
          maxLength={80}
          onChange={(e) => set('name')(e.target.value)}
          placeholder={SPORTS[v.sport].label}
          className="input-field min-h-12"
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-[15px] font-medium text-ink">When</legend>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
          <input
            type="date"
            aria-label="Date"
            value={v.date}
            max={isoDay(now)}
            onChange={(e) => set('date')(e.target.value)}
            onClick={showNativePicker}
            className="input-field min-h-12 px-3"
          />
          <input
            type="time"
            aria-label="Start time"
            value={v.time}
            onChange={(e) => set('time')(e.target.value)}
            onClick={showNativePicker}
            className="input-field min-h-12 px-3"
          />
        </div>
        {shown.when && <p className="mt-1.5 text-[13px] text-rose-700">{shown.when}</p>}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[15px] font-medium text-ink">Duration</legend>
        <div className="grid grid-cols-2 gap-2">
          <UnitInput id="workout-hours" label={<span className="sr-only">Hours</span>} unit="h" step="1" inputMode="numeric" min="0" max="24" value={v.hours} onChange={set('hours')} />
          <UnitInput id="workout-minutes" label={<span className="sr-only">Minutes</span>} unit="min" step="1" inputMode="numeric" min="0" max="59" value={v.minutes} onChange={set('minutes')} />
        </div>
        {shown.duration && <p className="mt-1.5 text-[13px] text-rose-700">{shown.duration}</p>}
      </fieldset>

      {showDistance && (
        <UnitInput
          id="workout-distance"
          label={
            <>
              Distance <span className="font-normal text-ink-soft">(optional)</span>
            </>
          }
          unit="km"
          step="0.01"
          min="0"
          value={v.distanceKm}
          onChange={set('distanceKm')}
          error={shown.distance}
        />
      )}

      <div className="grid grid-cols-2 gap-2">
        <UnitInput id="workout-hr" label="Avg HR" unit="bpm" step="1" inputMode="numeric" value={v.avgHr} onChange={set('avgHr')} error={shown.avgHr} placeholder="—" />
        <UnitInput id="workout-kcal" label="Calories" unit="kcal" step="1" inputMode="numeric" value={v.kcal} onChange={set('kcal')} error={shown.kcal} placeholder="—" />
      </div>

      {error && <p className="alert-error">{error}</p>}
    </HealthSheet>
  )
}
