import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Activity, MoreHorizontal, Plus } from 'lucide-react'
import { useShellChrome } from '../hooks/useShellChrome'
import { getLastMoneyPath, isHealthPath, isMoneyPath, rememberMoneyPath } from '../lib/navSections'
import RupeeIcon from './icons/RupeeIcon'
import AddSheet from './AddSheet'

// Mobile bottom bar (session 98, "Personal tracker" design): Money · + ·
// Health · More. Money returns to the last money tab used; the money tabs
// themselves live in the top SegmentedTabs. + opens the Add sheet.
//
// The 4.5rem content height is a contract — `.app-main` reserves exactly that
// much bottom padding and `InstallPrompt` offsets by it. Changing the height
// here silently mispositions both.
export default function BottomNav() {
  const { bottomNavHidden } = useShellChrome()
  const { pathname } = useLocation()
  const [addOpen, setAddOpen] = useState(false)

  // Plain module state, updated during render: no re-render is needed, the
  // value is only read when the Money link renders or is followed.
  rememberMoneyPath(pathname)

  const settingsActive = pathname === '/settings' || pathname.startsWith('/settings/')
  const items = [
    { key: 'money', to: getLastMoneyPath(), label: 'Money', icon: RupeeIcon, active: isMoneyPath(pathname) },
    { key: 'health', to: '/health', label: 'Health', icon: Activity, active: isHealthPath(pathname) },
    { key: 'more', to: '/settings', label: 'More', icon: MoreHorizontal, active: settingsActive },
  ]

  const item = ({ key, to, label, icon: Icon, active }) => (
    <Link
      key={key}
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`flex h-full min-h-11 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition ${
        active ? 'text-accent' : 'text-ink-faint hover:text-ink-muted'
      }`}
    >
      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Link>
  )

  return (
    <>
      <nav
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-ink-rule bg-paper-card transition-transform duration-200 ease-out lg:hidden ${
          bottomNavHidden ? 'pointer-events-none translate-y-full' : 'translate-y-0'
        }`}
        style={{ paddingBottom: 'max(0px, env(safe-area-inset-bottom))' }}
        aria-label="Quick navigation"
        aria-hidden={bottomNavHidden}
      >
        <div className="mx-auto grid h-[4.5rem] max-w-app grid-cols-4">
          {item(items[0])}

          <div className="flex h-full items-center justify-center">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              aria-label="Add"
              aria-haspopup="dialog"
              className="-mt-4 flex h-12 w-12 min-h-11 min-w-11 touch-manipulation items-center justify-center rounded-full bg-accent text-white shadow-fab transition hover:bg-accent-hover active:scale-95"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {item(items[1])}
          {item(items[2])}
        </div>
      </nav>
      <AddSheet open={addOpen} onClose={() => setAddOpen(false)} />
    </>
  )
}
