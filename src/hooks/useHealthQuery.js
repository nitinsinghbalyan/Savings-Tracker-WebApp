import { useEffect, useState } from 'react'

/**
 * Run `load` (a memoised async function) and re-run it when it changes or
 * `version` goes up (after each Garmin sync). State is only set in the
 * promise callbacks, never synchronously in the effect.
 */
export function useHealthQuery(load, version = 0) {
  const [result, setResult] = useState({ load: null, version: -1, data: null, error: null })

  useEffect(() => {
    let cancelled = false
    load().then(
      (data) => {
        if (!cancelled) setResult({ load, version, data, error: null })
      },
      (error) => {
        if (!cancelled) setResult({ load, version, data: null, error: error?.message ?? 'Something went wrong' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [load, version])

  const fresh = result.load === load
  return {
    // A post-sync refetch (same `load`, newer `version`) keeps the old data on
    // screen; a new `load` (another day, month…) starts blank.
    data: fresh ? result.data : null,
    error: fresh ? result.error : null,
    loading: !fresh,
    refreshing: fresh && result.version !== version,
  }
}
