import { Bike, Dumbbell, Flower2, Footprints, PersonStanding, Activity } from 'lucide-react'
import { SPORTS, sportOf } from '../../lib/healthStats'

const ICONS = { run: PersonStanding, ride: Bike, walk: Footprints, strength: Dumbbell, yoga: Flower2, other: Activity }

/** Sport tile in place of the design's route sketch (maps arrive with FIT files). */
export default function SportIcon({ type, size = 'md' }) {
  const sport = sportOf(type)
  const Icon = ICONS[sport]
  const box = size === 'lg' ? 'h-16 w-20 rounded-xl' : 'h-[52px] w-16 rounded-xl'
  return (
    <span className={`flex shrink-0 items-center justify-center ${box} ${SPORTS[sport].tint}`} aria-hidden="true">
      <Icon className={size === 'lg' ? 'h-7 w-7' : 'h-6 w-6'} strokeWidth={1.9} />
    </span>
  )
}
