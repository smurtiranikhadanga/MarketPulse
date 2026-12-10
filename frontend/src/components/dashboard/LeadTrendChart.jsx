import { useState } from 'react'
import { Link } from 'react-router-dom'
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

/**
 * `series` is an ordered list of { label: string, leads: nonNegativeNumber,
 * converted: nonNegativeNumber }. Zero is a real count; omit series and pass
 * unavailable/empty state when no monthly data source exists or has records.
 */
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
  const height = 240
  const padLeft = 42
  const padRight = 18
  const padTop = 18
  const padBottom = 30
  const plotWidth = width - padLeft - padRight
  const plotHeight = height - padTop - padBottom

  const maxValue = hasSeries
    ? Math.max(10, ...series.flatMap((d) => [Number(d.leads) || 0, Number(d.converted) || 0]))
    : 100

  const niceMax = Math.ceil(maxValue / 10) * 10
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(niceMax * ratio))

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
  const areaPath = convertedPoints.length > 1
    ? `${convertedPath} L ${convertedPoints.at(-1).x} ${padTop + plotHeight} L ${convertedPoints[0].x} ${padTop + plotHeight} Z`
    : ''

  const activePoint = hoveredIndex !== null && hasSeries ? series[hoveredIndex] : null

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-line bg-white shadow-2xs xl:col-span-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-brand-600" />
          <div>
            <h2 className="text-[15px] font-bold tracking-tight text-ink-950">Monthly Lead Generation</h2>
            <p className="text-xs text-ink-500">New leads and conversions across reporting months</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-4 text-xs font-medium text-ink-700">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-azure-600" />
              Total Leads
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-full bg-brand-600" />
              Converted
            </span>
          </div>

          <Link
            to="/app/leads"
            className="rounded-lg border border-line bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-500/40 hover:bg-brand-50 hover:text-brand-700"
          >
            View Leads
          </Link>
        </div>
      </div>

      <div className="relative flex-1 p-5">
        {hasSeries ? (
          <div className="relative">
            <svg
              role="img"
              aria-label="Monthly lead generation trend chart"
              viewBox={`0 0 ${width} ${height}`}
              className="h-[250px] w-full overflow-visible"
            >
              <defs>
                <linearGradient id="mpConvertedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#845adf" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#845adf" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {yTicks.map((tick) => {
                const y = padTop + plotHeight - (tick / niceMax) * plotHeight
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={width - padRight}
                      y2={y}
                      stroke="#edf1f7"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padLeft - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-ink-500 text-[10px]"
                    >
                      {tick}
                    </text>
                  </g>
                )
              })}

              {areaPath && <path d={areaPath} fill="url(#mpConvertedFill)" />}

              <path
                d={leadPath}
                fill="none"
                stroke="#23b7e5"
                strokeWidth="2.25"
                strokeDasharray="5 4"
                strokeLinecap="round"
              />

              <path
                d={convertedPath}
                fill="none"
                stroke="#845adf"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {leadPoints.map((pt, idx) => (
                <g key={pt.label}>
                  <text
                    x={pt.x}
                    y={height - 6}
                    textAnchor="middle"
                    className="fill-ink-500 text-[10.5px]"
                  >
                    {pt.label}
                  </text>

                  {hoveredIndex === idx && (
                    <line
                      x1={pt.x}
                      y1={padTop}
                      x2={pt.x}
                      y2={padTop + plotHeight}
                      stroke="#cbd5e1"
                      strokeDasharray="2 2"
                    />
                  )}

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIndex === idx ? 5 : 3}
                    fill="#ffffff"
                    stroke="#23b7e5"
                    strokeWidth="2"
                  />
                  <circle
                    cx={convertedPoints[idx].x}
                    cy={convertedPoints[idx].y}
                    r={hoveredIndex === idx ? 5 : 3}
                    fill="#ffffff"
                    stroke="#845adf"
                    strokeWidth="2"
                  />

                  <rect
                    x={pt.x - plotWidth / (series.length * 2)}
                    y={padTop}
                    width={plotWidth / series.length}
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
                className="pointer-events-none absolute right-4 top-2 rounded-lg border border-line bg-white/95 px-3 py-2 text-xs shadow-md backdrop-blur-xs"
              >
                <p className="font-semibold text-ink-950">{activePoint.label}</p>
                <p className="mt-1 flex items-center gap-2 text-ink-700">
                  <span className="size-2 rounded-full bg-azure-600" />
                  Total Leads: <strong className="text-ink-950">{activePoint.leads}</strong>
                </p>
                <p className="mt-0.5 flex items-center gap-2 text-ink-700">
                  <span className="size-2 rounded-full bg-brand-600" />
                  Converted: <strong className="text-ink-950">{activePoint.converted}</strong>
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="relative flex min-h-[250px] flex-col justify-between">
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${width} ${height}`}
              className="h-[250px] w-full opacity-55"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = padTop + plotHeight * ratio
                return (
                  <line
                    key={ratio}
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="4 4"
                  />
                )
              })}
              <line x1={padLeft} y1={padTop} x2={padLeft} y2={padTop + plotHeight} stroke="#e2e8f0" />
              <line x1={padLeft} y1={padTop + plotHeight} x2={width - padRight} y2={padTop + plotHeight} stroke="#cbd5e1" />
            </svg>

            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="rounded-xl border border-line bg-white/95 px-5 py-4 shadow-xs">
                <DashboardStateView
                  state={chartState}
                  errorMessage={chartError}
                  emptyMessage="No monthly lead records found yet."
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  )
}

