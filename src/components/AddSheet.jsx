import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Dumbbell, Minus, Plus, Scale, Watch, X } from 'lucide-react'
import ModalShell from './ModalShell'
import LogWeightSheet from './health/LogWeightSheet'
import ManualWorkoutSheet from './health/ManualWorkoutSheet'

// The bottom bar's centre + (design: "Add sheet"). Money entries open the
// existing transaction form on the Ledger with the type already chosen.
// Health entries (session 99) open their own sheet in place of this one.
const MONEY_ITEMS = [
  { key: 'expense', label: 'Expense', hint: 'Money you spent', icon: Minus, tint: 'bg-rose-50 text-rose-700' },
  { key: 'income', label: 'Income', hint: 'Money you received', icon: Plus, tint: 'bg-emerald-50 text-emerald-700' },
  { key: 'transfer', label: 'Transfer', hint: 'Between your accounts', icon: ArrowLeftRight, tint: 'bg-indigo-50 text-indigo-700' },
]

const HEALTH_ITEMS = [
  { key: 'weight', label: 'Log weight', hint: 'Logged by hand', icon: Scale, tint: 'bg-amber-50 text-amber-700' },
  {
    key: 'workout',
    label: 'Add a workout by hand',
    hint: 'For workouts done without the watch',
    icon: Dumbbell,
    tint: 'bg-sky-50 text-sky-700',
  },
]

function ItemList({ items, onPick }) {
  return (
    <ul className="divide-y divide-ink-hairline rounded-2xl border border-ink-rule bg-paper-card">
      {items.map(({ key, label, hint, icon: Icon, tint }) => (
        <li key={key}>
          <button
            type="button"
            onClick={() => onPick(key)}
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
  )
}

export default function AddSheet({ open, onClose }) {
  const titleId = useId()
  const navigate = useNavigate()
  // The Health sheet opened from here ('weight' | 'workout'), after this one closes.
  const [panel, setPanel] = useState(null)

  const openMoney = (type) => {
    onClose()
    navigate(`/transactions?new=1&type=${type}`)
  }

  const openHealth = (key) => {
    onClose()
    setPanel(key)
  }
  const closePanel = () => setPanel(null)

  return (
    <>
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
              <ItemList items={MONEY_ITEMS} onPick={openMoney} />
            </section>

            <section aria-label="Health">
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-soft">Health</p>
              <ItemList items={HEALTH_ITEMS} onPick={openHealth} />
              <p className="mt-2.5 flex gap-2 px-1 text-[13px] leading-snug text-ink-muted">
                <Watch className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" aria-hidden="true" />
                Workouts, steps and sleep from your watch arrive by themselves; you never need to add them here.
              </p>
            </section>
          </div>
        </div>
      </ModalShell>
      <LogWeightSheet open={panel === 'weight'} onClose={closePanel} />
      <ManualWorkoutSheet open={panel === 'workout'} onClose={closePanel} onSaved={(id) => id && navigate(`/health/activity/${id}`)} />
    </>
  )
}
