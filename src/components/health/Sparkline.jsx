// Seven-day trend line; gaps where Garmin sent nothing. Colour comes from the
// parent's text colour (stroke="currentColor").
export default function Sparkline({ values, className = '', height = 28 }) {
  const nums = (values ?? []).filter((v) => v != null)
  if (nums.length < 2) return <div style={{ height }} aria-hidden="true" />
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  const span = max - min || 1
  const n = values.length
  const segments = []
  let current = []
  values.forEach((v, i) => {
    if (v == null) {
      if (current.length) segments.push(current)
      current = []
      return
    }
    const x = n === 1 ? 50 : (i / (n - 1)) * 100
    const y = 4 + (1 - (v - min) / span) * (height - 8)
    current.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  })
  if (current.length) segments.push(current)
  return (
    <svg
      width="100%"
      height={height}
      viewBox={`0 0 100 ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      {segments.map((points) =>
        points.length === 1 ? (
          <circle key={points[0]} cx={points[0].split(',')[0]} cy={points[0].split(',')[1]} r="1.6" fill="currentColor" />
        ) : (
          <polyline
            key={points.join(' ')}
            points={points.join(' ')}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ),
      )}
    </svg>
  )
}
