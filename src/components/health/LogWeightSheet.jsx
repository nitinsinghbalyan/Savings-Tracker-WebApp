import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import HealthSheet, { UnitInput } from './HealthSheet'
import { deleteWeight, getLatestWeight, getWeights, saveWeight } from '../../lib/health'
import { isoDay, shortDayLabel } from '../../lib/healthStats'
import { showNativePicker } from '../../lib/datePicker'

/**
 * + → Log weight. One reading per day: logging again on a day that already
 * has one replaces it (the button says so). Weight comes only from here; no
 * Garmin scale is synced (user's choice, session 99).
 */
export default function LogWeightSheet({ open, onClose, initialDate, onSaved }) {
  if (!open) return null
  return <LogWeightForm onClose={onClose} initialDate={initialDate} onSaved={onSaved} />
}

function LogWeightForm({ onClose, initialDate, onSaved }) {
  const today = isoDay(new Date())
  const [date, setDate] = useState(initialDate && initialDate <= today ? initialDate : today)
  const [kg, setKg] = useState('')
  const [note, setNote] = useState('')
  const [latest, setLatest] = useState(null)
  const [existing, setExisting] = useState({ date: null, row: null })
  const [missing, setMissing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    let cancelled = false
    getLatestWeight().then(
      (row) => !cancelled && setLatest(row),
      () => {},
    )
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getWeights({ from: date, to: date }).then(
      (rows) => {
        if (cancelled) return
        if (rows === null) setMissing(true)
        setExisting({ date, row: rows?.[0] ?? null })
      },
      () => {},
    )
    return () => {
      cancelled = true
    }
  }, [date])

  const existingRow = existing.date === date ? existing.row : null
  const value = Number(kg)
  const kgError = kg === '' ? 'Enter your weight' : !(value >= 20 && value <= 400) ? 'Between 20 and 400 kg' : null
  const dateError = !date ? 'Pick a date' : date > today ? 'That day has not happened yet' : null

  const submit = async () => {
    setTouched(true)
    if (kgError || dateError || missing) return
    setSaving(true)
    setError(null)
    try {
      await saveWeight({ date, kg: value, note })
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err?.message ?? 'Failed to save your weight')
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!existingRow || !window.confirm(`Delete the ${existingRow.kg.toFixed(1)} kg reading for ${format(parseISO(date), 'd MMM')}?`)) return
    setSaving(true)
    setError(null)
    try {
      await deleteWeight(existingRow.id)
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err?.message ?? 'Failed to delete the weight')
      setSaving(false)
    }
  }

  return (
    <HealthSheet
      open
      onClose={onClose}
      title="Log weight"
      busy={saving}
      onSubmit={submit}
      footer={
        <>
          <button type="submit" className="btn-primary min-h-12 w-full text-base" disabled={saving || missing}>
            {saving ? 'Saving…' : existingRow ? 'Replace' : 'Save'}
          </button>
          {existingRow && (
            <button type="button" onClick={remove} className="btn-secondary min-h-11 w-full" disabled={saving}>
              Delete this reading
            </button>
          )}
        </>
      }
    >
      {missing && (
        <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-[13px] text-amber-800 dark:bg-amber-500/10">
          Weight needs a one-time setup: run <span className="n">supabase/add_health_goals_weight.sql</span> in the
          Supabase SQL editor.
        </p>
      )}
      <UnitInput
        id="weight-kg"
        label="Weight"
        unit="kg"
        step="0.1"
        value={kg}
        onChange={setKg}
        placeholder={latest ? latest.kg.toFixed(1) : '0.0'}
        min="20"
        max="400"
        autoFocus
        error={touched ? kgError : null}
        hint={latest ? `Last: ${latest.kg.toFixed(1)} kg, ${shortDayLabel(latest.date)}` : 'Your first reading'}
      />
      <div>
        <label htmlFor="weight-date" className="mb-2 block text-[15px] font-medium text-ink">
          Date
        </label>
        <input
          id="weight-date"
          type="date"
          value={date}
          max={today}
          onChange={(e) => setDate(e.target.value)}
          onClick={showNativePicker}
          className="input-field min-h-12"
          aria-invalid={touched && dateError ? 'true' : undefined}
        />
        {existingRow && (
          <p className="mt-1.5 text-[13px] text-ink-soft">
            {format(parseISO(date), 'd MMM')} already has {existingRow.kg.toFixed(1)} kg. Saving replaces it.
          </p>
        )}
        {touched && dateError && <p className="mt-1.5 text-[13px] text-rose-700">{dateError}</p>}
      </div>
      <div>
        <label htmlFor="weight-note" className="mb-2 block text-[15px] font-medium text-ink">
          Note <span className="font-normal text-ink-soft">(optional)</span>
        </label>
        <input
          id="weight-note"
          type="text"
          value={note}
          maxLength={120}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Morning, before breakfast"
          className="input-field min-h-12"
        />
      </div>
      {error && <p className="alert-error">{error}</p>}
    </HealthSheet>
  )
}
