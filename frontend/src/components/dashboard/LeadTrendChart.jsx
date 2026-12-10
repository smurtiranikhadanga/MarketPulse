import { useState } from 'react'
import { DashboardStateView } from './DashboardStateView.jsx'

function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  return points.reduce((path, point, idx) => {
    if (idx === 0) return `M ${point.x} ${point.y}`
    const prev = points[idx - 1]
    const cx = (prev.x + point.x) / 2
    return `${path} C ${cx} ${prev.y}, ${cx} ${point.y}, ${point.x} ${point.y}`
  }, '')
}

export function LeadTrendChart({ series, state = 'unavailable', errorMessage }) {
  const [hoveredIndex, setHoveredIndex] = useState(null)

  const validSeries = Array.isArray(series) && series.every((item) => item
    && typeof item.label === 'string'
    && item.label.length > 0
    && Number.isFinite(item.leads)
    && item.leads >= 0
    && Number.isFinite(item.converted)
    && item.converted >= 0)
  const hasInvalidSeries = series !== undefined && !validSeries
  const chartState = state === 'loading' ? 'loading' : state === 'error' ? 'error' : hasInvalidSeries ? 'error' : state
  const chartError = hasInvalidSeries ? 'Monthly lead data does not match the expected format.' : errorMessage
  const hasSeries = validSeries && series.length > 0 && chartState !== 'loading' && chartState !== 'error'

  const width = 560
  const height = 220
  const padLeft = 36
  const padRight = 16
  const padTop = 18
  const padBottom = 28
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const maxValue = hasSeries
    ? Math.max(4, ...series.map((s) => Math.max(s.leads, s.converted)))
    : 4

  const leadsPoints = hasSeries
    ? series.map((item, idx) => {
        const x = series.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (series.length - 1)) * plotW
        const y = padTop + plotH - (item.leads / maxValue) * plotH
        return { x, y, ...item }
      })
    : []

  const convertedPoints = hasSeries
    ? series.map((item, idx) => {
        const x = series.length === 1
          ? padLeft + plotW / 2
          : padLeft + (idx / (series.length - 1)) * plotW
        const y = padTop + plotH - (item.converted / maxValue) * plotH
        return { x, y, ...item }
      })
    : []

  const leadsPath = buildSmoothPath(leadsPoints)
  const convertedPath = buildSmoothPath(convertedPoints)
  const areaPath = leadsPoints.length > 0
    ? `${leadsPath} L ${leadsPoints.at(-1).x} ${padTop + plotH} L ${leadsPoints[0].x} ${padTop + plotH} Z`
    : ''

  const yTicks = [0, 0.33, 0.66, 1].map((ratio) => ({
    y: padTop + plotH - ratio * plotH,
    label: Math.round(maxValue * ratio),
  }))

  const activePoint = hoveredIndex !== null ? leadsPoints[hoveredIndex] : null

  return (
    <article className="mp-card flex flex-col p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold text-ink-950">Monthly Lead Generation</h2>
        <div className="flex items-center gap-3 text-[11px] font-medium text-ink-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-brand-500" />
            Leads
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-brand-400/60" />
            Converted
          </span>
        </div>
      </header>

      {!hasSeries ? (
        <div className="mt-4">
          <DashboardStateView
            state={chartState}
            title="Monthly Lead Generation"
            emptyTitle="No monthly lead trend data yet"
            emptyBody="Lead generation curves appear automatically once leads are recorded."
            errorMessage={chartError}
          />
        </div>
      ) : (
        <div className="relative mt-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full overflow-visible">
            <defs>
              <linearGradient id="mpDarkAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7c5dfa" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#7c5dfa" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="#27253a"
                  strokeDasharray="3 3"
                />
                <text x={padLeft - 8} y={tick.y + 4} textAnchor="end" className="fill-ink-400 text-[10px]">
                  {tick.label}
                </text>
              </g>
            ))}

            <path d={areaPath} fill="url(#mpDarkAreaGrad)" />
            <path d={convertedPath} fill="none" stroke="#967dff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
            <path d={leadsPath} fill="none" stroke="#7c5dfa" strokeWidth="2.5" strokeLinecap="round" />

            {convertedPoints.map((pt, idx) => (
              <circle
                key={`c-${idx}`}
                cx={pt.x}
                cy={pt.y}
                r="3.2"
                fill="#171624"
                stroke="#b19eff"
                strokeWidth="2"
              />
            ))}

            {leadsPoints.map((pt, idx) => (
              <g key={`l-${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={hoveredIndex === idx ? '5.5' : '4'}
                  fill="#b19eff"
                  stroke="#7c5dfa"
                  strokeWidth="2"
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
                <text x={pt.x} y={height - 6} textAnchor="middle" className="fill-ink-400 text-[10px]">
                  {pt.label}
                </text>
              </g>
            ))}
          </svg>

          {activePoint && (
            <div className="pointer-events-none absolute right-3 top-2 rounded-lg border border-line-strong bg-surface-50 px-3 py-1.5 text-[11px] shadow-lg">
              <p className="font-semibold text-white">{activePoint.label}</p>
              <p className="text-brand-400">Leads: {activePoint.leads}</p>
              <p className="text-emerald-600">Converted: {activePoint.converted}</p>
            </div>
          )}
        </div>
      )}
    </article>
  )
}
