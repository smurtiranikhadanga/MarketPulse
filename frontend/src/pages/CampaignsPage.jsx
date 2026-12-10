import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

export function CampaignsPage() {
  const { user } = useAuth()
  const canManage = ['Admin', 'Marketing Manager'].includes(user?.role)

  const [campaigns, setCampaigns] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    campaignName: '',
    description: '',
    targetIndustry: 'Jewellery',
    targetLocation: '',
    minimumIntentScore: '',
    status: 'Draft',
    startDate: '',
    endDate: '',
    targetMetric: '',
    targetValue: '',
  })

  const loadCampaigns = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiClient.get('/campaigns', {
        params: {
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      setCampaigns(res.data?.data?.campaigns ?? [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load campaigns.'))
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    loadCampaigns()
  }, [loadCampaigns])

  async function handleCreate(event) {
    event.preventDefault()
    setError('')
    try {
      await apiClient.post('/campaigns', {
        ...form,
        minimumIntentScore: form.minimumIntentScore === '' ? undefined : Number(form.minimumIntentScore),
        targetMetric: form.targetMetric || undefined,
        targetValue: form.targetValue === '' ? undefined : Number(form.targetValue),
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
      })
      setShowCreate(false)
      setForm({
        campaignName: '',
        description: '',
        targetIndustry: 'Jewellery',
        targetLocation: '',
        minimumIntentScore: '',
        status: 'Draft',
        startDate: '',
        endDate: '',
        targetMetric: '',
        targetValue: '',
      })
      await loadCampaigns()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create campaign.'))
    }
  }

  async function handleDelete(campaign) {
    if (!window.confirm(`Delete campaign "${campaign.campaignName}"?`)) return
    try {
      await apiClient.delete(`/campaigns/${campaign._id}`)
      await loadCampaigns()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete campaign.'))
    }
  }

  return (
    <section aria-labelledby="campaigns-title" className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Marketing / ABM</p>
          <h1 id="campaigns-title" className="mt-1 text-2xl font-bold tracking-tight text-ink-950">Campaigns</h1>
          <p className="mt-1 text-sm text-ink-500">Create targeted account campaigns and track attributed enquiries and conversions.</p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700"
          >
            {showCreate ? 'Close' : '+ New Campaign'}
          </button>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-2xs">
        <input
          type="search"
          aria-label="Search campaigns"
          placeholder="Search campaign name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 min-w-[200px] flex-1 rounded-lg border border-line-strong px-3 text-sm"
        />
        <select
          aria-label="Filter by campaign status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-line-strong bg-white px-3 text-xs font-medium"
        >
          <option value="">All statuses</option>
          <option value="Draft">Draft</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {showCreate && canManage && (
        <form onSubmit={handleCreate} className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-2xs">
          <h2 className="text-base font-bold text-ink-950">Create Marketing Campaign</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Campaign Name *
              <input required value={form.campaignName} onChange={(e) => setForm({ ...form, campaignName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Status
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Target Industry
              <input value={form.targetIndustry} onChange={(e) => setForm({ ...form, targetIndustry: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Target Location
              <input value={form.targetLocation} onChange={(e) => setForm({ ...form, targetLocation: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Minimum Intent Score (0–100)
              <input type="number" min="0" max="100" value={form.minimumIntentScore} onChange={(e) => setForm({ ...form, minimumIntentScore: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Start Date
              <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              End Date
              <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Target Metric (optional)
              <select value={form.targetMetric} onChange={(e) => setForm({ ...form, targetMetric: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">None</option>
                <option value="targetedCompanies">Targeted Companies</option>
                <option value="enquiries">Enquiries</option>
                <option value="convertedLeads">Converted Leads</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Target Value
              <input type="number" min="1" value={form.targetValue} onChange={(e) => setForm({ ...form, targetValue: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
          </div>
          <label className="block text-xs font-medium text-ink-700">
            Description
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border border-line-strong p-2.5 text-sm" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
              Create Campaign
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-xl border border-line bg-white p-8 text-center text-sm text-ink-500">Loading campaigns...</div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-white p-8 text-center text-sm text-ink-500">
          No campaigns found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {campaigns.map((camp) => (
            <article key={camp._id} className="flex flex-col justify-between rounded-xl border border-line bg-white p-5 shadow-2xs">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold text-ink-950">{camp.campaignName}</h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    camp.status === 'Active'
                      ? 'bg-emerald-100 text-emerald-700'
                      : camp.status === 'Completed'
                        ? 'bg-brand-100 text-brand-700'
                        : 'bg-slate-100 text-ink-700'
                  }`}>
                    {camp.status}
                  </span>
                </div>
                {camp.description && <p className="mt-2 line-clamp-2 text-xs text-ink-500">{camp.description}</p>}

                <dl className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs">
                  <div>
                    <dt className="text-ink-500">Companies</dt>
                    <dd className="font-bold text-ink-950">{camp.metrics?.targetedCompanies ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-500">Targeted Contacts</dt>
                    <dd className="font-bold text-ink-950">{camp.metrics?.targetedContacts ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-500">Enquiries</dt>
                    <dd className="font-bold text-ink-950">{camp.metrics?.enquiries ?? 0}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-500">Converted</dt>
                    <dd className="font-bold text-ink-950">{camp.metrics?.convertedLeads ?? 0} ({camp.metrics?.conversionRate ?? 0}%)</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <Link to={`/campaigns/${camp._id}`} className="font-semibold text-brand-700 hover:underline">
                  Manage &amp; Analytics →
                </Link>
                {canManage && (
                  <button type="button" onClick={() => handleDelete(camp)} className="font-semibold text-rose-600 hover:underline">
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
