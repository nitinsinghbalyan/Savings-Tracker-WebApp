import { Link } from 'react-router-dom'
import { Footprints, Hash, Moon, Route, Scale, Timer } from 'lucide-react'
import { goalTitle } from '../../lib/healthGoals'

const ICONS = { distance: Route, time: Timer, count: Hash, steps: Footprints, sleep: Moon, weight: Scale }
const TINTS = {
  distance: 'bg-indigo-50 text-indigo-700',
  time: 'bg-sky-50 text-sky-700',
  count: 'bg-violet-50 text-violet-700',
  steps: 'bg-emerald-50 text-emerald-700',
  sleep: 'bg-indigo-50 text-indigo-700',
  weight: 'bg-amber-50 text-amber-700',
}

const STATUS = {
  on_track: { edge: 'border-t-emerald-500', bar: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  behind: { edge: 'border-t-rose-500', bar: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300' },
  done: { edge: 'border-t-emerald-500', bar: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  missed: { edge: 'border-t-ink-rule', bar: 'bg-ink-soft', text: 'text-ink-soft' },
  not_started: { edge: 'border-t-ink-rule', bar: 'bg-accent', text: 'text-ink-soft' },
}

export function GoalIcon({ metric, small = false }) {
  const Icon = ICONS[metric] ?? Route
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${TINTS[metric] ?? TINTS.distance} ${small ? 'h-8 w-8' : 'h-10 w-10'}`}
      aria-hidden="true"
    >
      <Icon className={small ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={1.9} />
    </span>
  )
}

function ProgressBar({ pct, tone, label }) {
  return (
    <div
      className="h-2 rounded-md bg-ink-hairline"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct * 100)}
      aria-label={label}
    >
      <div className={`h-2 rounded-md ${tone}`} style={{ width: `${Math.max(pct > 0 ? 2 : 0, pct * 100)}%` }} />
    </div>
  )
}

/**
 * One fitness goal. Full card on the Goals tab (tap to edit); `compact` for
 * the Today card. Every number comes from goalProgress — nothing invented.
 */
export default function GoalCard({ item, onEdit, onLogWeight, compact = false }) {
  const { goal, progress } = item
  const title = goalTitle(goal)
  const tone = STATUS[progress.status] ?? STATUS.not_started
  const pctText = `${Math.round(progress.pct * 100)}%`
  const sum = ['distance', 'time', 'count'].includes(goal.metric)

  if (compact) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 truncate text-[15px] font-medium text-ink">{title}</p>
          <span className="n shrink-0 text-[13px] text-ink-soft">{pctText}</span>
        </div>
        <ProgressBar pct={progress.pct} tone={tone.bar} label={`${title}: ${pctText}`} />
        <p className={`truncate text-[13px] ${tone.text}`}>{progress.line}</p>
      </div>
    )
  }

  return (
    <article className={`card border-t-4 ${tone.edge} space-y-3 p-0`}>
      <button
        type="button"
        onClick={() => onEdit?.(goal)}
        className="block w-full space-y-3 rounded-t-2xl px-4 pt-4 text-left"
        aria-label={`${title}. ${progress.line}. Edit goal`}
      >
        <div className="flex items-start gap-3">
          <GoalIcon metric={goal.metric} />
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold leading-snug text-ink">{title}</p>
            <p className="text-[13px] text-ink-soft">{progress.timeLabel}</p>
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 text-[15px] text-ink">
            <span className="n text-xl font-semibold">{progress.valueText}</span>
            <span className="text-ink-soft"> of {progress.targetText}</span>
          </p>
          <span className="n shrink-0 text-sm font-semibold text-ink">{pctText}</span>
        </div>
        <ProgressBar pct={progress.pct} tone={tone.bar} label={`${title}: ${pctText}`} />
        <p className={`text-sm font-medium ${tone.text}`}>{progress.line}</p>
      </button>
      <div className="flex min-h-11 items-center justify-between gap-3 border-t border-ink-hairline px-4 pb-1 text-[13px]">
        {goal.metric === 'weight' ? (
          <>
            <span className="text-ink-soft">Logged by hand.</span>
            <button type="button" onClick={onLogWeight} className="inline-flex min-h-11 items-center font-semibold text-accent">
              + Log weight
            </button>
          </>
        ) : (
          <>
            <span className="text-ink-soft">Updates by itself from Garmin.</span>
            {sum && (
              <Link
                to={`/health/progress?sport=${goal.sport ?? 'any'}`}
                className="inline-flex min-h-11 items-center font-semibold text-accent"
              >
                View progress
              </Link>
            )}
          </>
        )}
      </div>
    </article>
  )
}
