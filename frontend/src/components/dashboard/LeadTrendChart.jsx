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

  const width = 640
  const height = 236
  const padLeft = 38
  const padRight = 18
  const padTop = 20
  const padBottom = 30
  const plotWidth = width - padLeft - padRight
  const plotHeight = height - padTop - padBottom

  const maxValue = hasSeries
    ? Math.max(5, ...series.flatMap((d) => [Number(d.leads) || 0, Number(d.converted) || 0]))
    : 10
  const step = maxValue <= 10 ? 2 : Math.ceil(maxValue / 4)
  const niceMax = step * 4
  const yTicks = [0, 1, 2, 3, 4].map((i) => i * step)

  const mapPoints = (key) => {
    if (!hasSeries) return []
    return series.map((item, idx) => {
      const x = series.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (series.length - 1)) * plotWidth
      const val = Number(item[key]) || 0
      const y = padTop + plotHeight - (val / niceMax) * plotHeight
      return { x, y, value: val, label: item.label }
    })
  }

  const leadPoints = mapPoints('leads')
  const convertedPoints = mapPoints('converted')
  const leadPath = buildSmoothPath(leadPoints)
  const convertedPath = buildSmoothPath(convertedPoints)
  const areaPath = leadPoints.length > 1
    ? `${leadPath} L ${leadPoints.at(-1).x} ${padTop + plotHeight} L ${leadPoints[0].x} ${padTop + plotHeight} Z`
    : ''

  const activeIndex = hoveredIndex !== null ? hoveredIndex : (hasSeries ? series.length - 1 : null)
  const activePoint = activeIndex !== null && hasSeries ? series[activeIndex] : null

  return (
    <article className="mp-card flex min-w-0 flex-col xl:col-span-8">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-2">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-brand-100 text-brand-600">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4">
              <path d="M5 19V9m7 10V5m7 14v-7" />
            </svg>
          </span>
          <h2 className="text-[15px] font-bold tracking-tight text-ink-950">Monthly Lead Generation</h2>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-ink-700">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-brand-600" />
            Leads
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2.5 rounded-full bg-brand-500/40" />
            Converted
          </span>
        </div>
      </div>

      <div className="relative flex-1 px-5 pb-5 pt-2">
        {hasSeries ? (
          <div className="relative">
            <svg
              role="img"
              aria-label="Monthly lead generation trend chart"
              viewBox={`0 0 ${width} ${height}`}
              className="h-[240px] w-full overflow-visible"
            >
              <defs>
                <linearGradient id="mpLeadAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5f48ea" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#5f48ea" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {yTicks.map((tick) => {
                const y = padTop + plotHeight - (tick / niceMax) * plotHeight
                return (
                  <g key={tick}>
                    <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#edf1f7" />
                    <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-ink-500 text-[10.5px]">
                      {tick}
                    </text>
                  </g>
                )
              })}

              {areaPath && <path d={areaPath} fill="url(#mpLeadAreaFill)" />}

              <path
                d={convertedPath}
                fill="none"
                stroke="#a79bf6"
                strokeWidth="2"
                strokeDasharray="4 4"
                strokeLinecap="round"
              />

              <path
                d={leadPath}
                fill="none"
                stroke="#5f48ea"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {leadPoints.map((pt, idx) => (
                <g key={pt.label}>
                  <text x={pt.x} y={height - 6} textAnchor="middle" className="fill-ink-500 text-[11px]">
                    {pt.label}
                  </text>

                  <circle
                    cx={convertedPoints[idx].x}
                    cy={convertedPoints[idx].y}
                    r={activeIndex === idx ? 4 : 2.5}
                    fill="#ffffff"
                    stroke="#a79bf6"
                    strokeWidth="2"
                  />

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={activeIndex === idx ? 5 : 3.2}
                    fill="#ffffff"
                    stroke="#5f48ea"
                    strokeWidth="2.5"
                  />

                  <rect
                    x={pt.x - plotWidth / (Math.max(1, series.length) * 2)}
                    y={padTop}
                    width={plotWidth / Math.max(1, series.length)}
                    height={plotHeight}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onFocus={() => setHoveredIndex(idx)}
                    onBlur={() => setHoveredIndex(null)}
                    tabIndex={0}
                    aria-label={`${pt.label}: ${pt.value} leads, ${convertedPoints[idx].value} converted`}
                  />
                </g>
              ))}
            </svg>

            {activePoint && (
              <div
                role="status"
                className="pointer-events-none absolute right-4 top-2 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-brand-600/30"
              >
                {activePoint.label}: {activePoint.leads} leads ({activePoint.converted} converted)
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-dashed border-line bg-canvas/50 p-5">
            <DashboardStateView
              state={chartState}
              errorMessage={chartError}
              emptyMessage="No monthly lead records found yet."
            />
          </div>
        )}
      </div>
    </article>
  )
}
