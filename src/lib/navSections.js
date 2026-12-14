// The app has two sections (session 98): Money (the original tabs) and
// Health. The bottom bar's Money button returns to the last money tab used.

export const MONEY_PATHS = ['/summary', '/goals', '/worth', '/transactions']

function clean(pathname) {
  return String(pathname ?? '').replace(/\/+$/, '') || '/'
}

export function isMoneyPath(pathname) {
  return MONEY_PATHS.includes(clean(pathname))
}

export function isHealthPath(pathname) {
  const path = clean(pathname)
  return path === '/health' || path.startsWith('/health/')
}

let lastMoneyPath = '/summary'

/** Remember the money tab in view (call on every navigation). */
export function rememberMoneyPath(pathname) {
  const path = clean(pathname)
  if (isMoneyPath(path)) lastMoneyPath = path
}

export function getLastMoneyPath() {
  return lastMoneyPath
}

// Top title-row tabs (SegmentedTabs). The active tab is the page title.
export const MONEY_TABS = [
  { to: '/summary', label: 'Month', activeLabel: 'Month' },
  { to: '/goals', label: 'Goals', activeLabel: 'Goals' },
  { to: '/worth', label: 'Worth', activeLabel: 'Worth' },
  { to: '/transactions', label: 'Ledger', activeLabel: 'Ledger' },
  { to: '/settings', label: 'More', activeLabel: 'Settings' },
]

// Health section (session 98). `end` keeps Today from matching every
// /health/* route.
export const HEALTH_TABS = [
  { to: '/health', label: 'Today', activeLabel: 'Today', end: true },
  { to: '/health/activities', label: 'Activities', activeLabel: 'Activities' },
  { to: '/health/progress', label: 'Progress', activeLabel: 'Progress' },
  { to: '/health/goals', label: 'Goals', activeLabel: 'Goals' },
]
