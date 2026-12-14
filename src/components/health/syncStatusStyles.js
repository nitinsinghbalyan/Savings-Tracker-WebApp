// Colour per sync status (lib/health.js syncStatusOf). Tailwind pastel pairs
// that index.css re-tints for dark mode.
export const STATUS_STYLES = {
  ok: { box: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500' },
  partial: { box: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
  expiring: { box: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500' },
  failed: { box: 'bg-rose-50 text-rose-800 ring-rose-200', dot: 'bg-rose-500' },
  syncing: { box: 'bg-sky-50 text-sky-800 ring-sky-200', dot: 'bg-sky-500 animate-pulse' },
  never: { box: 'bg-paper-card text-ink-muted ring-ink-rule', dot: 'bg-ink-faint' },
  setup: { box: 'bg-paper-card text-ink-muted ring-ink-rule', dot: 'bg-ink-faint' },
}

// Dataset chips on the Sync screen.
export const DATASET_CHIPS = {
  ok: { label: 'Synced', cls: 'bg-emerald-50 text-emerald-800' },
  empty: { label: 'No data', cls: 'bg-paper-sunk text-ink-muted' },
  rate_limited: { label: 'Retry soon', cls: 'bg-amber-50 text-amber-800' },
  failed: { label: 'Failed', cls: 'bg-rose-50 text-rose-800' },
  na: { label: 'Not sent', cls: 'bg-paper-sunk text-ink-muted' },
  unknown: { label: 'Not yet', cls: 'bg-paper-sunk text-ink-muted' },
}

export function datasetChip(status) {
  if (!status) return DATASET_CHIPS.unknown
  if (String(status).startsWith('failed')) return DATASET_CHIPS.failed
  return DATASET_CHIPS[status] ?? DATASET_CHIPS.unknown
}
