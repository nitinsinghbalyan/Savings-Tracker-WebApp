// Goal priorities (used by the Health goal form). The money constants
// (currencies, categories, colours, banks) went with the money section.
export const PRIORITIES = [
  {
    value: 'high',
    label: 'High',
    selected: 'bg-rose-600 text-white ring-rose-600',
    idle: 'bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100',
    badge: 'bg-rose-100 text-rose-700 ring-rose-200',
  },
  {
    value: 'medium',
    label: 'Medium',
    selected: 'bg-amber-500 text-white ring-amber-500',
    idle: 'bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100',
    badge: 'bg-amber-100 text-amber-800 ring-amber-200',
  },
  {
    value: 'low',
    label: 'Low',
    selected: 'bg-emerald-600 text-white ring-emerald-600',
    idle: 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100',
    badge: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  },
]
