import { useCallback, useEffect, useMemo, useState } from 'react'
import { HealthSyncContext } from './health-sync-context'
import {
  getGarminSyncState,
  isGarminSyncing,
  readAutoSyncPrefs,
  shouldAutoSync,
  subscribeGarminSync,
  subscribeHealthData,
  syncGarmin,
} from '../lib/health'

// Shared by every Health screen: the Garmin sync row, whether a sync is
// running (from anywhere in the app), and `version`, which goes up after each
// sync, and after a goal, weight or hand-added workout is saved, so screens
// refetch their data.
export function HealthSyncProvider({ active = true, children }) {
  const [state, setState] = useState(null) // null while loading
  const [loadError, setLoadError] = useState(null)
  const [syncing, setSyncing] = useState(isGarminSyncing)
  const [syncError, setSyncError] = useState(null)
  const [lastResult, setLastResult] = useState(null)
  const [version, setVersion] = useState(0)

  const reload = useCallback(
    () =>
      getGarminSyncState().then(
        (next) => {
          setState(next)
          setLoadError(null)
          return next
        },
        (error) => {
          setLoadError(error?.message ?? 'Failed to load Garmin status')
          return null
        },
      ),
    [],
  )

  useEffect(() => {
    reload()
  }, [reload])

  useEffect(
    () =>
      subscribeGarminSync((event) => {
        if (event.type === 'start') {
          setSyncing(true)
          setSyncError(null)
          return
        }
        setSyncing(false)
        setSyncError(event.error ?? null)
        if (event.result) setLastResult(event.result)
        reload().then(() => setVersion((v) => v + 1))
      }),
    [reload],
  )

  useEffect(() => subscribeHealthData(() => setVersion((v) => v + 1)), [])

  // Opening Health syncs when the last sync is older than the chosen interval.
  useEffect(() => {
    if (!active || !state) return
    const { intervalMin } = readAutoSyncPrefs()
    if (shouldAutoSync(state, { intervalMin })) syncGarmin().catch(() => {})
  }, [active, state])

  const syncNow = useCallback(() => syncGarmin().catch(() => null), [])

  const value = useMemo(
    () => ({ state, loadError, syncing, syncError, lastResult, version, reload, syncNow }),
    [state, loadError, syncing, syncError, lastResult, version, reload, syncNow],
  )

  return <HealthSyncContext.Provider value={value}>{children}</HealthSyncContext.Provider>
}
