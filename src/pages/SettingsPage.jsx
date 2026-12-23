import { Link } from 'react-router-dom'
import { Activity, ChevronRight, Sun } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import PageHeader from '../components/PageHeader'
import SettingsSection from '../components/SettingsSection'
import { useTheme } from '../hooks/useTheme'
import UserAccountInfo from '../components/UserAccountInfo'

// Settings (session 100): account, appearance, Garmin sync and sign out.
// The money preferences, balances, categories, recurring and backup went
// with the money section.
const chipBase =
  'inline-flex min-h-10 items-center justify-center rounded-full px-4 py-2 text-sm font-medium ring-1 ring-inset transition'

export default function SettingsPage() {
  const toast = useToast()
  const { user, signOut } = useAuth()
  const { theme, setTheme } = useTheme()

  const handleSignOut = async () => {
    try {
      await signOut()
      toast.success('Signed out')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to sign out')
    }
  }

  return (
    <>
      <PageHeader title="Settings">
        {/* 1f puts the signed-in address beside the title. */}
        <span className="n hidden text-xs text-ink-faint sm:block">{user?.email}</span>
      </PageHeader>

      <main className="page-container space-y-6">
        <SettingsSection title="Account">
          <UserAccountInfo user={user} />
        </SettingsSection>

        <SettingsSection title="Preferences">
          <div className="divide-y divide-slate-100">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-2">
                <Sun className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="text-sm font-medium text-slate-700">Appearance</span>
              </div>
              <div className="flex gap-1.5" role="group" aria-label="Appearance">
                {[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                  { value: 'auto', label: 'Auto' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTheme(opt.value)}
                    aria-pressed={theme === opt.value}
                    className={`${chipBase} px-3 ${
                      theme === opt.value
                        ? 'bg-brand-600 text-white ring-brand-600'
                        : 'bg-slate-50 text-slate-700 ring-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SettingsSection>

        <SettingsSection title="Health">
          <Link
            to="/health/sync"
            className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
          >
            <Activity className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="flex-1 text-sm font-medium text-slate-900">Garmin sync</span>
            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </Link>
        </SettingsSection>

        <button type="button" onClick={handleSignOut} className="btn-secondary w-full">
          Sign out
        </button>
      </main>
    </>
  )
}
