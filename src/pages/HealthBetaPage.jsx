import { useCallback, useEffect, useRef, useState } from 'react'
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { Activity, RefreshCw } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { CategoriesPageHeader } from '../components/CategoryTreeManager'
import SettingsSection from '../components/SettingsSection'
import {
  formatDuration,
  formatWorkoutType,
  getGarminSyncState,
  getHealthDaily,
  getHealthWorkouts,
  probeGarmin,
  shouldAutoSync,
  syncErrorMessage,
  syncGarmin,
} from '../lib/health'

// Health (beta), session 97: the proof that Garmin data reaches the app.
// Deliberately plain — a status card, the last 14 days and recent workouts.
// The real health design comes once real numbers are visible.

const SETUP_CODES = new Set(['garmin_not_configured', 'migration_missing'])

function fmt(value, suffix = '') {
  return value == null ? '—' : `${Number(value).toLocaleString('en-IN')}${suffix}`
}

function sleepLabel(minutes) {
  if (minutes == null) return '—'
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

// Plain fetcher (no state) so the page effect only sets state in a callback.
async function fetchSnapshot() {
  const [nextState, nextDays, nextWorkouts] = await Promise.all([
    getGarminSyncState().catch(() => null),
    getHealthDaily({ days: 14 }).catch(() => []),
    getHealthWorkouts({ limit: 20 }).catch(() => []),
  ])
  return { nextState, nextDays, nextWorkouts }
}

function Stat({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-[.08em] text-ink-faint">{label}</p>
      <p className="n truncate text-sm font-medium text-ink">{value}</p>
    </div>
  )
}

function SetupSteps({ code }) {
  return (
    <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-ink-soft">
      {code === 'migration_missing' && (
        <li>
          Run <code className="text-xs">supabase/add_health_tables.sql</code> in the Supabase SQL
          editor.
        </li>
      )}
      <li>
        In Garmin Connect on the web, open the Personal API settings and create a key (choose the
        1-year expiry).
      </li>
      <li>
        In Vercel → Project → Settings → Environment Variables, add{' '}
        <code className="text-xs">GARMIN_PERSONAL_API_KEY</code> for Production, then redeploy.
      </li>
      <li>Come back here and tap Sync now.</li>
    </ol>
  )
}

export default function HealthBetaPage() {
  const { user, authReady } = useAuth()
  const ready = Boolean(user) && authReady

  const [state, setState] = useState(null)
  const [days, setDays] = useState([])
  const [workouts, setWorkouts] = useState([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [errorCode, setErrorCode] = useState(null)
  const [errorDetail, setErrorDetail] = useState(null)
  const [lastResult, setLastResult] = useState(null)
  const [probe, setProbe] = useState(null) // { running } | { checks, date } | { error }
  const autoSyncedRef = useRef(false)

  const applySnapshot = useCallback(({ nextState, nextDays, nextWorkouts }) => {
    setState(nextState)
    setDays(nextDays)
    setWorkouts(nextWorkouts)
    setLoading(false)
  }, [])

  const reload = useCallback(
    () => fetchSnapshot().then(applySnapshot),
    [applySnapshot],
  )

  const runSync = useCallback(async () => {
    setSyncing(true)
    setErrorCode(null)
    setErrorDetail(null)
    try {
      const result = await syncGarmin()
      setLastResult(result)
    } catch (err) {
      setErrorCode(err?.code ?? 'sync_failed')
      setErrorDetail(err?.detail ?? null)
    } finally {
      await reload()
      setSyncing(false)
    }
  }, [reload])

  const runProbe = useCallback(async () => {
    setProbe({ running: true })
    try {
      const result = await probeGarmin()
      setProbe({ date: result.date, checks: result.checks ?? {} })
    } catch (err) {
      setProbe({ error: err?.code ?? 'sync_failed', detail: err?.detail ?? null })
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    fetchSnapshot().then((snapshot) => {
      if (cancelled) return
      applySnapshot(snapshot)
      if (autoSyncedRef.current) return
      autoSyncedRef.current = true
      if (shouldAutoSync(snapshot.nextState)) runSync()
    })
    return () => {
      cancelled = true
    }
  }, [ready, applySnapshot, runSync])

  const missingTables = Boolean(state?.missingTables)
  const shownError = errorCode ?? (missingTables ? 'migration_missing' : state?.last_error ?? null)
  const lastSyncedAt = state?.last_synced_at ? parseISO(state.last_synced_at) : null

  return (
    <>
      <CategoriesPageHeader title="Health (beta)" />

      <main className="page-container space-y-6 py-4">
        <SettingsSection title="Garmin Connect">
          <div className="space-y-3 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink">
                  {lastSyncedAt
                    ? `Last synced ${formatDistanceToNow(lastSyncedAt, { addSuffix: true })}`
                    : loading
                      ? 'Checking…'
                      : 'Not synced yet'}
                </p>
                <p className="text-xs text-ink-faint">
                  Pulled from your Garmin account with your Personal API key. Only you can see it.
                </p>
              </div>
              <button
                type="button"
                onClick={runSync}
                disabled={syncing || !ready}
                className="btn-secondary min-h-11 shrink-0 px-4 text-sm disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                {syncing ? 'Syncing…' : 'Sync now'}
              </button>
            </div>

            {lastResult && !errorCode && (
              <p className="text-xs text-ink-soft" role="status">
                Synced {lastResult.days} day{lastResult.days === 1 ? '' : 's'} and{' '}
                {lastResult.workouts} workout{lastResult.workouts === 1 ? '' : 's'}.
              </p>
            )}

            {shownError && (
              <div className="rounded-lg border border-ink-rule bg-paper-card p-3" role="alert">
                <p className="text-sm text-ink">{syncErrorMessage(shownError)}</p>
                {errorCode && errorDetail && (
                  <p className="n mt-1 break-words text-xs text-ink-faint">{errorDetail}</p>
                )}
                {SETUP_CODES.has(shownError) && <SetupSteps code={shownError} />}
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={runProbe}
                disabled={!ready || probe?.running}
                className="min-h-11 text-sm font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50"
              >
                {probe?.running ? 'Checking endpoints…' : 'Check Garmin endpoints'}
              </button>
              {probe?.error && (
                <p className="text-xs text-ink-soft">
                  {syncErrorMessage(probe.error)}
                  {probe.detail ? ` (${probe.detail})` : ''}
                </p>
              )}
              {probe?.checks && (
                <ul className="space-y-1 text-xs text-ink-soft" aria-label={`Endpoint check for ${probe.date}`}>
                  {Object.entries(probe.checks).map(([name, check]) => (
                    <li key={name} className="flex items-baseline justify-between gap-3">
                      <span className="font-medium text-ink">{name}</span>
                      <span className="n min-w-0 truncate text-right">
                        {check.error ?? check.status}
                        {check.shape?.keys
                          ? ` · ${check.shape.keys.length} field${check.shape.keys.length === 1 ? '' : 's'}`
                          : ''}
                        {check.shape?.type === 'array' ? ` · ${check.shape.length} items` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {probe?.checks && (
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard
                      ?.writeText(JSON.stringify({ date: probe.date, checks: probe.checks }, null, 2))
                      .then(() => setProbe((p) => ({ ...p, copied: true })), () => {})
                  }
                  className="min-h-11 text-xs font-medium text-brand-600 hover:text-brand-700"
                >
                  {probe.copied ? 'Copied — paste it to Claude' : 'Copy details (field names only)'}
                </button>
              )}
            </div>
          </div>
        </SettingsSection>

        <SettingsSection title="Last 14 days">
          {loading ? (
            <div className="space-y-2 px-4 py-3" aria-busy="true">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-paper-line" />
              ))}
            </div>
          ) : days.length === 0 ? (
            <p className="px-4 py-4 text-sm text-ink-soft">No daily data yet.</p>
          ) : (
            <ul className="divide-y divide-ink-hairline">
              {days.map((d) => (
                <li key={d.date} className="px-4 py-3">
                  <p className="mb-1.5 text-xs font-medium text-ink-soft">
                    {format(parseISO(d.date), 'EEE, d MMM')}
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    <Stat label="Steps" value={fmt(d.steps)} />
                    <Stat label="Sleep" value={sleepLabel(d.sleep_minutes)} />
                    <Stat label="Rest HR" value={fmt(d.resting_hr)} />
                    <Stat label="HRV" value={fmt(d.hrv_avg)} />
                    <Stat
                      label="Battery"
                      value={
                        d.body_battery_high == null
                          ? '—'
                          : `${d.body_battery_low ?? '—'}–${d.body_battery_high}`
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SettingsSection>

        <SettingsSection title="Recent workouts">
          {loading ? null : workouts.length === 0 ? (
            <p className="px-4 py-4 text-sm text-ink-soft">No workouts yet.</p>
          ) : (
            <ul className="divide-y divide-ink-hairline">
              {workouts.map((w) => (
                <li key={w.external_id} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper-line text-ink-soft">
                    <Activity className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {w.name || formatWorkoutType(w.type)}
                    </p>
                    <p className="truncate text-xs text-ink-faint">
                      {[
                        w.started_at ? format(parseISO(w.started_at), 'd MMM, h:mm a') : null,
                        w.distance_m ? `${(Number(w.distance_m) / 1000).toFixed(2)} km` : null,
                        w.avg_hr ? `${w.avg_hr} bpm` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </p>
                  </div>
                  <p className="n shrink-0 text-sm text-ink">{formatDuration(w.duration_s)}</p>
                </li>
              ))}
            </ul>
          )}
        </SettingsSection>
      </main>
    </>
  )
}
