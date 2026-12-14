import { useEffect } from 'react'
import {
  getGarminSyncState,
  isGarminSyncing,
  readAutoSyncPrefs,
  shouldAutoSync,
  syncGarmin,
} from '../../lib/health'

const CHECK_EVERY_MS = 5 * 60 * 1000
const FIRST_CHECK_DELAY_MS = 3000
const OPEN_MIN_GAP_MS = 10 * 60 * 1000

// Mounted once in AppShell (lazy): syncs Garmin when the app opens (if
// "Sync when I open the app" is on) and on the chosen interval while the app
// is visible. Only after a first successful sync — a fresh setup syncs from
// the Health screens instead. Renders nothing.
export default function GarminAutoSync() {
  useEffect(() => {
    let cancelled = false

    const check = async ({ opening }) => {
      if (cancelled || document.visibilityState !== 'visible' || isGarminSyncing()) return
      let state
      try {
        state = await getGarminSyncState()
      } catch {
        return
      }
      if (cancelled || !state?.last_synced_at || state.missingTables) return
      const prefs = readAutoSyncPrefs()
      const age = Date.now() - new Date(state.last_synced_at).getTime()
      const due = opening && prefs.onOpen ? age > OPEN_MIN_GAP_MS && shouldAutoSync(state, { intervalMin: 10 }) : shouldAutoSync(state, { intervalMin: prefs.intervalMin })
      if (due) syncGarmin().catch(() => {})
    }

    const first = window.setTimeout(() => check({ opening: true }), FIRST_CHECK_DELAY_MS)
    const timer = window.setInterval(() => check({ opening: false }), CHECK_EVERY_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') check({ opening: true })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      window.clearTimeout(first)
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return null
}
