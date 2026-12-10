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

const primaryMetrics = [
  { key: 'totalCompanies', label: 'Total Companies', definition: 'Registered accounts', icon: 'companies', tone: 'purple', to: '/companies' },
  { key: 'totalContacts', label: 'Total Contacts', definition: 'Company contacts', icon: 'contacts', tone: 'blue', to: '/contacts' },
  { key: 'totalLeads', label: 'Total Leads', definition: 'Sales pipeline leads', icon: 'leads', tone: 'green', to: '/leads' },
  { key: 'highIntentAccounts', label: 'High-Intent Accounts', definition: 'Score 70–100', icon: 'intent', tone: 'orange', to: '/companies?intentClassification=High+Intent' },
]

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

export function DashboardPage({ analytics = {}, state, errorMessage, userRole }) {
  const metricValues = analytics.metrics ?? {}
  const hasProvidedData = Object.values(metricValues).some((metric) => metric?.value !== undefined)
    || Object.values(analytics).some((source) => Array.isArray(source?.data))
  const dashboardState = state ?? (hasProvidedData ? 'success' : 'unavailable')
  const chartState = (source) => getSourceState(source, dashboardState)
  const chartError = (source) => getSourceError(source, errorMessage)
  const canViewCampaigns = ['Admin', 'Marketing Manager'].includes(userRole)
  const canViewActivities = userRole !== 'Marketing Manager'

  return (
    <div className="space-y-6">
      <section aria-label="Key metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {primaryMetrics.map((metric) => {
          const source = metricValues[metric.key]
          const validValue = Number.isFinite(source?.value) && source.value >= 0
          const metricState = getMetricState(source, state, dashboardState)
          const invalidValue = source?.value !== undefined && !validValue
          const hiddenRouteForMarketing = userRole === 'Marketing Manager' && ['/contacts', '/leads'].includes(metric.to)

          return (
            <KpiCard
              key={metric.key}
              metric={hiddenRouteForMarketing ? { ...metric, to: undefined } : metric}
              value={validValue ? source.value : undefined}
              trend={source?.trend}
              sparkline={source?.sparkline}
              state={invalidValue && metricState !== 'loading' ? 'error' : metricState}
              errorMessage={source?.errorMessage ?? (invalidValue ? 'Invalid metric value.' : errorMessage)}
            />
          )
        })}
      </section>

      <section aria-label="Primary analytics" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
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
      </section>

      <section aria-label="Account and campaign insights" className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <TopIndustriesCard
          items={analytics.companiesByIndustry?.data}
          state={chartState(analytics.companiesByIndustry)}
          errorMessage={chartError(analytics.companiesByIndustry)}
        />

        {canViewCampaigns ? (
          <CampaignPerformanceCard
            items={analytics.campaignPerformance?.data}
            state={chartState(analytics.campaignPerformance)}
            errorMessage={chartError(analytics.campaignPerformance)}
          />
        ) : (
          <HighIntentCompaniesCard
            items={analytics.highIntentCompanies?.data}
            state={chartState(analytics.highIntentCompanies)}
            errorMessage={chartError(analytics.highIntentCompanies)}
          />
        )}

        <RecentActivityCard
          items={analytics.recentActivity?.data}
          state={chartState(analytics.recentActivity)}
          errorMessage={chartError(analytics.recentActivity)}
          actionTo={canViewActivities ? '/activities' : '/campaigns'}
        />
      </section>

      {userRole !== 'Marketing Manager' && (
        <section aria-label="Team performance and high intent" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {canViewCampaigns && (
            <HighIntentCompaniesCard
              items={analytics.highIntentCompanies?.data}
              state={chartState(analytics.highIntentCompanies)}
              errorMessage={chartError(analytics.highIntentCompanies)}
            />
          )}
          <div className={canViewCampaigns ? '' : 'lg:col-span-2'}>
            <SalesRepresentativePerformanceChart
              representatives={analytics.salesRepresentativePerformance?.data}
              state={chartState(analytics.salesRepresentativePerformance)}
              errorMessage={chartError(analytics.salesRepresentativePerformance)}
            />
          </div>
        </section>
      )}
    </div>
  )
}

export { dashboardStatusMeta }
