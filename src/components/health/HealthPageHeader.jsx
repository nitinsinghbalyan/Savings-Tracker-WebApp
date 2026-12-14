import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'

/** Back arrow + title for Health sub-screens (Daily stats, Activity, Sync). */
export default function HealthPageHeader({ title, subtitle, backTo, backLabel, children }) {
  return (
    <header className="safe-top sticky top-0 z-40 border-b border-ink-rule bg-paper-card">
      <div className="mx-auto flex max-w-content items-center gap-1.5 px-3 py-2 lg:px-6">
        <Link to={backTo} className="btn-icon text-ink" aria-label={backLabel}>
          <ChevronLeft className="h-[22px] w-[22px]" aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[21px] font-semibold tracking-[-0.02em] text-ink">{title}</h1>
          {subtitle && <p className="truncate text-[13px] text-ink-soft">{subtitle}</p>}
        </div>
        {children}
      </div>
    </header>
  )
}
