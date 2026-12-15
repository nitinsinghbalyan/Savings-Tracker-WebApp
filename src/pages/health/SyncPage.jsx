import { useState } from 'react'
import { addMinutes, format, parseISO } from 'date-fns'
import { RefreshCw } from 'lucide-react'
import HealthPageHeader from '../../components/health/HealthPageHeader'
import SectionLabel from '../../components/health/SectionLabel'
import { STATUS_STYLES, datasetChip } from '../../components/health/syncStatusStyles'
import { useHealthSync } from '../../hooks/useHealthSync'
import { useHealthQuery } from '../../hooks/useHealthQuery'
import {
  AUTO_SYNC_INTERVALS,
  failedDatasets,
  getWorkoutStats,
  keyDaysLeft,
  probeGarmin,
  readAutoSyncPrefs,
  saveAutoSyncPrefs,
  saveKeyExpiry,
  syncErrorMessage,
  syncStatusOf,
} from '../../lib/health'
import { clockLabel } from '../../lib/healthStats'

// Garmin sync (session 98) — replaces the session-97 "Health (beta)" page:
// status hero, per-dataset status, history import, connection, auto-sync,
// recent syncs and the endpoint check.

const SETUP_CODES = new Set(['garmin_not_configured', 'migration_missing'])
// Retrying cannot help these: only a Vercel setting changes the answer.
const NO_RETRY_CODES = new Set(['garmin_not_owner', 'garmin_owner_not_set'])

const ROWS = [
  { key: 'activities', name: 'Activities', sub: 'Summary: distance, time, heart rate' },
  { key: 'daily', name: 'Daily stats', sub: 'Steps, calories, intensity, resting HR' },
  { key: 'sleep', name: 'Sleep', sub: 'Duration, score, stages and times' },
  { key: 'hrv', name: 'HRV', sub: 'Overnight average' },
  { key: 'daily', name: 'Body battery and stress', sub: 'Daily high, low, average', id: 'battery' },
  { key: null, name: 'VO2 max, training status', sub: 'Garmin may not share these', id: 'vo2' },
]

const DATASET_NAMES = { daily: 'Daily stats', sleep: 'Sleep', hrv: 'HRV', activities: 'Activities' }

const FAILED_TITLES = {
  garmin_key_invalid: 'Garmin rejected the key',
  garmin_rate_limited: 'Garmin asked us to slow down',
  garmin_not_configured: 'Garmin is not connected yet',
  garmin_owner_not_set: 'Garmin needs one more setting',
  garmin_not_owner: 'Garmin is not set up for this account',
  migration_missing: 'Health tables are not set up',
  network: 'Could not reach the server',
  not_signed_in: 'Your session has expired',
}

function SetupSteps({ code }) {
  return (
    <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm">
      {code === 'migration_missing' && (
        <li>
          Run <code className="text-xs">supabase/add_health_tables.sql</code> in the Supabase SQL editor.
        </li>
      )}
      <li>In Garmin Connect on the web, open the Personal API settings and create a key (choose the 1-year expiry).</li>
      <li>
        In Vercel → Project → Settings → Environment Variables, add{' '}
        <code className="text-xs">GARMIN_PERSONAL_API_KEY</code> for Production, then redeploy.
      </li>
      <li>Come back here and tap Sync now.</li>
    </ol>
  )
}

function OwnerSteps({ userId }) {
  return (
    <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm">
      <li>
        In Vercel → Project → Settings → Environment Variables, add{' '}
        <code className="text-xs">GARMIN_OWNER_USER_ID</code> for Production
        {userId ? (
          <>
            {' '}
            with your login’s id: <code className="n break-all text-xs">{userId}</code>
          </>
        ) : (
          ' with your Supabase user id (Supabase → Authentication → Users)'
        )}
        .
      </li>
      <li>Redeploy, then come back here and tap Sync now.</li>
    </ol>
  )
}

function ReplaceKeySteps() {
  return (
    <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ink-muted">
      <li>In Garmin Connect on the web, open the Personal API settings and create a new key.</li>
      <li>
        In Vercel → Project → Settings → Environment Variables, replace{' '}
        <code className="text-xs">GARMIN_PERSONAL_API_KEY</code> with it, then redeploy.
      </li>
      <li>Set the new expiry date below and tap Sync now.</li>
    </ol>
  )
}

export default function SyncPage() {
  const { state, syncing, syncError, lastResult, syncNow, version, reload } = useHealthSync()
  const [prefs, setPrefs] = useState(readAutoSyncPrefs)
  const [showReplace, setShowReplace] = useState(false)

  const updatePrefs = (patch) => {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    saveAutoSyncPrefs(next)
  }

  return (
    <>
      <HealthPageHeader title="Garmin sync" subtitle="Health › Sync" backTo="/health" backLabel="Back to Today" />
      <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-3 lg:px-8">
        {!state ? (
          <div className="card h-36 animate-pulse" aria-busy="true" aria-label="Loading" />
        ) : (
          <>
            <Hero
              state={state}
              syncing={syncing}
              syncError={syncError}
              lastResult={lastResult}
              intervalMin={prefs.intervalMin}
              onSync={syncNow}
              onReplace={() => setShowReplace(true)}
            />
            {!state.missingTables && (
              <>
                <Datasets state={state} />
                {state.hasDetails && <HistoryImport state={state} version={version} />}
                <Connection
                  state={state}
                  showReplace={showReplace}
                  onToggleReplace={() => setShowReplace((v) => !v)}
                  onSaved={reload}
                />
                <AutoSync prefs={prefs} onChange={updatePrefs} />
                {state.hasDetails && <RecentSyncs log={state.log} />}
                {!state.hasDetails && (
                  <p className="rounded-2xl bg-paper-card px-4 py-3 text-sm text-ink-soft ring-1 ring-ink-hairline">
                    Run <code className="text-xs">supabase/add_health_sync_details.sql</code> in the Supabase SQL
                    editor to turn on the history import, the key-expiry reminder and the list of recent syncs.
                  </p>
                )}
              </>
            )}
            <EndpointCheck />
          </>
        )}
      </main>
    </>
  )
}

function Hero({ state, syncing, syncError, lastResult, intervalMin, onSync, onReplace }) {
  // A failure this visit (even one the server could not record, like no network) wins.
  const status = syncError && !syncing ? 'failed' : syncStatusOf(state, { syncing })
  const errorCode = syncError?.code ?? state.last_error ?? (state.missingTables ? 'migration_missing' : null)
  const last = state.last_synced_at ? clockLabel(state.last_synced_at) : null
  const nextAt = state.last_synced_at ? format(addMinutes(parseISO(state.last_synced_at), intervalMin), 'h:mm a') : null
  const failed = failedDatasets(state)
  const left = keyDaysLeft(state)

  let title
  let body
  let primary = { label: 'Sync now', onClick: onSync }
  let secondary = null
  switch (status) {
    case 'syncing':
      title = 'Syncing with Garmin…'
      body = 'Pulling the last 30 days of sleep, steps and heart rate, plus new workouts.'
      primary = null
      break
    case 'ok':
      title = 'All caught up'
      body = `Last sync ${last}. Next auto-sync around ${nextAt} while the app is open.`
      break
    case 'partial': {
      const limited = failed.some((f) => f.status === 'rate_limited')
      title = 'Partly synced'
      body = `${failed.map((f) => DATASET_NAMES[f.name] ?? f.name).join(', ')} didn’t come in — ${
        limited ? 'Garmin limited requests' : 'Garmin did not answer'
      }. The rest synced at ${last}; the missing part retries with the next sync.`
      primary = { label: 'Try now anyway', onClick: onSync }
      break
    }
    case 'expiring':
      title = left < 0 ? 'Your Garmin key has expired' : `Your Garmin key expires in ${left} day${left === 1 ? '' : 's'}`
      body =
        left < 0
          ? `It expired on ${format(parseISO(state.key_expires_on), 'd MMM')}. Create a new Personal API key in Garmin Connect on the web and replace it in Vercel.`
          : `Sync stops on ${format(parseISO(state.key_expires_on), 'd MMM')}. Create a new Personal API key in Garmin Connect on the web and replace it in Vercel.`
      primary = { label: 'How to replace the key', onClick: onReplace }
      secondary = { label: 'Sync now', onClick: onSync }
      break
    case 'failed':
      title = FAILED_TITLES[errorCode] ?? 'Garmin didn’t respond'
      body = `${syncErrorMessage(errorCode)}${last ? ` Nothing new since ${last}; everything synced before then is safe.` : ''}`
      primary = { label: 'Try again', onClick: onSync }
      if (errorCode === 'garmin_key_invalid') secondary = { label: 'How to replace the key', onClick: onReplace }
      if (NO_RETRY_CODES.has(errorCode)) primary = null
      break
    case 'setup':
      title = 'Health tables are not set up'
      body = 'Four one-time steps connect your Garmin watch:'
      primary = null
      break
    default:
      title = 'Not synced yet'
      body = 'Sync now pulls your last 30 days of sleep, steps and heart rate, and your workouts.'
  }

  const style = STATUS_STYLES[status]
  return (
    <section className={`rounded-2xl p-4 ring-1 ${style.box}`} aria-live="polite">
      <div className="flex gap-3">
        <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="mt-1 text-sm leading-snug">{body}</p>
          {status === 'failed' && syncError?.detail && <p className="n mt-1 break-words text-xs opacity-80">{syncError.detail}</p>}
          {(status === 'failed' || status === 'setup') && SETUP_CODES.has(errorCode) && <SetupSteps code={errorCode} />}
          {status === 'failed' && errorCode === 'garmin_owner_not_set' && <OwnerSteps userId={syncError?.userId} />}
          {lastResult && !syncing && status !== 'failed' && (
            <p className="mt-1 text-xs opacity-80" role="status">
              Last run: {lastResult.days} day{lastResult.days === 1 ? '' : 's'} and {lastResult.workouts} workout
              {lastResult.workouts === 1 ? '' : 's'}.
            </p>
          )}
          {(primary || secondary || syncing) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {syncing && (
                <span className="btn-secondary pointer-events-none opacity-70">
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Syncing…
                </span>
              )}
              {primary && (
                <button type="button" onClick={primary.onClick} className="btn-primary">
                  {primary.label === 'Sync now' || primary.label.startsWith('Try') ? (
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  {primary.label}
                </button>
              )}
              {secondary && (
                <button type="button" onClick={secondary.onClick} disabled={syncing} className="btn-secondary">
                  {secondary.label}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function Datasets({ state }) {
  const datasets = state.datasets && typeof state.datasets === 'object' ? state.datasets : {}
  return (
    <section className="card flex flex-col gap-1 px-4 py-3" aria-label="What syncs">
      <div className="flex justify-between pb-1">
        <SectionLabel>What syncs</SectionLabel>
        <SectionLabel>Last success</SectionLabel>
      </div>
      <ul className="divide-y divide-ink-hairline">
        {ROWS.map((row) => {
          const d = row.key ? datasets[row.key] : null
          // Before the details migration, a good last sync stands in for each row.
          const status = row.key ? d?.status ?? (state.last_synced_at && !state.last_error ? 'ok' : null) : 'na'
          const chip = datasetChip(status)
          const when = row.key ? clockLabel(d?.last_ok_at ?? (state.hasDetails ? null : state.last_synced_at)) : null
          return (
            <li key={row.id ?? row.key} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium text-ink">{row.name}</p>
                <p className="truncate text-xs text-ink-soft">{row.sub}</p>
              </div>
              <div className="shrink-0 text-right">
                <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${chip.cls}`}>{chip.label}</span>
                <p className="n mt-0.5 text-[11px] text-ink-soft">{when ?? '—'}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const loadStats = () => getWorkoutStats()

function HistoryImport({ state, version }) {
  const { data } = useHealthQuery(loadStats, version)
  const oldest = data?.oldest ? format(parseISO(data.oldest), 'MMM yyyy') : null
  return (
    <section className="card flex flex-col gap-1.5" aria-label="History import">
      <div className="flex items-baseline justify-between">
        <SectionLabel>History import</SectionLabel>
        <span className="text-xs font-semibold text-ink">{state.history_complete ? 'Complete' : 'In progress'}</span>
      </div>
      <p className="text-sm text-ink-muted">
        {!data
          ? 'Counting workouts…'
          : state.history_complete
            ? `All ${data.count} workouts are in${oldest ? `, back to ${oldest}` : ''}.`
            : data.count
              ? `${data.count} workouts so far${oldest ? `, back to ${oldest}` : ''}. Older ones come in 100 at a time with each sync, so Garmin doesn’t block the daily sync.`
              : 'Older workouts come in 100 at a time with each sync.'}
      </p>
    </section>
  )
}

function Connection({ state, showReplace, onToggleReplace, onSaved }) {
  const keyStatus =
    state.last_error === 'garmin_key_invalid'
      ? 'Rejected by Garmin'
      : state.last_error === 'garmin_not_configured'
        ? 'Not set'
        : state.last_synced_at
          ? 'Set in Vercel · working'
          : 'Set in Vercel'
  return (
    <section className="card flex flex-col gap-2.5 text-sm" aria-label="Connection">
      <SectionLabel>Connection</SectionLabel>
      <div className="flex justify-between gap-3">
        <span className="text-ink-soft">Personal API key</span>
        <span className="text-right text-ink">{keyStatus}</span>
      </div>
      {state.hasDetails && <KeyExpiry key={state.key_expires_on ?? 'none'} initial={state.key_expires_on ?? ''} onSaved={onSaved} />}
      <div className="flex justify-between gap-3">
        <span className="text-ink-soft">Access token</span>
        <span className="text-ink">Renews every 24 h</span>
      </div>
      <button
        type="button"
        onClick={onToggleReplace}
        aria-expanded={showReplace}
        className="min-h-11 self-start text-sm font-semibold text-accent"
      >
        {showReplace ? 'Hide steps' : 'Replace key'}
      </button>
      {showReplace && <ReplaceKeySteps />}
    </section>
  )
}

function KeyExpiry({ initial, onSaved }) {
  const [value, setValue] = useState(initial)
  const [status, setStatus] = useState(null) // saving | saved | error message
  const save = async (next) => {
    setValue(next)
    setStatus('saving')
    try {
      await saveKeyExpiry(next)
      setStatus('saved')
      onSaved()
    } catch (err) {
      setStatus(err?.message ?? 'Could not save')
    }
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor="garmin-key-expiry" className="text-ink-soft">
        Key expires
        {status && status !== 'saving' && status !== 'saved' && <span className="block text-xs text-rose-700">{status}</span>}
        {status === 'saved' && <span className="block text-xs text-emerald-700">Saved</span>}
      </label>
      <input
        id="garmin-key-expiry"
        type="date"
        value={value}
        onChange={(e) => save(e.target.value)}
        className="n min-h-11 rounded-xl border border-ink-rule bg-paper-card px-2 text-sm text-ink"
      />
    </div>
  )
}

function AutoSync({ prefs, onChange }) {
  return (
    <section className="card flex flex-col gap-3" aria-label="Auto-sync">
      <SectionLabel>Auto-sync</SectionLabel>
      <div className="flex gap-1 rounded-xl bg-paper-sunk p-1 ring-1 ring-ink-hairline" role="group" aria-label="How often">
        {AUTO_SYNC_INTERVALS.map((option) => (
          <button
            key={option.minutes}
            type="button"
            onClick={() => onChange({ intervalMin: option.minutes })}
            aria-pressed={prefs.intervalMin === option.minutes}
            className={`min-h-10 flex-1 rounded-[10px] text-sm font-semibold transition ${
              prefs.intervalMin === option.minutes ? 'bg-paper-card text-ink shadow-sm' : 'text-ink-soft'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span id="sync-on-open" className="text-sm text-ink">
          Sync when I open the app
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={prefs.onOpen}
          aria-labelledby="sync-on-open"
          onClick={() => onChange({ onOpen: !prefs.onOpen })}
          className={`relative h-7 w-12 shrink-0 rounded-full transition ${prefs.onOpen ? 'bg-accent' : 'bg-ink-rule'}`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${prefs.onOpen ? 'left-[22px]' : 'left-0.5'}`}
          />
        </button>
      </div>
      <p className="text-xs text-ink-soft">Saved on this device. Syncs run while the app is open.</p>
    </section>
  )
}

const OUTCOME_DOT = { ok: 'bg-emerald-500', partial: 'bg-amber-500', failed: 'bg-rose-500' }

function RecentSyncs({ log }) {
  const entries = Array.isArray(log) ? log : []
  return (
    <section className="card flex flex-col gap-1.5" aria-label="Recent syncs">
      <SectionLabel>Recent syncs</SectionLabel>
      {entries.length === 0 ? (
        <p className="text-sm text-ink-soft">The next sync starts the list.</p>
      ) : (
        <ul className="divide-y divide-ink-hairline">
          {entries.map((entry, i) => (
            <li key={`${entry.at}-${i}`} className="flex items-start gap-3 py-2 text-sm">
              <span className="n w-24 shrink-0 text-xs text-ink-soft">{clockLabel(entry.at)}</span>
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${OUTCOME_DOT[entry.outcome] ?? 'bg-ink-faint'}`} aria-hidden="true" />
              <span className="min-w-0 flex-1 text-ink">{entry.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function EndpointCheck() {
  const [probe, setProbe] = useState(null) // { running } | { checks, date } | { error }
  const run = async () => {
    setProbe({ running: true })
    try {
      const result = await probeGarmin()
      setProbe({ date: result.date, checks: result.checks ?? {} })
    } catch (err) {
      setProbe({ error: err?.code ?? 'sync_failed', detail: err?.detail ?? null })
    }
  }
  return (
    <section className="card flex flex-col gap-1" aria-label="Troubleshooting">
      <SectionLabel>Troubleshooting</SectionLabel>
      <button
        type="button"
        onClick={run}
        disabled={probe?.running}
        className="min-h-11 self-start text-sm font-semibold text-accent disabled:opacity-50"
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
        <>
          <ul className="space-y-1 text-xs text-ink-soft" aria-label={`Endpoint check for ${probe.date}`}>
            {Object.entries(probe.checks).map(([name, check]) => (
              <li key={name} className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-ink">{name}</span>
                <span className="n min-w-0 truncate text-right">
                  {check.error ?? check.status}
                  {check.shape?.keys ? ` · ${check.shape.keys.length} field${check.shape.keys.length === 1 ? '' : 's'}` : ''}
                  {check.shape?.type === 'array' ? ` · ${check.shape.length} items` : ''}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                ?.writeText(JSON.stringify({ date: probe.date, checks: probe.checks }, null, 2))
                .then(() => setProbe((p) => ({ ...p, copied: true })), () => {})
            }
            className="min-h-11 self-start text-xs font-semibold text-accent"
          >
            {probe.copied ? 'Copied — paste it to Claude' : 'Copy details (field names only)'}
          </button>
        </>
      )}
    </section>
  )
}
