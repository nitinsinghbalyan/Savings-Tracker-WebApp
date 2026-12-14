import { useMemo, useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { HEALTH_TABS } from '../../lib/navSections'
import SectionLabel from '../../components/health/SectionLabel'
import GoalCard, { GoalIcon } from '../../components/health/GoalCard'
import HealthGoalForm from '../../components/health/HealthGoalForm'
import LogWeightSheet from '../../components/health/LogWeightSheet'
import { useHealthSync } from '../../hooks/useHealthSync'
import { useHealthQuery } from '../../hooks/useHealthQuery'
import { GOALS_MIGRATION } from '../../lib/health'
import { loadGoalItems } from '../../lib/healthGoalsData'
import { HEALTH_GOAL_SORTS, goalTitle, groupGoals, sortHealthGoals } from '../../lib/healthGoals'

const SORT_KEY = 'health-goals-sort'

function readSort() {
  try {
    const v = localStorage.getItem(SORT_KEY)
    return HEALTH_GOAL_SORTS.some((s) => s.value === v) ? v : 'deadline'
  } catch {
    return 'deadline'
  }
}

const load = () => loadGoalItems()

export default function GoalsPage() {
  const { version } = useHealthSync()
  const { data, loading, error } = useHealthQuery(load, version)
  const [sortBy, setSortBy] = useState(readSort)
  // { goal } edits, { goal: null } creates, null = closed.
  const [form, setForm] = useState(null)
  const [weightOpen, setWeightOpen] = useState(false)

  const changeSort = (value) => {
    setSortBy(value)
    try {
      localStorage.setItem(SORT_KEY, value)
    } catch {
      // Private mode: the choice just isn't remembered.
    }
  }

  return (
    <>
      <PageHeader title="Health" subtitle="Goals" tabs={HEALTH_TABS} />
      <main className="mx-auto max-w-content space-y-3.5 px-[18px] pb-8 pt-1 lg:px-8">
        {error && <p className="alert-error">{error}</p>}
        {loading ? (
          <div className="space-y-3.5" aria-busy="true" aria-label="Loading">
            <div className="card h-24 animate-pulse" />
            <div className="card h-44 animate-pulse" />
            <div className="card h-44 animate-pulse" />
          </div>
        ) : (
          data && (
            <GoalsBody
              data={data}
              sortBy={sortBy}
              onSort={changeSort}
              onNew={() => setForm({ goal: null })}
              onEdit={(goal) => setForm({ goal })}
              onLogWeight={() => setWeightOpen(true)}
            />
          )
        )}
      </main>
      <HealthGoalForm open={form !== null} goal={form?.goal ?? null} onClose={() => setForm(null)} />
      <LogWeightSheet open={weightOpen} onClose={() => setWeightOpen(false)} />
    </>
  )
}

function SetupCard() {
  return (
    <div className="card space-y-2">
      <p className="font-medium text-ink">Fitness goals need one database update</p>
      <p className="text-sm text-ink-soft">
        Run <code className="n rounded bg-paper-sunk px-1 text-[13px]">{GOALS_MIGRATION}</code> in the Supabase SQL
        editor, then reopen this tab. Garmin sync keeps working meanwhile.
      </p>
    </div>
  )
}

function GoalsBody({ data, sortBy, onSort, onNew, onEdit, onLogWeight }) {
  const [showFinished, setShowFinished] = useState(false)
  const groups = useMemo(() => groupGoals(sortHealthGoals(data.items, sortBy)), [data.items, sortBy])

  if (data.goals === null) return <SetupCard />

  if (data.items.length === 0) {
    return (
      <div className="card space-y-3 text-center">
        <p className="font-medium text-ink">No fitness goals yet</p>
        <p className="text-sm text-ink-soft">
          Set a distance, time, steps, sleep or weight goal. Progress fills in by itself from Garmin and the weights
          you log.
        </p>
        <button type="button" onClick={onNew} className="btn-primary mx-auto min-h-12 px-5">
          <Plus className="h-4 w-4" aria-hidden="true" /> New goal
        </button>
      </div>
    )
  }

  const { active, notStarted, finished } = groups
  const onTrack = active.filter((i) => i.progress.status === 'on_track').length
  const behind = active.length - onTrack
  const done = finished.filter((i) => i.progress.status === 'done').length
  const summaryBits = [
    behind > 0 && `${behind} behind`,
    notStarted.length > 0 && `${notStarted.length} not started`,
    done > 0 && `${done} completed`,
  ].filter(Boolean)

  return (
    <>
      <div className="flex items-center justify-between gap-3 pt-1">
        <h2 className="font-display text-lg font-semibold text-ink">Your fitness goals</h2>
        <label className="relative inline-flex min-h-11 items-center">
          <span className="sr-only">Sort goals by</span>
          <select
            value={sortBy}
            onChange={(e) => onSort(e.target.value)}
            className="min-h-10 appearance-none rounded-full border border-ink-rule bg-paper-card py-1.5 pl-3.5 pr-8 text-sm text-ink"
          >
            {HEALTH_GOAL_SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                Sort: {s.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-4 w-4 text-ink-soft" aria-hidden="true" />
        </label>
      </div>

      {active.length > 0 && (
        <section className="card space-y-2.5" aria-label="Summary">
          <p className="text-base font-semibold text-ink">
            <span className="n">{onTrack}</span> of <span className="n">{active.length}</span> on track
          </p>
          <div className="flex gap-1" aria-hidden="true">
            {active.map((i) => (
              <span
                key={i.goal.id}
                className={`h-2 flex-1 rounded-sm ${i.progress.status === 'on_track' ? 'bg-emerald-500' : 'bg-rose-500'}`}
              />
            ))}
          </div>
          {summaryBits.length > 0 && <p className="text-[13px] text-ink-soft">{summaryBits.join(' · ')}</p>}
        </section>
      )}

      {active.length > 0 && (
        <section className="space-y-3" aria-label="In progress">
          <div className="px-1 pt-1">
            <SectionLabel>In progress</SectionLabel>
          </div>
          {active.map((item) => (
            <GoalCard key={item.goal.id} item={item} onEdit={onEdit} onLogWeight={onLogWeight} />
          ))}
        </section>
      )}

      {notStarted.length > 0 && (
        <section className="space-y-2" aria-label="Not started">
          <div className="flex items-baseline gap-2 px-1 pt-1">
            <SectionLabel>Not started</SectionLabel>
            <span className="n text-[11px] text-ink-soft">{notStarted.length}</span>
          </div>
          <ul className="card divide-y divide-ink-hairline p-0">
            {notStarted.map((item) => (
              <GoalRow key={item.goal.id} item={item} onEdit={onEdit} />
            ))}
          </ul>
        </section>
      )}

      <button type="button" onClick={onNew} className="btn-secondary min-h-12 w-full">
        <Plus className="h-4 w-4" aria-hidden="true" /> New goal
      </button>

      {finished.length > 0 && (
        <section className="space-y-2" aria-label="Finished">
          <button
            type="button"
            onClick={() => setShowFinished((v) => !v)}
            aria-expanded={showFinished}
            className="flex min-h-11 w-full items-center gap-2 px-1"
          >
            <SectionLabel>Finished</SectionLabel>
            <span className="n text-[11px] text-ink-soft">{finished.length}</span>
            <ChevronDown
              className={`ml-auto h-4 w-4 text-ink-soft transition ${showFinished ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          {showFinished && (
            <ul className="card divide-y divide-ink-hairline p-0">
              {finished.map((item) => (
                <GoalRow key={item.goal.id} item={item} onEdit={onEdit} />
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  )
}

function GoalRow({ item, onEdit }) {
  const { goal, progress } = item
  const title = goalTitle(goal)
  const right =
    progress.status === 'done'
      ? 'Done'
      : progress.status === 'missed'
        ? 'Missed'
        : progress.timeLabel
  return (
    <li>
      <button
        type="button"
        onClick={() => onEdit(goal)}
        className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left"
        aria-label={`${title}. ${progress.line}. Edit goal`}
      >
        <GoalIcon metric={goal.metric} small />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium text-ink">{title}</p>
          <p className="truncate text-[13px] text-ink-soft">{progress.line}</p>
        </div>
        <span
          className={`shrink-0 text-[13px] ${progress.status === 'done' ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-ink-soft'}`}
        >
          {right}
        </span>
      </button>
    </li>
  )
}
