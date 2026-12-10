import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { analyticsApi } from '../api/services.js'
import { KpiCard } from '../components/dashboard/KpiCard.jsx'
import { LeadDistributionChart } from '../components/dashboard/LeadDistributionChart.jsx'
import { LeadTrendChart } from '../components/dashboard/LeadTrendChart.jsx'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const PRESETS = [
  { id: '7d', label: 'Last 7 days', days: 7 },
  { id: '30d', label: 'Last 30 days', days: 30 },
  { id: '90d', label: 'Last 90 days', days: 90 },
  { id: 'all', label: 'All time', days: null },
]

function isoDaysAgo(days) {
  if (!days) return ''
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

function formatCurrency(val) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val ?? 0)
}

export function AnalyticsPage() {
  const { user } = useAuth()
  const isMarketing = user?.role === roles.MARKETING_MANAGER
  const canViewCampaigns = user?.role === roles.ADMIN || user?.role === roles.MARKETING_MANAGER

  const [preset, setPreset] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await analyticsApi.getDashboard({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      })
      setAnalytics(data)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load analytics.'))
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  const applyPreset = (item) => {
    setPreset(item.id)
    if (item.days) {
      setStartDate(isoDaysAgo(item.days))
      setEndDate(new Date().toISOString().slice(0, 10))
    } else {
      setStartDate('')
      setEndDate('')
    }
  }

  const state = loading ? 'loading' : error ? 'error' : analytics ? 'success' : 'unavailable'
  const m = analytics?.metrics || {}
  const activityBreakdown = analytics?.activityBreakdown?.data || []
  const maxActivityCount = Math.max(1, ...activityBreakdown.map((a) => a.count || 0))
  const industries = analytics?.companiesByIndustry?.data || []
  const maxIndustryCount = Math.max(1, ...industries.map((i) => i.count || 0))
  const highIntent = analytics?.highIntentCompanies?.data || []
  const repPerf = analytics?.salesRepresentativePerformance?.data || []
  const campPerf = analytics?.campaignPerformance?.data || []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Analytics Workspace</h1>
          <p className="mt-1 text-xs text-ink-500">
            Live account intent velocity, engagement signal mix, pipeline conversion, and campaign attribution.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-line bg-white p-1">
            {PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyPreset(item)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  preset === item.id ? 'bg-brand-600 text-white' : 'text-ink-600 hover:bg-surface-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setPreset('custom')
              setStartDate(e.target.value)
            }}
            aria-label="Start date"
            className="h-9 rounded-lg border border-line bg-white px-2.5 text-xs text-ink-800"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setPreset('custom')
              setEndDate(e.target.value)
            }}
            aria-label="End date"
            className="h-9 rounded-lg border border-line bg-white px-2.5 text-xs text-ink-800"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          metric={{ label: 'Total Companies', icon: 'companies', tone: 'purple', to: '/companies' }}
          value={m.totalCompanies?.value}
          trend={m.totalCompanies?.trend}
          sparkline={m.totalCompanies?.sparkline}
          state={state}
        />
        <KpiCard
          metric={{ label: isMarketing ? 'Converted Rate' : 'Total Contacts', icon: isMarketing ? 'conversion' : 'contacts', tone: 'blue', to: isMarketing ? '/campaigns' : '/contacts' }}
          value={isMarketing ? `${m.conversionRate?.value ?? 0}%` : m.totalContacts?.value}
          trend={isMarketing ? undefined : m.totalContacts?.trend}
          sparkline={isMarketing ? undefined : m.totalContacts?.sparkline}
          state={state}
        />
        <KpiCard
          metric={{ label: 'Total Leads', icon: 'leads', tone: 'green', to: isMarketing ? undefined : '/leads' }}
          value={m.totalLeads?.value}
          trend={m.totalLeads?.trend}
          sparkline={m.totalLeads?.sparkline}
          state={state}
        />
        <KpiCard
          metric={{ label: 'High-Intent Accounts', icon: 'intent', tone: 'orange', to: '/companies' }}
          value={m.highIntentAccounts?.value}
          trend={m.highIntentAccounts?.trend}
          sparkline={m.highIntentAccounts?.sparkline}
          state={state}
        />
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          variant="secondary"
          metric={{ label: 'Active Campaigns', icon: 'campaigns', tone: 'purple', to: canViewCampaigns ? '/campaigns' : undefined }}
          value={m.activeCampaigns?.value}
          state={state}
        />
        <KpiCard
          variant="secondary"
          metric={{ label: 'Converted Leads', icon: 'converted', tone: 'green' }}
          value={m.convertedLeads?.value}
          state={state}
        />
        <KpiCard
          variant="secondary"
          metric={{ label: 'Conversion Rate', icon: 'conversion', tone: 'blue' }}
          value={m.conversionRate?.value !== undefined ? `${m.conversionRate.value}%` : undefined}
          state={state}
        />
        <KpiCard
          variant="secondary"
          metric={{ label: 'Pipeline Revenue', icon: 'pipeline', tone: 'orange' }}
          value={!isMarketing ? formatCurrency(m.revenuePipeline?.value) : 'Restricted'}
          state={state}
        />
      </div>

      {/* Primary Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <LeadTrendChart
            series={analytics?.monthlyLeadGeneration?.data}
            state={analytics?.monthlyLeadGeneration?.data?.length === 0 ? 'empty' : state}
            errorMessage={error}
          />
        </div>
        <div className="lg:col-span-5">
          <LeadDistributionChart
            distribution={analytics?.leadsByStatus?.data}
            state={analytics?.leadsByStatus?.data?.length === 0 ? 'empty' : state}
            errorMessage={error}
          />
        </div>
      </div>

      {/* Signal Mix & Industry Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <article className="mp-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-950">Buyer Signal Mix</h2>
            {!isMarketing && (
              <Link to="/activities" className="text-xs font-semibold text-brand-600 hover:underline">
                View Activities →
              </Link>
            )}
          </div>
          {activityBreakdown.length === 0 ? (
            <p className="mt-6 text-xs text-ink-500">No tracked activity signals in the selected scope.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {activityBreakdown.map((item) => (
                <div key={item.eventType} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink-800">{item.eventType}</span>
                    <span className="font-semibold text-ink-950">
                      {item.count} events · <span className="text-brand-600">+{item.points} pts</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${Math.round((item.count / maxActivityCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="mp-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-950">Top Account Industries</h2>
            <Link to="/companies" className="text-xs font-semibold text-brand-600 hover:underline">
              Explore Accounts →
            </Link>
          </div>
          {industries.length === 0 ? (
            <p className="mt-6 text-xs text-ink-500">No company industry data available.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {industries.slice(0, 6).map((ind) => (
                <div key={ind.industry} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink-800">{ind.industry}</span>
                    <span className="font-semibold text-ink-950">{ind.count} accounts</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.round((ind.count / maxIndustryCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      {/* High Intent & Leaderboard / Campaigns */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <article className="mp-card p-5">
          <h2 className="text-sm font-bold text-ink-950">High-Intent Accounts (70–100)</h2>
          {highIntent.length === 0 ? (
            <p className="mt-4 text-xs text-ink-500">No accounts have reached High Intent threshold yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {highIntent.map((acc) => (
                <div key={acc.companyId} className="flex items-center justify-between py-2.5 text-xs">
                  {!isMarketing ? (
                    <Link to={`/companies/${acc.companyId}`} className="font-semibold text-ink-950 hover:text-brand-600">
                      {acc.name}
                    </Link>
                  ) : (
                    <span className="font-semibold text-ink-950">{acc.name}</span>
                  )}
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                    {acc.intentScore} / 100
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>

        {canViewCampaigns ? (
          <article className="mp-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink-950">Campaign Attribution Summary</h2>
              <Link to="/campaigns" className="text-xs font-semibold text-brand-600 hover:underline">
                Manage →
              </Link>
            </div>
            {campPerf.length === 0 ? (
              <p className="mt-4 text-xs text-ink-500">No campaigns created yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {campPerf.map((c) => (
                  <div key={c.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <Link to={`/campaigns/${c.id}`} className="font-semibold text-ink-950 hover:text-brand-600">
                        {c.name}
                      </Link>
                      <p className="text-[11px] text-ink-500">
                        {c.targetedCompanies} accounts · {c.enquiries} enquiries
                      </p>
                    </div>
                    <span className="font-bold text-brand-600">{c.conversionRate}% conv</span>
                  </div>
                ))}
              </div>
            )}
          </article>
        ) : (
          <article className="mp-card p-5">
            <h2 className="text-sm font-bold text-ink-950">Sales Representative Performance</h2>
            {repPerf.length === 0 ? (
              <p className="mt-4 text-xs text-ink-500">No assigned representative lead performance data yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {repPerf.map((rep) => (
                  <div key={rep.representativeId} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="font-semibold text-ink-950">{rep.name}</span>
                    <span className="text-ink-600">
                      <strong className="text-ink-950">{rep.assignedLeads}</strong> leads ·{' '}
                      <strong className="text-emerald-600">{rep.convertedLeads}</strong> converted
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>
        )}
      </div>
    </div>
  )
}
