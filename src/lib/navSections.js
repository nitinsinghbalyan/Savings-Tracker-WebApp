// Navigation (session 100): the app is Health only — Health · + · More.
// The money section was removed; its old paths redirect to /health.

function clean(pathname) {
  return String(pathname ?? '').replace(/\/+$/, '') || '/'
}

export function isHealthPath(pathname) {
  const path = clean(pathname)
  return path === '/health' || path.startsWith('/health/')
}

// Health top tabs. `end` keeps Today from matching every /health/* route.
export const HEALTH_TABS = [
  { to: '/health', label: 'Today', activeLabel: 'Today', end: true },
  { to: '/health/activities', label: 'Activities', activeLabel: 'Activities' },
  { to: '/health/progress', label: 'Progress', activeLabel: 'Progress' },
  { to: '/health/goals', label: 'Goals', activeLabel: 'Goals' },
]

// Settings has no siblings now: its mobile title row is the one tab.
export const SETTINGS_TABS = [{ to: '/settings', label: 'Settings', activeLabel: 'Settings', end: true }]
