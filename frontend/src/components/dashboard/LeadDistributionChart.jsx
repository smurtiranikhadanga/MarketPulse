import { DashboardStateView } from './DashboardStateView.jsx'

const defaultStages = [
  { status: 'New', short: 'New' },
  { status: 'Contacted', short: 'Cont' },
  { status: 'Qualified', short: 'Qual' },
  { status: 'Proposal', short: 'Prop' },
  { status: 'Negotiation', short: 'Neg' },
  { status: 'Converted', short: 'Conv' },
  { status: 'Lost', short: 'Lost' },
]

export function LeadDistributionChart({ distribution, state = 'unavailable', errorMessage }) {
  const allowedStatuses = new Set(defaultStages.map((stage) => stage.status))
  const validDistribution = Array.isArray(distribution)
    && distribution.every((item) => item
      && allowedStatuses.has(item.status)
      && Number.isFinite(item.count)
      && item.count >= 0)
    && new Set(distribution.map((item) => item.status)).size === distribution.length
  const hasInvalidDistribution = distribution !== undefined && !validDistribution
  const chartState = state === 'loading' ? 'loading' : state === 'error' ? 'error' : hasInvalidDistribution ? 'error' : state
  const chartError = hasInvalidDistribution ? 'Lead status data does not match the expected format.' : errorMessage
  const countsMap = new Map(validDistribution ? distribution.map((item) => [item.status, item.count]) : [])

  const stages = defaultStages.map((stage) => ({
    ...stage,
    count: validDistribution || chartState === 'empty' ? (countsMap.get(stage.status) ?? 0) : 0,
  }))

  const total = stages.reduce((sum, item) => sum + item.count, 0)
  const hasData = (validDistribution && distribution.length > 0) && chartState !== 'loading' && chartState !== 'error' && total > 0

  const width = 560
  const height = 220
  const padLeft = 34
  const padRight = 14
  const padTop = 18
  const padBottom = 28
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom
  const maxCount = Math.max(4, ...stages.map((s) => s.count))

  const bars = stages.map((stage, idx) => {
    const slotW = plotW / stages.length
    const barW = Math.min(20, slotW * 0.44)
    const x = padLeft + idx * slotW + (slotW - barW) / 2
    const barH = Math.max(stage.count > 0 ? 8 : 2, (stage.count / maxCount) * plotH)
    const y = padTop + plotH - barH
    return {
      ...stage,
      x,
      cx: x + barW / 2,
      y,
      barW,
      barH,
    }
  })

  const linePath = bars.reduce((path, bar, idx) => {
    if (idx === 0) return `M ${bar.cx} ${bar.y}`
    const prev = bars[idx - 1]
    const midX = (prev.cx + bar.cx) / 2
    return `${path} C ${midX} ${prev.y}, ${midX} ${bar.y}, ${bar.cx} ${bar.y}`
  }, '')

  const yTicks = [0, 0.33, 0.66, 1].map((ratio) => ({
    y: padTop + plotH - ratio * plotH,
    label: Math.round(maxCount * ratio),
  }))

  return (
    <article className="mp-card flex flex-col p-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold text-ink-950">Lead Distribution</h2>
        <span className="text-[11px] font-semibold text-brand-400">
          {total} total leads
        </span>
      </header>

      {!hasData ? (
        <div className="mt-4">
          <DashboardStateView
            state={chartState === 'success' ? 'empty' : chartState}
            title="Lead Distribution"
            emptyTitle="No leads in pipeline yet"
            emptyBody="Stage distribution bars will populate as leads move through your funnel."
            errorMessage={chartError}
          />
        </div>
      ) : (
        <div className="mt-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full overflow-visible">
            <defs>
              <linearGradient id="mpBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#967dff" />
                <stop offset="100%" stopColor="#5b3fd9" stopOpacity="0.7" />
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

            {bars.map((bar) => (
              <g key={bar.status}>
                <rect
                  x={bar.x}
                  y={bar.y}
                  width={bar.barW}
                  height={bar.barH}
                  rx="6"
                  fill="url(#mpBarGrad)"
                />
                <text x={bar.cx} y={height - 6} textAnchor="middle" className="fill-ink-400 text-[10px]">
                  {bar.short}
                </text>
              </g>
            ))}

            <path d={linePath} fill="none" stroke="#b19eff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
            {bars.map((bar) => (
              <circle
                key={`pt-${bar.status}`}
                cx={bar.cx}
                cy={bar.y}
                r="3.2"
                fill="#171624"
                stroke="#b19eff"
                strokeWidth="2"
              />
            ))}
          </svg>
        </div>
      )}
    </article>
  )
}
