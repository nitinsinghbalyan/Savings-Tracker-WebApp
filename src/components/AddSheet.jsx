import { useId } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Minus, Plus, Watch, X } from 'lucide-react'
import ModalShell from './ModalShell'

// The bottom bar's centre + (design: "Add sheet"). Money entries open the
// existing transaction form on the Ledger with the type already chosen.
// Health entries (log weight, add a workout by hand) arrive in phase 2;
// until then the sheet says what the watch already brings in.
const MONEY_ITEMS = [
  { type: 'expense', label: 'Expense', hint: 'Money you spent', icon: Minus, tint: 'bg-rose-50 text-rose-700' },
  { type: 'income', label: 'Income', hint: 'Money you received', icon: Plus, tint: 'bg-emerald-50 text-emerald-700' },
  { type: 'transfer', label: 'Transfer', hint: 'Between your accounts', icon: ArrowLeftRight, tint: 'bg-indigo-50 text-indigo-700' },
]

export default function AddSheet({ open, onClose }) {
  const titleId = useId()
  const navigate = useNavigate()

  const openMoney = (type) => {
    onClose()
    navigate(`/transactions?new=1&type=${type}`)
  }

  return (
    <ModalShell open={open} onClose={onClose} hideBottomNav>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-modal-panel
        className="modal-panel w-full max-w-lg rounded-t-3xl bg-paper-card lg:rounded-2xl"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between px-5 pb-1 pt-4">
          <h2 id={titleId} className="font-display text-xl font-semibold text-ink">
            Add
          </h2>
          <button type="button" onClick={onClose} className="btn-icon -mr-2" aria-label="Close">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 pb-3 pt-2">
          <section aria-label="Money">
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-soft">Money</p>
            <ul className="divide-y divide-ink-hairline rounded-2xl border border-ink-rule bg-paper-card">
              {MONEY_ITEMS.map(({ type, label, hint, icon: Icon, tint }) => (
                <li key={type}>
                  <button
                    type="button"
                    onClick={() => openMoney(type)}
                    className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-ink-hairline/40"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tint}`}>
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[15px] font-medium text-ink">{label}</span>
                      {hint && <span className="block text-xs text-ink-soft">{hint}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-label="Health" className="flex gap-3 rounded-2xl bg-paper-sunk px-3.5 py-3">
            <Watch className="mt-0.5 h-[18px] w-[18px] shrink-0 text-ink-soft" aria-hidden="true" />
            <p className="text-[13px] leading-snug text-ink-muted">
              Workouts, steps and sleep from your watch arrive by themselves; you never need to add
              them here. Logging weight and adding a workout by hand come next.
            </p>
          </section>
        </div>
      </div>
    </ModalShell>
  )
}
