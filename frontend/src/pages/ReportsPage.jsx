import { useCallback, useEffect, useState } from 'react'
import { getApiErrorMessage } from '../api/client.js'
import { analyticsApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

function formatCurrency(val) {
  if (val === undefined || val === null) return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)
}

function escapeCsv(value) {
  const str = String(value ?? '')
  if (/[",\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`
  }
  return str
}

export function ReportsPage() {
  const { user } = useAuth()
  const isMarketing = user?.role === roles.MARKETING_MANAGER

  const [report, setReport] = useState(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReport = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await analyticsApi.getReports({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      })
      setReport(data)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to generate executive report.'))
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => {
    loadReport()
  }, [loadReport])

  const handleExportCsv = () => {
    const accounts = report?.accountIntentReport || []
    if (accounts.length === 0) return

    const headers = isMarketing
      ? ['Company Name', 'Industry', 'Location', 'Size', 'Status', 'Intent Score', 'Classification']
      : ['Company Name', 'Industry', 'Location', 'Size', 'Status', 'Intent Score', 'Classification', 'Assigned Rep', 'Annual Revenue']

    const rows = accounts.map((a) => {
      const base = [
        a.companyName,
        a.industry || '',
        a.location || '',
        a.companySize || '',
        a.status || '',
        a.intentScore ?? 0,
        a.intentClassification || '',
      ]
      if (!isMarketing) {
        base.push(a.assignedSalesRepId?.name || 'Unassigned', a.annualRevenue ?? '')
      }
      return base.map(escapeCsv).join(',')
    })

    const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `marketpulse-intent-report-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const accounts = report?.accountIntentReport || []
  const pipeline = report?.leadPipelineSummary || []
  const campaigns = report?.campaignPerformanceReport || []
  const taskSummary = report?.taskSummary

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Reports &amp; Exports</h1>
          <p className="mt-1 text-xs text-ink-500">
            Role-scoped B2B account intent rankings, pipeline revenue summaries, and CSV exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Report start date"
            className="h-9 rounded-lg border border-line bg-white px-2.5 text-xs text-ink-800"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Report end date"
            className="h-9 rounded-lg border border-line bg-white px-2.5 text-xs text-ink-800"
          />
          <button
            type="button"
            disabled={accounts.length === 0}
            onClick={handleExportCsv}
            className="h-9 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 rounded-lg border border-line bg-white px-3.5 text-xs font-semibold text-ink-700 hover:bg-surface-50"
          >
            Print Report
          </button>
        </div>
      </div>

      <div className="mp-card flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-ink-600">
        <span>
          Scope Enforcement: <strong className="text-ink-950">{user?.role}</strong>
        </span>
        <span>
          {report?.generatedAt
            ? `Generated ${new Date(report.generatedAt).toLocaleString()}`
            : 'Live report'}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mp-card flex h-48 items-center justify-center text-xs text-ink-500">
          Compiling scoped report...
        </div>
      ) : (
        <>
          {/* Account Intent Report Table */}
          <article className="mp-card overflow-hidden">
            <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-sm font-bold text-ink-950">
                Account Intent Standing ({accounts.length})
              </h2>
            </header>
            {accounts.length === 0 ? (
              <p className="p-6 text-xs text-ink-500">No accounts available within your current role scope.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs">
                  <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Company</th>
                      <th className="px-4 py-3 font-semibold">Industry &amp; Location</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Intent Score</th>
                      <th className="px-4 py-3 font-semibold">Classification</th>
                      {!isMarketing && <th className="px-4 py-3 font-semibold">Sales Rep</th>}
                      {!isMarketing && <th className="px-5 py-3 text-right font-semibold">Annual Revenue</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {accounts.map((acc) => (
                      <tr key={acc._id} className="hover:bg-surface-50/70">
                        <td className="px-5 py-3 font-semibold text-ink-950">{acc.companyName}</td>
                        <td className="px-4 py-3 text-ink-600">
                          {acc.industry || '—'} · {acc.location || '—'}
                        </td>
                        <td className="px-4 py-3 text-ink-700">{acc.status}</td>
                        <td className="px-4 py-3 font-bold text-brand-600">{acc.intentScore ?? 0}</td>
                        <td className="px-4 py-3 text-ink-700">{acc.intentClassification}</td>
                        {!isMarketing && (
                          <td className="px-4 py-3 text-ink-600">{acc.assignedSalesRepId?.name || 'Unassigned'}</td>
                        )}
                        {!isMarketing && (
                          <td className="px-5 py-3 text-right font-medium text-ink-800">
                            {formatCurrency(acc.annualRevenue)}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </article>

          {/* Lead Pipeline & Task Summary or Campaign Performance */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {!isMarketing ? (
              <article className="mp-card overflow-hidden">
                <header className="border-b border-line px-5 py-3.5">
                  <h2 className="text-sm font-bold text-ink-950">Lead Pipeline Breakdown</h2>
                </header>
                {pipeline.length === 0 ? (
                  <p className="p-5 text-xs text-ink-500">No lead pipeline data available.</p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                      <tr>
                        <th className="px-5 py-2.5 font-semibold">Stage</th>
                        <th className="px-4 py-2.5 font-semibold">Count</th>
                        <th className="px-5 py-2.5 text-right font-semibold">Est. Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pipeline.map((row) => (
                        <tr key={row.status}>
                          <td className="px-5 py-2.5 font-semibold text-ink-900">{row.status}</td>
                          <td className="px-4 py-2.5 text-ink-700">{row.count}</td>
                          <td className="px-5 py-2.5 text-right font-semibold text-ink-950">
                            {formatCurrency(row.totalEstimatedValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </article>
            ) : (
              <article className="mp-card p-5">
                <h2 className="text-sm font-bold text-ink-950">Sales Pipeline Access Note</h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-500">
                  Per MarketPulse RBAC policy, individual sales CRM deals and contact revenue tables are scoped away from Marketing Manager reports. Campaign-attributed enquiry and conversion totals appear below.
                </p>
              </article>
            )}

            {taskSummary ? (
              <article className="mp-card p-5">
                <h2 className="text-sm font-bold text-ink-950">Follow-Up Task Compliance</h2>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-surface-50 p-3">
                    <p className="text-[11px] text-ink-500">Total</p>
                    <p className="mt-1 text-xl font-bold text-ink-950">{taskSummary.total}</p>
                  </div>
                  <div className="rounded-lg bg-amber-50 p-3">
                    <p className="text-[11px] text-amber-700">Pending / Active</p>
                    <p className="mt-1 text-xl font-bold text-amber-800">
                      {(taskSummary.pending ?? 0) + (taskSummary.inProgress ?? 0)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-rose-50 p-3">
                    <p className="text-[11px] text-rose-700">Derived Overdue</p>
                    <p className="mt-1 text-xl font-bold text-rose-700">{taskSummary.overdue}</p>
                  </div>
                  <div className="rounded-lg bg-emerald-50 p-3">
                    <p className="text-[11px] text-emerald-700">Completed</p>
                    <p className="mt-1 text-xl font-bold text-emerald-700">{taskSummary.completed}</p>
                  </div>
                </div>
              </article>
            ) : (
              <article className="mp-card overflow-hidden">
                <header className="border-b border-line px-5 py-3.5">
                  <h2 className="text-sm font-bold text-ink-950">Campaign Performance Summary</h2>
                </header>
                {campaigns.length === 0 ? (
                  <p className="p-5 text-xs text-ink-500">No campaign metrics available.</p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                      <tr>
                        <th className="px-5 py-2.5 font-semibold">Campaign</th>
                        <th className="px-4 py-2.5 font-semibold">Accounts</th>
                        <th className="px-4 py-2.5 font-semibold">Enquiries</th>
                        <th className="px-5 py-2.5 text-right font-semibold">Converted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {campaigns.map((c) => (
                        <tr key={c.id}>
                          <td className="px-5 py-2.5 font-semibold text-ink-900">{c.name}</td>
                          <td className="px-4 py-2.5 text-ink-700">{c.targetedCompanies}</td>
                          <td className="px-4 py-2.5 text-ink-700">{c.enquiries}</td>
                          <td className="px-5 py-2.5 text-right font-semibold text-emerald-700">
                            {c.convertedLeads} ({c.conversionRate}%)
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </article>
            )}
          </div>
        </>
      )}
    </div>
  )
}
