import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { HealthSyncProvider } from '../../context/HealthSyncContext'
import TodayPage from './TodayPage'

const DayPage = lazy(() => import('./DayPage'))
const ActivitiesPage = lazy(() => import('./ActivitiesPage'))
const ActivityPage = lazy(() => import('./ActivityPage'))
const ProgressPage = lazy(() => import('./ProgressPage'))
const GoalsPage = lazy(() => import('./GoalsPage'))
const SyncPage = lazy(() => import('./SyncPage'))

function HealthFallback() {
  return (
    <div className="page-container space-y-4 py-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-paper-line" />
      <div className="card h-48 animate-pulse" />
    </div>
  )
}

const lazyRoute = (Page) => (
  <Suspense fallback={<HealthFallback />}>
    <Page />
  </Suspense>
)

// Health section (sessions 98–99): Today · Activities · Progress · Goals,
// plus Daily stats, Activity detail and Garmin sync. One sync provider.
export default function HealthRoutes({ isTabActive = true }) {
  return (
    <HealthSyncProvider active={isTabActive}>
      <Routes>
        <Route path="/health" element={<TodayPage />} />
        <Route path="/health/day/:date" element={lazyRoute(DayPage)} />
        <Route path="/health/activities" element={lazyRoute(ActivitiesPage)} />
        <Route path="/health/activity/:id" element={lazyRoute(ActivityPage)} />
        <Route path="/health/progress" element={lazyRoute(ProgressPage)} />
        <Route path="/health/goals" element={lazyRoute(GoalsPage)} />
        <Route path="/health/sync" element={lazyRoute(SyncPage)} />
        <Route path="/health/*" element={<Navigate to="/health" replace />} />
      </Routes>
    </HealthSyncProvider>
  )
}
