import { Link } from 'react-router-dom'
import { DashboardStateView } from './DashboardStateView.jsx'

function InsightCard({ title, icon, actionTo, actionLabel = 'View All', state, errorMessage, emptyMessage, hasItems, children }) {
  return (
    <article className="mp-card flex min-w-0 flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-600">
            {icon}
          </span>
          <h2 className="truncate text-[15px] font-bold tracking-tight text-ink-950">{title}</h2>
        </div>
        {actionTo && (
          <Link to={actionTo} className="shrink-0 text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700">
            {actionLabel} →
          </Link>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-center px-5 pb-5 pt-2">
        {hasItems && state !== 'loading' && state !== 'error' ? (
          children
        ) : (
          <div className="flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-line bg-canvas/40 p-4">
            <DashboardStateView
              state={hasItems === false && state === 'unavailable' ? 'unavailable' : state}
              errorMessage={errorMessage}
              emptyMessage={emptyMessage}
              compact
            />
          </div>
        )}
      </div>
    </article>
  )
}

export function TopIndustriesCard({ items, state = 'unavailable', errorMessage }) {
  const validItems = Array.isArray(items) && items.every((item) => item
    && typeof item.industry === 'string'
    && item.industry.length > 0
    && Number.isFinite(item.count)
    && item.count >= 0)
  const hasInvalidItems = items !== undefined && !validItems
  const hasItems = validItems && items.length > 0
  const panelState = state === 'loading' || state === 'error' ? state : hasInvalidItems ? 'error' : hasItems ? 'success' : state
  const panelError = panelState === 'error' && hasInvalidItems ? 'Industry data does not match the expected format.' : errorMessage
  const maxCount = hasItems ? Math.max(...items.map((item) => item.count), 1) : 1

  return (
    <InsightCard
      title="Top Industries"
      icon={
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4">
          <rect x="4" y="10" width="4" height="10" rx="1" />
          <rect x="10" y="5" width="4" height="15" rx="1" />
          <rect x="16" y="8" width="4" height="12" rx="1" />
        </svg>
      }
      actionTo="/companies"
      state={panelState}
      errorMessage={panelError}
      emptyMessage="No industry distribution records available."
      hasItems={hasItems}
    >
      <div className="flex h-[180px] items-end justify-between gap-3 pt-4">
        {items?.slice(0, 5).map((item) => {
          const heightPct = Math.max(18, Math.round((item.count / maxCount) * 100))
          return (
            <div key={item.industry} className="flex min-w-0 flex-1 flex-col items-center gap-2">
              <span className="text-[11px] font-bold text-ink-700">{item.count}</span>
              <div className="flex h-[112px] w-full max-w-[42px] items-end justify-center rounded-t-lg bg-brand-50">
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-brand-700 to-brand-500 transition-all"
                  style={{ height: `${heightPct}%` }}
                  title={`${item.industry}: ${item.count}`}
                />
              </div>
              <span className="w-full truncate text-center text-[11px] font-medium text-ink-500" title={item.industry}>
                {item.industry}
              </span>
            </div>
          )
        })}
      </div>
    </InsightCard>
  )
}

export function CampaignPerformanceCard({ items, state = 'unavailable', errorMessage }) {
  const validItems = Array.isArray(items) && items.every((campaign) => campaign
    && typeof campaign.name === 'string'
    && campaign.name.length > 0
    && ['Draft', 'Active', 'Completed'].includes(campaign.status)
    && Number.isFinite(campaign.targetedCompanies)
    && campaign.targetedCompanies >= 0
    && Number.isFinite(campaign.enquiries)
    && campaign.enquiries >= 0)
  const hasInvalidItems = items !== undefined && !validItems
  const hasItems = validItems && items.length > 0
  const panelState = state === 'loading' || state === 'error' ? state : hasInvalidItems ? 'error' : hasItems ? 'success' : state
  const panelError = panelState === 'error' && hasInvalidItems ? 'Campaign performance data does not match the expected format.' : errorMessage

  const totals = hasItems
    ? items.reduce(
      (acc, c) => ({
        targetedCompanies: acc.targetedCompanies + (c.targetedCompanies || 0),
        targetedContacts: acc.targetedContacts + (c.targetedContacts || 0),
        enquiries: acc.enquiries + (c.enquiries || 0),
        convertedLeads: acc.convertedLeads + (c.convertedLeads || 0),
      }),
      { targetedCompanies: 0, targetedContacts: 0, enquiries: 0, convertedLeads: 0 },
    )
    : null

  const avgRate = hasItems
    ? Math.round(items.reduce((sum, c) => sum + (Number(c.conversionRate) || 0), 0) / items.length)
    : 0
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - Math.min(100, Math.max(0, avgRate)) / 100)

  return (
    <InsightCard
      title="Campaign Performance"
      icon={
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4">
          <path d="m4 13 13 5V6L4 11v2Z" />
        </svg>
      }
      actionTo="/campaigns"
      state={panelState}
      errorMessage={panelError}
      emptyMessage="No campaign performance records available."
      hasItems={hasItems}
    >
      {totals && (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
          <div className="flex flex-col items-center">
            <div className="relative flex size-[112px] items-center justify-center">
              <svg viewBox="0 0 112 112" className="size-full -rotate-90">
                <circle cx="56" cy="56" r={radius} fill="none" stroke="#edf1f7" strokeWidth="11" />
                <circle
                  cx="56"
                  cy="56"
                  r={radius}
                  fill="none"
                  stroke="#5f48ea"
                  strokeWidth="11"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-xl font-bold text-ink-950">{avgRate}%</span>
            </div>
            <span className="mt-1 text-xs font-medium text-ink-500">Conversion Rate</span>
          </div>

          <dl className="w-full min-w-0 flex-1 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-700"><span className="size-2 rounded-full bg-brand-600" />Target Accounts</dt>
              <dd className="font-bold text-ink-950">{totals.targetedCompanies}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-700"><span className="size-2 rounded-full bg-azure-600" />Targeted Contacts</dt>
              <dd className="font-bold text-ink-950">{totals.targetedContacts}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-700"><span className="size-2 rounded-full bg-amber-600" />Enquiries</dt>
              <dd className="font-bold text-ink-950">{totals.enquiries}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="flex items-center gap-2 text-ink-700"><span className="size-2 rounded-full bg-emerald-600" />Converted</dt>
              <dd className="font-bold text-ink-950">{totals.convertedLeads}</dd>
            </div>
          </dl>
        </div>
      )}
    </InsightCard>
  )
}

const activityTone = [
  'bg-brand-100 text-brand-600',
  'bg-emerald-100 text-emerald-600',
  'bg-amber-100 text-amber-600',
  'bg-azure-100 text-azure-600',
]

export function RecentActivityCard({ items, state = 'unavailable', errorMessage, actionTo = '/activities' }) {
  const hasItems = Array.isArray(items) && items.length > 0

  return (
    <InsightCard
      title="Recent Activity"
      icon={
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
          <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
        </svg>
      }
      actionTo={actionTo}
      state={state}
      errorMessage={errorMessage}
      emptyMessage="No recent company activities recorded."
      hasItems={hasItems}
    >
      <ul className="space-y-3">
        {items?.slice(0, 4).map((activity, idx) => (
          <li key={activity.id || `${activity.company}-${idx}`} className="flex items-center gap-3">
            <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-xl ${activityTone[idx % activityTone.length]}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4">
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink-950">{activity.eventType}</p>
              <p className="truncate text-xs text-ink-500">
                {activity.company}{activity.timestamp ? ` · ${activity.timestamp}` : ''}
              </p>
            </div>
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand-500/60" />
          </li>
        ))}
      </ul>
    </InsightCard>
  )
}
