import { useContext } from 'react'
import { HealthSyncContext } from '../context/health-sync-context'

export function useHealthSync() {
  const context = useContext(HealthSyncContext)
  if (!context) {
    throw new Error('useHealthSync must be used within HealthSyncProvider')
  }
  return context
}
