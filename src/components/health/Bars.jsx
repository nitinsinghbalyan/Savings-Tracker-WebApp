// Simple vertical bar chart: one bar per value, a label under each. The
// highlighted bar (usually the latest) is solid accent; the rest are tinted.
export default function Bars({ values, labels, highlight = values.length - 1, height = 64, barClass, ariaLabel }) {
  const max = Math.max(...values.map((v) => v ?? 0), 0)
  return (
    <div role={ariaLabel ? 'img' : undefined} aria-label={ariaLabel}>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {values.map((v, i) => {
          const pct = max > 0 && v > 0 ? Math.max(6, Math.round((v / max) * 100)) : 6
          const tone =
            barClass?.(v, i) ??
            (v <= 0 ? 'bg-ink-hairline' : i === highlight ? 'bg-accent' : 'bg-accent/30')
          return <div key={i} className={`flex-1 rounded-md ${tone}`} style={{ height: `${pct}%` }} />
        })}
      </div>
      {labels && (
        <div className="mt-1 flex gap-1.5" aria-hidden="true">
          {labels.map((label, i) => (
            <span
              key={i}
              className={`flex-1 truncate text-center text-[11px] ${i === highlight ? 'font-semibold text-ink' : 'text-ink-soft'}`}
            >
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
