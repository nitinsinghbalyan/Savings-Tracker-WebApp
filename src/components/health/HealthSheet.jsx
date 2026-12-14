import { useId } from 'react'
import { X } from 'lucide-react'
import ModalShell from '../ModalShell'

/**
 * Bottom sheet for the Health forms (Log weight, Add a workout, New goal):
 * title + close, a scrolling body and a pinned footer for the buttons. The
 * body is a <form> so Enter submits.
 */
export default function HealthSheet({ open, onClose, title, busy = false, onSubmit, footer, children }) {
  const titleId = useId()
  return (
    <ModalShell open={open} onClose={onClose} closeDisabled={busy} hideBottomNav>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-modal-panel
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit?.()
        }}
        className="modal-panel max-h-[92dvh] max-w-lg rounded-t-3xl bg-paper-card lg:rounded-2xl"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-center justify-between border-b border-ink-hairline px-5 pb-2 pt-3">
          <h2 id={titleId} className="font-display text-xl font-semibold text-ink">
            {title}
          </h2>
          <button type="button" onClick={onClose} disabled={busy} className="btn-icon -mr-2" aria-label="Close">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="modal-scroll space-y-5 px-5 py-4" data-modal-scroll>
          {children}
        </div>
        {footer && <div className="flex flex-col gap-2 border-t border-ink-hairline px-5 pt-3">{footer}</div>}
      </form>
    </ModalShell>
  )
}

const chipBase =
  'inline-flex min-h-11 items-center justify-center rounded-full px-4 text-[15px] ring-1 ring-inset transition active:scale-95 disabled:opacity-50'
const chipOn = 'bg-accent font-semibold text-white ring-accent'
const chipOff = 'bg-paper-sunk text-ink ring-ink-rule hover:bg-ink-hairline/40'

/** A labelled row of single-choice chips (role="radiogroup"). */
export function ChoiceChips({ label, options, value, onChange, grid = false }) {
  const labelId = useId()
  return (
    <div>
      <p id={labelId} className="mb-2 text-[15px] font-medium text-ink">
        {label}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className={grid ? 'grid gap-2' : 'flex flex-wrap gap-2'}
        style={grid ? { gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` } : undefined}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`${chipBase} ${grid ? 'px-1' : ''} ${value === o.value ? chipOn : chipOff}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Number input with a unit on the right, as the design's Target field. */
export function UnitInput({ id, label, unit, value, onChange, step = 'any', inputMode = 'decimal', error, hint, ...rest }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[15px] font-medium text-ink">
        {label}
      </label>
      <div
        className={`flex overflow-hidden rounded-xl border bg-paper-card focus-within:ring-2 focus-within:ring-accent/25 ${
          error ? 'border-rose-400' : 'border-ink-rule focus-within:border-accent'
        }`}
      >
        <input
          id={id}
          type="number"
          inputMode={inputMode}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error || hint ? `${id}-note` : undefined}
          className="n min-h-12 min-w-0 flex-1 border-0 bg-transparent px-4 text-[17px] text-ink focus:outline-none"
          {...rest}
        />
        {unit && (
          <span className="flex items-center border-l border-ink-rule bg-paper-sunk px-4 text-sm font-semibold text-accent">
            {unit}
          </span>
        )}
      </div>
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1.5 text-[13px] ${error ? 'text-rose-700' : 'text-ink-soft'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}
