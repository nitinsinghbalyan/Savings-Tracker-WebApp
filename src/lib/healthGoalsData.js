// Loads fitness goals with just enough data to work out their progress.
// Shared by the Goals tab and the Today card (session 99).
import { getHealthDays, getHealthGoals, getWeights, getWorkouts } from './health'
import { goalProgress, goalsDataFrom } from './healthGoals'
import { isoDay } from './healthStats'

/**
 * `{ goals: null }` when the migration has not been run yet; otherwise
 * `{ goals, items: [{ goal, progress }], weights }`.
 */
export async function loadGoalItems(now = new Date()) {
  const goals = await getHealthGoals()
  if (goals === null) return { goals: null, items: [], weights: [] }
  if (goals.length === 0) return { goals, items: [], weights: [] }

  const from = goalsDataFrom(goals, now)
  const today = isoDay(now)
  const needs = (kind) => goals.some((g) => kind.includes(g.metric))
  const [workouts, days, weights] = await Promise.all([
    needs(['distance', 'time', 'count']) ? getWorkouts({ from: new Date(`${from}T00:00:00`).toISOString() }) : [],
    needs(['steps', 'sleep']) ? getHealthDays({ from, to: today }) : [],
    // A weight goal compares against the latest reading, which can predate the window.
    needs(['weight']) ? getWeights({}) : [],
  ])
  const data = { workouts, days, weights: weights ?? [], now }
  const items = goals.map((goal) => ({ goal, progress: goalProgress(goal, data) }))
  return { goals, items, weights: weights ?? [] }
}
