import { DashboardStateView } from './DashboardStateView.jsx'

const defaultStages = [
  { status: 'New', color: '#5f48ea', dotClass: 'bg-brand-600' },
  { status: 'Contacted', color: '#2e90fa', dotClass: 'bg-azure-600' },
  { status: 'Qualified', color: '#16b364', dotClass: 'bg-emerald-600' },
  { status: 'Proposal', color: '#8b5cf6', dotClass: 'bg-violet-500' },
  { status: 'Negotiation', color: '#06b6d4', dotClass: 'bg-cyan-500' },
  { status: 'Converted', color: '#f79009', dotClass: 'bg-amber-600' },
  { status: 'Lost', color: '#94a3b8', dotClass: 'bg-slate-400' },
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
    count: validDistribution || chartState === 'empty' ? (countsMap.get(stage.status) ?? 0) : null,
  }))

  const hasData = (validDistribution && distribution.length > 0 || chartState === 'empty')
    && chartState !== 'loading'
    && chartState !== 'error'
  const total = hasData ? stages.reduce((sum, item) => sum + (item.count ?? 0), 0) : null

  const radius = 56
  const circumference = 2 * Math.PI * radius
  let cumulativeOffset = 0

  const segments = hasData && total > 0
    ? stages
      .filter((stage) => (stage.count ?? 0) > 0)
      .map((stage) => {
        const fraction = stage.count / total
        const dashLength = fraction * circumference
        const dashOffset = -cumulativeOffset
        cumulativeOffset += dashLength
        return {
          ...stage,
          dashArray: `${dashLength} ${circumference - dashLength}`,
          dashOffset,
        }
      })
    : []

  const visibleLegend = hasData && total > 0
    ? stages.filter((s) => (s.count ?? 0) > 0)
    : stages.slice(0, 4)

  return (
    <article className="mp-card flex min-w-0 flex-col xl:col-span-4">
      <div className="flex items-center gap-2.5 px-6 pt-5 pb-3">
        <span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-brand-100 text-brand-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4">
            <path d="M21 12A9 9 0 1 1 12 3v9h9Z" />
          </svg>
        </span>
        <h2 className="text-[15px] font-bold tracking-tight text-ink-950">Lead Distribution</h2>
      </div>

      <div className="flex flex-1 flex-col justify-center px-6 pb-6">
        {chartState === 'loading' || chartState === 'error' ? (
          <div className="flex min-h-[220px] items-center justify-center">
            <DashboardStateView state={chartState} errorMessage={chartError} compact />
          </div>
        ) : hasData && total === 0 ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-line bg-canvas/50 p-4">
            <DashboardStateView state="empty" emptyMessage="No leads recorded yet." compact />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="relative flex size-[154px] shrink-0 items-center justify-center">
              <svg
                role="img"
                aria-label={hasData ? `Leads by status donut chart. Total leads: ${total}` : 'Leads by status chart'}
                viewBox="0 0 156 156"
                className="size-full -rotate-90"
              >
                <circle cx="78" cy="78" r={radius} fill="none" stroke="#edf1f7" strokeWidth="18" />
                {segments.map((segment) => (
                  <circle
                    key={segment.status}
                    cx="78"
                    cy="78"
                    r={radius}
                    fill="none"
                    stroke={segment.color}
                    strokeWidth="18"
                    strokeDasharray={segment.dashArray}
                    strokeDashoffset={segment.dashOffset}
                  />
                ))}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold tracking-tight text-ink-950">{hasData ? total : '—'}</span>
                <span className="text-[11px] font-medium text-ink-500">Total Leads</span>
              </div>
            </div>

            <dl className="w-full min-w-0 flex-1 space-y-2.5 text-xs">
              {visibleLegend.map((stage) => {
                const pct = hasData && total > 0 && stage.count !== null
                  ? `${((stage.count / total) * 100).toFixed(1)}%`
                  : '—'

                return (
                  <div key={stage.status} className="flex items-center justify-between gap-2">
                    <dt className="flex min-w-0 items-center gap-2 text-ink-700">
                      <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${stage.dotClass}`} />
                      <span className="truncate font-medium">{stage.status}</span>
                    </dt>
                    <dd className="shrink-0 font-bold text-ink-950">{pct}</dd>
                  </div>
                )
              })}
            </dl>
          </div>
        )}
      </div>
    </article>
  )
}
