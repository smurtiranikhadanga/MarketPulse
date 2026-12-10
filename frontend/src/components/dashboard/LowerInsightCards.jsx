import { Link } from 'react-router-dom'
import { DashboardStateView } from './DashboardStateView.jsx'

function InsightCard({ title, subtitle, accentBarClass, actionTo, actionLabel, state, errorMessage, emptyMessage, hasItems, children }) {
  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-line bg-white shadow-2xs">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className={`h-4 w-1 shrink-0 rounded-full ${accentBarClass}`} />
          <div className="min-w-0">
            <h2 className="truncate text-[15px] font-bold tracking-tight text-ink-950">{title}</h2>
            <p className="truncate text-xs text-ink-500">{subtitle}</p>
          </div>
        </div>
        {actionTo && (
          <Link
            to={actionTo}
            className="shrink-0 text-xs font-semibold text-brand-700 transition-colors hover:text-brand-600"
          >
            {actionLabel} →
          </Link>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-center p-5">
        {hasItems && state !== 'loading' && state !== 'error' ? (
          children
        ) : (
          <div className="flex min-h-[168px] items-center justify-center">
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

const industryBarColors = ['bg-brand-600', 'bg-azure-600', 'bg-emerald-600', 'bg-amber-600', 'bg-indigo-500']

/** `items` is an array of { industry: string, count: nonNegativeNumber }. */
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
      title="Companies by Industry"
      subtitle="Company counts by industry"
      accentBarClass="bg-brand-600"
      actionTo="/app/companies"
      actionLabel="Companies"
      state={panelState}
      errorMessage={panelError}
      emptyMessage="No industry distribution records available."
      hasItems={hasItems}
    >
      <ul className="space-y-3.5">
        {items?.map((item, idx) => {
          const widthPct = Math.round((item.count / maxCount) * 100)
          return (
            <li key={item.industry} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium text-ink-950">{item.industry}</span>
                <span className="shrink-0 font-semibold text-ink-700">{item.count}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${industryBarColors[idx % industryBarColors.length]}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </InsightCard>
  )
}

const campaignStatusBadges = {
  Active: 'bg-emerald-100 text-emerald-700',
  Draft: 'bg-slate-100 text-ink-700',
  Completed: 'bg-brand-100 text-brand-700',
}

/**
 * Each campaign item contains { id?: string, name, status, targetedCompanies,
 * enquiries, conversionRate? }. Counts are non-negative numbers; conversionRate,
 * when present, is a supplied 0–100 percentage whose attribution has been defined upstream.
 */
export function CampaignPerformanceCard({ items, state = 'unavailable', errorMessage }) {
  const validItems = Array.isArray(items) && items.every((campaign) => campaign
    && typeof campaign.name === 'string'
    && campaign.name.length > 0
    && ['Draft', 'Active', 'Completed'].includes(campaign.status)
    && Number.isFinite(campaign.targetedCompanies)
    && campaign.targetedCompanies >= 0
    && Number.isFinite(campaign.enquiries)
    && campaign.enquiries >= 0
    && (campaign.conversionRate === undefined
      || (Number.isFinite(campaign.conversionRate) && campaign.conversionRate >= 0 && campaign.conversionRate <= 100)))
  const hasInvalidItems = items !== undefined && !validItems
  const hasItems = validItems && items.length > 0
  const panelState = state === 'loading' || state === 'error' ? state : hasInvalidItems ? 'error' : hasItems ? 'success' : state
  const panelError = panelState === 'error' && hasInvalidItems ? 'Campaign performance data does not match the expected format.' : errorMessage

  return (
    <InsightCard
      title="Campaign Performance"
      subtitle="Targeted accounts and conversion outcomes"
      accentBarClass="bg-emerald-600"
      actionTo="/app/campaigns"
      actionLabel="Campaigns"
      state={panelState}
      errorMessage={panelError}
      emptyMessage="No campaign performance records available."
      hasItems={hasItems}
    >
      <ul className="divide-y divide-slate-100">
        {items?.map((campaign) => (
          <li key={campaign.id || campaign.name} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-ink-950">{campaign.name}</p>
              <p className="mt-0.5 text-xs text-ink-500">
                {campaign.targetedCompanies} companies · {campaign.enquiries} enquiries
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${campaignStatusBadges[campaign.status] ?? 'bg-slate-100 text-ink-700'}`}>
                {campaign.status}
              </span>
              {Number.isFinite(campaign.conversionRate) && (
                <span className="text-xs font-semibold text-ink-950">{campaign.conversionRate}% conv.</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </InsightCard>
  )
}

/** `items` contains { id?: string, company: string, eventType: string, page?: string, timestamp?: string }. */
export function RecentActivityCard({ items, state = 'unavailable', errorMessage }) {
  const hasItems = Array.isArray(items) && items.length > 0

  return (
    <InsightCard
      title="Recent Activity"
      subtitle="Tracked website signals and intent updates"
      accentBarClass="bg-amber-600"
      actionTo="/app/companies"
      actionLabel="Accounts"
      state={state}
      errorMessage={errorMessage}
      emptyMessage="No recent company activities recorded."
      hasItems={hasItems}
    >
      <ul className="space-y-3">
        {items?.map((activity, idx) => (
          <li key={activity.id || `${activity.company}-${idx}`} className="flex items-start gap-3">
            <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-600" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-semibold text-ink-950">{activity.company}</p>
                {activity.timestamp && (
                  <span className="shrink-0 text-[11px] text-ink-500">{activity.timestamp}</span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-ink-700">
                {activity.eventType}{activity.page ? ` · ${activity.page}` : ''}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </InsightCard>
  )
}

