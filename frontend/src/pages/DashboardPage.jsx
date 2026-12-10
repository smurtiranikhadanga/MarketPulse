import { Link } from 'react-router-dom'
import { LeadDistributionChart } from '../components/dashboard/LeadDistributionChart.jsx'
import { LeadTrendChart } from '../components/dashboard/LeadTrendChart.jsx'
import {
  CampaignPerformanceCard,
  RecentActivityCard,
  TopIndustriesCard,
} from '../components/dashboard/LowerInsightCards.jsx'
import { SalesRepresentativePerformanceChart } from '../components/dashboard/PerformanceCharts.jsx'

function getSourceState(source, fallbackState) {
  if (source?.state) return source.state
  if (Array.isArray(source?.data)) return source.data.length === 0 ? 'empty' : 'success'
  return fallbackState === 'success' ? 'unavailable' : fallbackState
}

function getSourceError(source, fallbackError) {
  return source?.errorMessage ?? fallbackError
}

function formatNumber(val) {
  if (!Number.isFinite(val)) return '—'
  return val.toLocaleString()
}

function formatTrend(trend) {
  if (!Number.isFinite(trend)) return null
  const positive = trend >= 0
  return {
    text: `${positive ? '+' : ''}${trend}%`,
    cls: positive ? 'text-emerald-600' : 'text-rose-600',
  }
}

function RadialGauge({ value, label, color = '#7c5dfa' }) {
  const safeVal = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (safeVal / 100) * circumference

  return (
    <div className="flex flex-col items-center">
      <div className="relative grid size-24 place-items-center">
        <svg viewBox="0 0 96 96" className="size-24 -rotate-90">
          <circle cx="48" cy="48" r={radius} fill="none" stroke="#27253a" strokeWidth="8" />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="absolute text-base font-bold text-ink-950">{safeVal}%</span>
      </div>
      <span className="mt-2 text-center text-[11px] font-medium text-ink-500">{label}</span>
    </div>
  )
}

function StackedMetricPairCard({ title, left, right, to }) {
  const leftTrend = formatTrend(left.trend)
  const rightTrend = formatTrend(right.trend)
  return (
    <article className="mp-card p-5">
      <header className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-ink-600">{title}</h3>
        {to && (
          <Link to={to} className="text-xs font-bold text-ink-400 hover:text-brand-400" aria-label={`Open ${title}`}>
            •••
          </Link>
        )}
      </header>
      <div className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <p className="text-[11px] font-medium text-ink-500">{left.label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-ink-950">{left.value}</p>
          {leftTrend && <p className={`mt-1 text-[11px] font-semibold ${leftTrend.cls}`}>{leftTrend.text} MoM</p>}
        </div>
        <div>
          <p className="text-[11px] font-medium text-ink-500">{right.label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-ink-950">{right.value}</p>
          {rightTrend && <p className={`mt-1 text-[11px] font-semibold ${rightTrend.cls}`}>{rightTrend.text} MoM</p>}
        </div>
      </div>
    </article>
  )
}

const BADGE_COLORS = ['bg-brand-600', 'bg-azure-600', 'bg-emerald-600', 'bg-amber-600']

export function DashboardPage({ analytics = {}, state, errorMessage, userRole }) {
  const m = analytics.metrics ?? {}
  const hasProvidedData = Object.values(m).some((metric) => metric?.value !== undefined)
    || Object.values(analytics).some((source) => Array.isArray(source?.data))
  const dashboardState = state ?? (hasProvidedData ? 'success' : 'unavailable')
  const chartState = (source) => getSourceState(source, dashboardState)
  const chartError = (source) => getSourceError(source, errorMessage)

  const canViewCampaigns = ['Admin', 'Marketing Manager'].includes(userRole)
  const canViewActivities = userRole !== 'Marketing Manager'
  const isMarketing = userRole === 'Marketing Manager'

  const totalCompaniesVal = m.totalCompanies?.value ?? 0
  const highIntentVal = m.highIntentAccounts?.value ?? 0
  const highIntentShare = totalCompaniesVal > 0 ? Math.round((highIntentVal / totalCompaniesVal) * 100) : 0
  const conversionRateVal = Math.round(m.conversionRate?.value ?? 0)

  const highIntentList = analytics.highIntentCompanies?.data ?? []
  const recentActivityList = analytics.recentActivity?.data ?? []

  return (
    <div className="space-y-5">
      {/* Main 12-col Dark Analytics Grid matching the second reference image */}
      <section aria-label="Core sales intelligence" className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left 8 cols: 2 charts + wide table */}
        <div className="space-y-5 xl:col-span-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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

          {/* Wide Account & Intent Intelligence Table */}
          <article className="mp-card overflow-hidden">
            <header className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="text-[15px] font-bold text-ink-950">High-Intent Accounts</h2>
              <Link to="/companies" className="text-xs font-semibold text-brand-400 hover:underline">
                View All →
              </Link>
            </header>
            {highIntentList.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-ink-500">
                No accounts have reached the High-Intent threshold (70–100) yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Account</th>
                      <th className="px-4 py-3 font-semibold">Intent Score</th>
                      <th className="px-4 py-3 font-semibold">Tier</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {highIntentList.map((acc, idx) => (
                      <tr key={acc.companyId} className="transition hover:bg-surface-50/70">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <span className={`grid size-7 shrink-0 place-items-center rounded-lg text-[10px] font-bold text-white ${BADGE_COLORS[idx % BADGE_COLORS.length]}`}>
                              {(acc.name || 'CO').slice(0, 2).toUpperCase()}
                            </span>
                            <span className="font-semibold text-ink-950">{acc.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-brand-400">{acc.intentScore} / 100</span>
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-100">
                              <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, acc.intentScore)}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                            High Intent
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          {!isMarketing ? (
                            <Link to={`/companies/${acc.companyId}`} className="font-semibold text-brand-400 hover:underline">
                              Inspect →
                            </Link>
                          ) : (
                            <span className="text-ink-400">Targeted</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>
        </div>

        {/* Right 4 cols: 3 stacked KPI pair cards + dual circular progress gauges */}
        <div className="space-y-4 xl:col-span-4">
          <StackedMetricPairCard
            title="Account & Contact Reach"
            to="/companies"
            left={{
              label: 'Total Companies',
              value: formatNumber(m.totalCompanies?.value),
              trend: m.totalCompanies?.trend,
            }}
            right={{
              label: isMarketing ? 'Converted Leads' : 'Total Contacts',
              value: formatNumber(isMarketing ? m.convertedLeads?.value : m.totalContacts?.value),
              trend: isMarketing ? undefined : m.totalContacts?.trend,
            }}
          />

          <StackedMetricPairCard
            title="Pipeline & Buyer Intent"
            to={isMarketing ? '/companies' : '/leads'}
            left={{
              label: 'Total Leads',
              value: formatNumber(m.totalLeads?.value),
              trend: m.totalLeads?.trend,
            }}
            right={{
              label: 'High-Intent Accounts',
              value: formatNumber(m.highIntentAccounts?.value),
              trend: m.highIntentAccounts?.trend,
            }}
          />

          <StackedMetricPairCard
            title="Campaigns & Revenue"
            to={canViewCampaigns ? '/campaigns' : '/analytics'}
            left={{
              label: 'Active Campaigns',
              value: formatNumber(m.activeCampaigns?.value),
            }}
            right={{
              label: isMarketing ? 'Conversion Rate' : 'Pipeline Revenue',
              value: isMarketing
                ? `${m.conversionRate?.value ?? 0}%`
                : Number.isFinite(m.revenuePipeline?.value)
                  ? `$${Number(m.revenuePipeline.value).toLocaleString()}`
                  : '—',
            }}
          />

          <article className="mp-card p-5">
            <h3 className="text-xs font-semibold text-ink-600">Conversion &amp; Intent Benchmarks</h3>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <RadialGauge value={conversionRateVal} label="Lead Conversion" color="#7c5dfa" />
              <RadialGauge value={highIntentShare} label="High-Intent Share" color="#967dff" />
            </div>
          </article>
        </div>
      </section>

      {/* Secondary Intelligence Row */}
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
          <SalesRepresentativePerformanceChart
            representatives={analytics.salesRepresentativePerformance?.data}
            state={chartState(analytics.salesRepresentativePerformance)}
            errorMessage={chartError(analytics.salesRepresentativePerformance)}
          />
        )}

        <RecentActivityCard
          items={recentActivityList}
          state={chartState(analytics.recentActivity)}
          errorMessage={chartError(analytics.recentActivity)}
          actionTo={canViewActivities ? '/activities' : '/campaigns'}
        />
      </section>
    </div>
  )
}
