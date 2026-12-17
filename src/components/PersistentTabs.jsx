import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import SummaryPage from '../pages/SummaryPage'

// Default tab stays eager — lazy Summary caused a blank/fallback flash on first paint.
const HomePage = lazy(() => import('../pages/HomePage'))
const TransactionsPage = lazy(() => import('../pages/TransactionsPage'))
const SettingsRoutes = lazy(() => import('../pages/SettingsRoutes'))
const NetWorthPage = lazy(() => import('../pages/NetWorthPage'))
const HealthRoutes = lazy(() => import('../pages/health/HealthRoutes'))

const TABS = [
  { path: '/summary', Component: SummaryPage },
  { path: '/goals', Component: HomePage },
  { path: '/worth', Component: NetWorthPage },
  { path: '/transactions', Component: TransactionsPage },
  { path: '/health', Component: HealthRoutes },
  { path: '/settings', Component: SettingsRoutes },
]

// Tabs that own nested routes (/settings/categories, /health/day/…).
const NESTED_TABS = ['/settings', '/health']

const TAB_PATHS = TABS.map((tab) => tab.path)

function normalizeTabPath(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const nested = NESTED_TABS.find((tab) => path === tab || path.startsWith(`${tab}/`))
  if (nested) return nested
  return TAB_PATHS.includes(path) ? path : '/summary'
}

function TabFallback() {
  return (
    <div className="page-container space-y-4 py-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200" />
      <div className="card h-64 animate-pulse" />
    </div>
  )
}

export default function PersistentTabs() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const activePath = normalizeTabPath(pathname)
  const [mountedTabs, setMountedTabs] = useState(() => new Set([activePath]))

  // Mount the active tab during render so the first Activity visit isn't a blank frame
  // waiting on useEffect (which delayed the initial "All" transactions fetch).
  if (!mountedTabs.has(activePath)) {
    setMountedTabs(new Set(mountedTabs).add(activePath))
  }

  useEffect(() => {
    const normalized = pathname.replace(/\/+$/, '') || '/'
    if (!TAB_PATHS.includes(normalized) && !NESTED_TABS.some((tab) => normalized.startsWith(`${tab}/`))) {
      navigate('/summary', { replace: true })
    }
  }, [pathname, navigate])

  useEffect(() => {
    // Warm likely next tab chunks during idle time (improves tab-switch INP/TTI)
    const prefetchers = {
      '/goals': () => import('../pages/HomePage'),
      '/worth': () => import('../pages/NetWorthPage'),
      '/transactions': () => import('../pages/TransactionsPage'),
      '/settings': () => import('../pages/SettingsRoutes'),
      '/health': () => import('../pages/health/HealthRoutes'),
    }
    const order = ['/goals', '/transactions', '/worth', '/health', '/settings'].filter(
      (path) => path !== activePath,
    )

    let cancelled = false
    let idleId
    const run = () => {
      if (cancelled) return
      const path = order.shift()
      if (!path) return
      prefetchers[path]?.().catch(() => {})
      // eslint-disable-next-line no-use-before-define -- runs later, from the idle callback, after schedule exists
      if (order.length) schedule()
    }
    const schedule = () => {
      if (typeof requestIdleCallback === 'function') {
        idleId = requestIdleCallback(run, { timeout: 2500 })
      } else {
        idleId = window.setTimeout(run, 400)
      }
    }
    schedule()
    return () => {
      cancelled = true
      if (typeof cancelIdleCallback === 'function' && typeof idleId === 'number') {
        cancelIdleCallback(idleId)
      } else {
        clearTimeout(idleId)
      }
    }
  }, [activePath])

  return (
    <div className="relative">
      {TABS.map(({ path, Component }) => {
        if (!mountedTabs.has(path)) return null
        const active = activePath === path
        return (
          <div
            key={path}
            className={
              active
                ? 'relative z-0 w-full'
                : 'pointer-events-none invisible absolute inset-0 -z-10 w-full overflow-y-auto opacity-0'
            }
            inert={!active || undefined}
            aria-hidden={!active}
          >
            {path === '/summary' ? (
              <Component isTabActive={active} />
            ) : (
              <Suspense fallback={active ? <TabFallback /> : null}>
                <Component isTabActive={active} />
              </Suspense>
            )}
          </div>
        )
      })}
    </div>
  )
}
