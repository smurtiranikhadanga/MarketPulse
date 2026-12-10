import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

export function CampaignDetailsPage() {
  const { campaignId } = useParams()
  const { user } = useAuth()
  const canManage = ['Admin', 'Marketing Manager'].includes(user?.role)

  const [details, setDetails] = useState(null)
  const [allCompanies, setAllCompanies] = useState([])
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadDetails = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [detRes, compRes] = await Promise.all([
        apiClient.get(`/campaigns/${campaignId}`),
        canManage ? apiClient.get('/companies', { params: { limit: 100 } }) : Promise.resolve(null),
      ])
      setDetails(detRes.data?.data ?? null)
      if (compRes) {
        setAllCompanies(compRes.data?.data?.companies ?? [])
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load campaign details.'))
    } finally {
      setLoading(false)
    }
  }, [campaignId, canManage])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  async function handleStatusChange(nextStatus) {
    setMessage('')
    setError('')
    try {
      await apiClient.put(`/campaigns/${campaignId}`, { status: nextStatus })
      setMessage(`Campaign status updated to ${nextStatus}.`)
      await loadDetails()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update status.'))
    }
  }

  async function handleMatchCriteria() {
    setMessage('')
    setError('')
    try {
      const res = await apiClient.post(`/campaigns/${campaignId}/accounts`, { matchCriteria: true })
      setMessage(res.data?.message || 'Matched companies added.')
      await loadDetails()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to add matching companies.'))
    }
  }

  async function handleAddCompany(event) {
    event.preventDefault()
    if (!selectedCompanyId) return
    setMessage('')
    setError('')
    try {
      await apiClient.post(`/campaigns/${campaignId}/accounts`, { companyIds: [selectedCompanyId] })
      setSelectedCompanyId('')
      setMessage('Company added to campaign.')
      await loadDetails()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to add company.'))
    }
  }

  async function handleRemoveCompany(companyId) {
    setMessage('')
    setError('')
    try {
      await apiClient.delete(`/campaigns/${campaignId}/accounts/${companyId}`)
      setMessage('Company removed from campaign.')
      await loadDetails()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to remove company.'))
    }
  }

  if (loading) {
    return <div className="rounded-xl border border-line bg-white p-8 text-center text-sm text-ink-500">Loading campaign...</div>
  }

  if (error && !details) {
    return <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">{error}</div>
  }

  const { campaign, accounts = [], matchingCompanies = [], metrics = {} } = details || {}
  const existingIds = new Set(accounts.map((a) => String(a.companyId?._id || a.companyId)))
  const addableCompanies = allCompanies.filter((c) => !existingIds.has(String(c._id)))

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/campaigns" className="text-xs font-semibold text-brand-700 hover:underline">← All Campaigns</Link>
          <h1 className="mt-2 text-2xl font-bold text-ink-950">{campaign?.campaignName}</h1>
          <p className="mt-1 text-sm text-ink-500">{campaign?.description || 'No description provided.'}</p>
        </div>

        {canManage && campaign && (
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="camp-status" className="font-semibold text-ink-700">Status:</label>
            <select
              id="camp-status"
              value={campaign.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="h-9 rounded-lg border border-line-strong bg-white px-3 font-semibold"
            >
              <option value="Draft">Draft</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        )}
      </div>

      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">{message}</div>}
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</div>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ['Targeted Companies', metrics.targetedCompanies ?? 0],
          ['Targeted Contacts', metrics.targetedContacts ?? 0],
          ['Enquiries', metrics.enquiries ?? 0],
          ['Converted Leads', metrics.convertedLeads ?? 0],
          ['Conversion Rate', `${metrics.conversionRate ?? 0}%`],
        ].map(([label, val]) => (
          <div key={label} className="rounded-xl border border-line bg-white p-4 shadow-2xs">
            <p className="text-xs text-ink-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-ink-950">{val}</p>
          </div>
        ))}
      </div>

      {canManage && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-5 shadow-2xs">
          <div>
            <h2 className="text-sm font-bold text-ink-950">Audience Selection</h2>
            <p className="text-xs text-ink-500">
              Criteria: Industry={campaign?.targetIndustry || 'Any'} · Location={campaign?.targetLocation || 'Any'} · Min Intent={campaign?.minimumIntentScore ?? 0} ({matchingCompanies.length} match)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMatchCriteria}
              className="h-9 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Select Criteria Matches
            </button>

            <form onSubmit={handleAddCompany} className="flex items-center gap-2">
              <select
                aria-label="Add company manually"
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="h-9 rounded-lg border border-line-strong bg-white px-3 text-xs"
              >
                <option value="">Pick company...</option>
                {addableCompanies.map((c) => (
                  <option key={c._id} value={c._id}>{c.companyName} ({c.intentScore}/100)</option>
                ))}
              </select>
              <button type="submit" disabled={!selectedCompanyId} className="h-9 rounded-lg border border-line-strong px-3 text-xs font-semibold text-ink-700 hover:bg-slate-50 disabled:opacity-50">
                Add
              </button>
            </form>
          </div>
        </div>
      )}

      <article className="rounded-xl border border-line bg-white shadow-2xs">
        <header className="border-b border-line px-5 py-4">
          <h2 className="text-sm font-bold text-ink-950">Selected Target Companies ({accounts.length})</h2>
        </header>
        {accounts.length === 0 ? (
          <p className="p-6 text-xs text-ink-500">No companies selected for this campaign yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-line bg-slate-50 text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Company</th>
                  <th className="px-4 py-3 font-semibold">Industry</th>
                  <th className="px-4 py-3 font-semibold">Intent</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  {canManage && <th className="px-4 py-3 text-right font-semibold">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((row) => (
                  <tr key={row._id}>
                    <td className="px-4 py-3 font-semibold text-ink-950">
                      <Link to={`/companies/${row.companyId?._id}`} className="hover:text-brand-700">
                        {row.companyId?.companyName || 'Company'}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{row.companyId?.industry || '—'}</td>
                    <td className="px-4 py-3">{row.companyId?.intentScore ?? 0}/100 ({row.companyId?.intentClassification})</td>
                    <td className="px-4 py-3 capitalize">{row.selectionMethod}</td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => handleRemoveCompany(row.companyId?._id)} className="font-semibold text-rose-600 hover:underline">
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  )
}
