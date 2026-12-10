import { dashboardStatusMeta } from '../components/dashboard/DashboardStateView.jsx'
import { KpiCard } from '../components/dashboard/KpiCard.jsx'
import { LeadDistributionChart } from '../components/dashboard/LeadDistributionChart.jsx'
import { LeadTrendChart } from '../components/dashboard/LeadTrendChart.jsx'
import {
  CampaignPerformanceCard,
  RecentActivityCard,
  TopIndustriesCard,
} from '../components/dashboard/LowerInsightCards.jsx'
import {
  HighIntentCompaniesCard,
  SalesRepresentativePerformanceChart,
} from '../components/dashboard/PerformanceCharts.jsx'

const metrics = [
  {
    key: 'totalCompanies',
    label: 'Total companies',
    definition: 'Registered target accounts',
    icon: 'companies',
    tone: 'purple',
    to: '/app/companies',
  },
  {
    key: 'totalContacts',
    label: 'Total contacts',
    definition: 'People connected to companies',
    icon: 'contacts',
    tone: 'blue',
    to: '/app/contacts',
  },
  {
    key: 'totalLeads',
    label: 'Total leads',
    definition: 'Sales opportunities in MarketPulse',
    icon: 'leads',
    tone: 'green',
    to: '/app/leads',
  },
  {
    key: 'highIntentAccounts',
    label: 'High-intent accounts',
    definition: 'Companies with high buying intent',
    icon: 'intent',
    tone: 'orange',
    to: '/app/companies',
  },
]

/** @typedef {'loading'|'empty'|'error'|'unavailable'|'success'} DashboardState */

function getSourceState(source, fallbackState) {
  if (source?.state) return source.state
  if (Array.isArray(source?.data)) return source.data.length === 0 ? 'empty' : 'success'
  return fallbackState === 'success' ? 'unavailable' : fallbackState
}

function getSourceError(source, fallbackError) {
  return source?.errorMessage ?? fallbackError
}

function getMetricState(source, explicitPageState, fallbackState) {
  if (source?.state) return source.state
  if (explicitPageState === 'loading' || explicitPageState === 'error') return explicitPageState
  if (source?.value !== undefined) return Number.isFinite(source.value) && source.value >= 0 ? 'success' : 'error'
  return explicitPageState ?? fallbackState
}

/**
 * Optional analytics prop contract (all values are supplied by an authorized future API):
 * metrics contains { totalCompanies, totalContacts, totalLeads, highIntentAccounts }, each
 * shaped as { value?: nonNegativeNumber, state?, errorMessage? }; zero is a valid value.
 * Each chart collection is shaped as { data: Array, state?, errorMessage? }:
 * leadsByStatus [{ status, count }]; monthlyLeadGeneration [{ label, leads, converted }];
 * companiesByIndustry [{ industry, count }];
 * campaignPerformance [{ id, name, status, targetedCompanies, enquiries, conversionRate? }];
 * highIntentCompanies [{ companyId, name, intentScore }];
 * salesRepresentativePerformance [{ representativeId, name, assignedLeads, convertedLeads }];
 * recentActivity [{ id, company, eventType, page?, timestamp? }].
 * Collection states may be loading, empty, error, or unavailable. Omitted state is inferred
 * as empty for a supplied empty array and success for a supplied non-empty array.
 */
export function DashboardPage({ analytics = {}, state, errorMessage }) {
  const metricValues = analytics.metrics ?? {}
  const hasProvidedData = Object.values(metricValues).some((metric) => metric?.value !== undefined)
    || Object.values(analytics).some((source) => Array.isArray(source?.data))
  const dashboardState = state ?? (hasProvidedData ? 'success' : 'unavailable')
  const status = dashboardStatusMeta[dashboardState] ?? dashboardStatusMeta.unavailable
  const chartState = (source) => getSourceState(source, dashboardState)
  const chartError = (source) => getSourceError(source, errorMessage)

  return (
    <section aria-labelledby="dashboard-title" className="space-y-7 sm:space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Workspace overview</p>
          <h1 id="dashboard-title" className="mt-2 text-[28px] font-semibold leading-tight tracking-[-0.035em] text-ink-950 sm:text-[32px]">Dashboard</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-500">Your accounts, leads, and engagement at a glance.</p>
        </div>
        <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${status.badgeClass}`}>
          <span aria-hidden="true" className={`size-1.5 rounded-full ${status.dotClass}`} />
          {status.label}
        </span>
      </header>

      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const source = metricValues[metric.key]
          const validValue = Number.isFinite(source?.value) && source.value >= 0
          const metricState = getMetricState(source, state, dashboardState)
          const invalidValue = source?.value !== undefined && !validValue

          return (
            <KpiCard
              key={metric.label}
              metric={metric}
              value={validValue ? source.value : undefined}
              state={invalidValue && metricState !== 'loading' ? 'error' : metricState}
              errorMessage={source?.errorMessage ?? (invalidValue ? 'Metric data must be a non-negative number.' : errorMessage)}
            />
          )
        })}
      </section>

      <section aria-labelledby="analytics-title" className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Performance</p>
            <h2 id="analytics-title" className="mt-1 text-lg font-semibold tracking-tight text-ink-950">Analytics</h2>
          </div>
          <p className="hidden text-xs text-ink-500 sm:block">Based on authorized account data</p>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <LeadTrendChart
            series={analytics.monthlyLeadGeneration?.data}
            state={chartState(analytics.monthlyLeadGeneration)}
            errorMessage={chartError(analytics.monthlyLeadGeneration)}
          />
          <LeadDistributionChart
            distribution={analytics.leadsByStatus?.data}
            state={chartState(analytics.leadsByStatus)}
            errorMessage={chartError(analytics.leadsByStatus)}
          />
        </div>
      </section>

      <section aria-labelledby="account-insights-title" className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Account intelligence</p>
          <h2 id="account-insights-title" className="mt-1 text-lg font-semibold tracking-tight text-ink-950">Account insights</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <TopIndustriesCard
            items={analytics.companiesByIndustry?.data}
            state={chartState(analytics.companiesByIndustry)}
            errorMessage={chartError(analytics.companiesByIndustry)}
          />
          <HighIntentCompaniesCard
            items={analytics.highIntentCompanies?.data}
            state={chartState(analytics.highIntentCompanies)}
            errorMessage={chartError(analytics.highIntentCompanies)}
          />
          <SalesRepresentativePerformanceChart
            representatives={analytics.salesRepresentativePerformance?.data}
            state={chartState(analytics.salesRepresentativePerformance)}
            errorMessage={chartError(analytics.salesRepresentativePerformance)}
          />
        </div>
      </section>

      <section aria-labelledby="campaign-activity-title" className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Engagement</p>
          <h2 id="campaign-activity-title" className="mt-1 text-lg font-semibold tracking-tight text-ink-950">Campaigns and activity</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CampaignPerformanceCard
            items={analytics.campaignPerformance?.data}
            state={chartState(analytics.campaignPerformance)}
            errorMessage={chartError(analytics.campaignPerformance)}
          />
          <RecentActivityCard
            items={analytics.recentActivity?.data}
            state={chartState(analytics.recentActivity)}
            errorMessage={chartError(analytics.recentActivity)}
          />
        </div>
      </section>
    </section>
  )
}
