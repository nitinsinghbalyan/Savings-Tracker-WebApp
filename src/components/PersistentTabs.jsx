import { lazy, Suspense, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import HealthRoutes from '../pages/health/HealthRoutes'

// Health is the default tab and stays eager (a lazy default tab flashed the
// fallback on first paint). Session 100 removed the money tabs; their old
// paths (/summary, /goals, /worth, /transactions) fall through to /health.
const SettingsRoutes = lazy(() => import('../pages/SettingsRoutes'))

const TABS = [
  { path: '/health', Component: HealthRoutes },
  { path: '/settings', Component: SettingsRoutes },
]

// Tabs that own nested routes (/settings/…, /health/day/…).
const NESTED_TABS = ['/settings', '/health']

const TAB_PATHS = TABS.map((tab) => tab.path)

function normalizeTabPath(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const nested = NESTED_TABS.find((tab) => path === tab || path.startsWith(`${tab}/`))
  if (nested) return nested
  return TAB_PATHS.includes(path) ? path : '/health'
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

  // Mount the active tab during render so a first visit isn't a blank frame
  // waiting on useEffect.
  if (!mountedTabs.has(activePath)) {
    setMountedTabs(new Set(mountedTabs).add(activePath))
  }

  useEffect(() => {
    const normalized = pathname.replace(/\/+$/, '') || '/'
    if (!TAB_PATHS.includes(normalized) && !NESTED_TABS.some((tab) => normalized.startsWith(`${tab}/`))) {
      navigate('/health', { replace: true })
    }
  }, [pathname, navigate])

  useEffect(() => {
    // Warm likely next tab chunks during idle time (improves tab-switch INP/TTI)
    const prefetchers = {
      '/settings': () => import('../pages/SettingsRoutes'),
    }
    const order = ['/settings'].filter((path) => path !== activePath)

    let cancelled = false
    let idleId
    const run = () => {
      if (cancelled) return
      const path = order.shift()
      if (!path) return
      prefetchers[path]?.().catch(() => {})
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
            {path === '/health' ? (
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
