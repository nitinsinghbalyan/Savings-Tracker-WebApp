import Sparkline from './Sparkline'

/**
 * One stat on Daily stats. `missing` = Garmin sent nothing for this day: the
 * design's dashed "Not synced yet · Last: 44 ms, Sat" tile.
 */
export default function StatTile({ label, value, unit, sub, series, lineClass = 'text-accent', missing, lastText, footer }) {
  if (missing) {
    return (
      <div className="flex flex-col gap-1 rounded-2xl border border-dashed border-amber-300 bg-amber-50/40 p-3.5 dark:border-amber-500/40 dark:bg-amber-500/10">
        <p className="text-[13px] text-ink-soft">{label}</p>
        <p className="n text-[22px] font-semibold text-amber-800">—</p>
        <p className="text-xs text-amber-800">Not synced yet</p>
        {lastText && <p className="mt-auto text-xs text-ink-soft">{lastText}</p>}
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-ink-rule bg-paper-card p-3.5">
      <p className="text-[13px] text-ink-soft">{label}</p>
      <p className="n text-[22px] font-semibold text-ink">
        {value}
        {unit && value !== '—' && <span className="text-xs font-normal text-ink-soft"> {unit}</span>}
      </p>
      {sub && <p className="text-xs text-ink-soft">{sub}</p>}
      {series && <Sparkline values={series} className={`mt-auto ${lineClass}`} />}
      {footer}
    </div>
  )
}
