import { Link } from 'react-router-dom'
import { DashboardStateView } from './DashboardStateView.jsx'

const defaultStages = [
  { status: 'New', color: '#845adf', dotClass: 'bg-brand-600' },
  { status: 'Contacted', color: '#23b7e5', dotClass: 'bg-azure-600' },
  { status: 'Qualified', color: '#26bf94', dotClass: 'bg-emerald-600' },
  { status: 'Proposal', color: '#f5b849', dotClass: 'bg-amber-600' },
  { status: 'Negotiation', color: '#6366f1', dotClass: 'bg-indigo-500' },
  { status: 'Converted', color: '#10b981', dotClass: 'bg-emerald-500' },
  { status: 'Lost', color: '#94a3b8', dotClass: 'bg-slate-400' },
]

/**
 * `distribution` is a complete snapshot of { status, count } for recognized
 * assessment lead statuses. Counts must be non-negative numbers; omitted statuses
 * in a supplied snapshot are treated as zero. An omitted snapshot is unavailable.
 */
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

  const radius = 58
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

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-line bg-white shadow-2xs xl:col-span-4">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="h-4 w-1 rounded-full bg-azure-600" />
          <div>
            <h2 className="text-[15px] font-bold tracking-tight text-ink-950">Leads by Status</h2>
            <p className="text-xs text-ink-500">Pipeline stage distribution</p>
          </div>
        </div>

        <Link
          to="/app/leads"
          className="text-xs font-semibold text-brand-700 transition-colors hover:text-brand-600"
        >
          View All →
        </Link>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        {chartState === 'loading' || chartState === 'error' ? (
          <div className="flex min-h-[250px] items-center justify-center">
            <DashboardStateView state={chartState} errorMessage={chartError} />
          </div>
        ) : (
          <>
            <div className="relative mx-auto my-2 flex size-[156px] items-center justify-center">
              <svg
                role="img"
                aria-label={hasData ? `Leads by status donut chart. Total leads: ${total}` : 'Leads by status chart: no data connected'}
                viewBox="0 0 156 156"
                className="size-full -rotate-90"
              >
                <circle
                  cx="78"
                  cy="78"
                  r={radius}
                  fill="none"
                  stroke="#eef1f7"
                  strokeWidth="15"
                />
                {segments.map((segment) => (
                  <circle
                    key={segment.status}
                    cx="78"
                    cy="78"
                    r={radius}
                    fill="none"
                    stroke={segment.color}
                    strokeWidth="15"
                    strokeDasharray={segment.dashArray}
                    strokeDashoffset={segment.dashOffset}
                    strokeLinecap="butt"
                  />
                ))}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-medium text-ink-500">Total Leads</span>
                <span className="mt-0.5 text-2xl font-bold tracking-tight text-ink-950">
                  {hasData ? total : '—'}
                </span>
              </div>
            </div>

            {!hasData && (
              <p className="mb-3 text-center text-xs text-ink-500">
                {state === 'empty'
                  ? 'No lead records available yet.'
                  : 'Connect /api/analytics/dashboard to view stage percentages.'}
              </p>
            )}

            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3.5 text-xs">
              {stages.map((stage) => {
                const pct = hasData && total > 0 && stage.count !== null
                  ? `${Math.round((stage.count / total) * 100)}%`
                  : null

                return (
                  <div key={stage.status} className="flex items-center justify-between gap-2">
                    <dt className="flex min-w-0 items-center gap-1.5 text-ink-700">
                      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${stage.dotClass}`} />
                      <span className="truncate">{stage.status}</span>
                    </dt>
                    <dd className="shrink-0 font-semibold text-ink-950">
                      {hasData ? (
                        <>
                          {stage.count}
                          {pct && <span className="ml-1 font-normal text-ink-500">({pct})</span>}
                        </>
                      ) : (
                        <span className="text-ink-400">—</span>
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </>
        )}
      </div>
    </article>
  )
}

