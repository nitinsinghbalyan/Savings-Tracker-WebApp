import { Link } from 'react-router-dom'
import { useHealthSync } from '../../hooks/useHealthSync'
import { keyDaysLeft, syncStatusOf } from '../../lib/health'
import { relativeTime } from '../../lib/healthStats'
import { STATUS_STYLES } from './syncStatusStyles'

/** "Garmin · synced 8 min ago" pill linking to the Sync screen. */
export default function SyncStatusChip() {
  const { state, syncing } = useHealthSync()
  if (!state) return <div className="h-8" aria-hidden="true" />
  const status = syncStatusOf(state, { syncing })
  const ago = relativeTime(state.last_synced_at)
  const left = keyDaysLeft(state)
  const text = {
    ok: `Garmin · synced ${ago}`,
    partial: `Partly synced · ${ago}`,
    failed: 'Garmin sync failed · details',
    expiring: left != null && left < 0 ? 'Garmin key expired · replace it' : `Garmin key expires in ${left} day${left === 1 ? '' : 's'}`,
    syncing: 'Syncing with Garmin…',
    never: 'Garmin · not synced yet',
    setup: 'Garmin · setup needed',
  }[status]
  const style = STATUS_STYLES[status]
  return (
    <Link
      to="/health/sync"
      className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${style.box}`}
    >
      <span className={`h-[7px] w-[7px] shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
      {text}
    </Link>
  )
}
