import { lazy, Suspense } from 'react'
import PersistentTabs from './PersistentTabs'
import BottomNav from './BottomNav'
import SidebarNav from './SidebarNav'
import { ShellChromeProvider } from '../context/ShellChromeContext'

const InstallPrompt = lazy(() => import('./InstallPrompt'))
const GarminAutoSync = lazy(() => import('./health/GarminAutoSync'))

export default function AppShell() {
  return (
    <ShellChromeProvider>
      <div className="app-shell">
        <SidebarNav />
        <div className="app-main">
          <PersistentTabs />
          <Suspense fallback={null}>
            <InstallPrompt />
            <GarminAutoSync />
          </Suspense>
          <BottomNav />
        </div>
      </div>
    </ShellChromeProvider>
  )
}
