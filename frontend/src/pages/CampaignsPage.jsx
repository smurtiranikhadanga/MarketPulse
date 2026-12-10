import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { campaignsApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY_FORM = {
  campaignName: '',
  description: '',
  targetIndustry: '',
  targetLocation: '',
  minimumIntentScore: '',
  startDate: '',
  endDate: '',
  status: 'Draft',
  targetMetric: '',
  targetValue: '',
}

const STATUS_STYLE = {
  Draft: 'bg-surface-100 text-ink-600 border-line',
  Active: 'bg-emerald-100 text-emerald-400 border-emerald-600/35',
  Completed: 'bg-brand-50 text-brand-400 border-brand-200',
}

function formatDate(val) {
  if (!val) return '—'
  return new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function CampaignsPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const canManage = user?.role === roles.ADMIN || user?.role === roles.MARKETING_MANAGER

  const [campaigns, setCampaigns] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 })
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  useEffect(() => {
    const q = searchParams.get('search') || ''
    setSearch((prev) => (prev === q ? prev : q))
  }, [searchParams])

  const loadCampaigns = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await campaignsApi.list({
        status: statusFilter || undefined,
        page,
        limit: 12,
      })
      setCampaigns(response.data?.campaigns || [])
      setMeta(response.meta || { total: 0, page: 1, limit: 12, totalPages: 1 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load campaigns.'))
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page])

  useEffect(() => {
    loadCampaigns()
  }, [loadCampaigns])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
    setError('')
    setFeedback('')
  }

  const openEdit = (camp) => {
    setEditingId(camp._id)
    setForm({
      campaignName: camp.campaignName || '',
      description: camp.description || '',
      targetIndustry: camp.targetIndustry || '',
      targetLocation: camp.targetLocation || '',
      minimumIntentScore: camp.minimumIntentScore ?? '',
      startDate: camp.startDate ? String(camp.startDate).slice(0, 10) : '',
      endDate: camp.endDate ? String(camp.endDate).slice(0, 10) : '',
      status: camp.status || 'Draft',
      targetMetric: camp.targetMetric || '',
      targetValue: camp.targetValue ?? '',
    })
    setShowForm(true)
    setError('')
    setFeedback('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.campaignName.trim()) {
      setError('Campaign name is required.')
      return
    }
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      const payload = {
        campaignName: form.campaignName.trim(),
        description: form.description.trim() || undefined,
        targetIndustry: form.targetIndustry.trim() || undefined,
        targetLocation: form.targetLocation.trim() || undefined,
        minimumIntentScore: form.minimumIntentScore === '' ? null : Number(form.minimumIntentScore),
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        status: form.status,
      }
      if (form.targetMetric && form.targetValue !== '') {
        payload.targetMetric = form.targetMetric
        payload.targetValue = Number(form.targetValue)
      }
      if (editingId) {
        await campaignsApi.update(editingId, payload)
        setFeedback('Campaign updated successfully.')
      } else {
        await campaignsApi.create(payload)
        setFeedback('Campaign created successfully.')
      }
      setShowForm(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
      await loadCampaigns()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save campaign.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (campaignId) => {
    setError('')
    setFeedback('')
    try {
      await campaignsApi.remove(campaignId)
      setConfirmDeleteId(null)
      setFeedback('Campaign deleted successfully.')
      await loadCampaigns()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete campaign.'))
    }
  }

  const visibleCampaigns = search.trim()
    ? campaigns.filter((c) =>
        [c.campaignName, c.targetIndustry, c.targetLocation].some((v) =>
          String(v || '').toLowerCase().includes(search.trim().toLowerCase()),
        ),
      )
    : campaigns

  const activeCount = campaigns.filter((c) => c.status === 'Active').length
  const totalTargeted = campaigns.reduce((sum, c) => sum + Number(c.metrics?.targetedCompanies ?? 0), 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Campaigns</h1>
          <p className="mt-1 text-xs text-ink-500">
            Account-based targeting, selection criteria, and attribution-grounded performance.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={showForm ? () => setShowForm(false) : openCreate}
            className="inline-flex h-9 items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-brand-700"
          >
            {showForm ? 'Close Form' : '+ New Campaign'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Campaigns</p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{meta.total}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Active (Page)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Targeted Accounts (Page)</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{totalTargeted}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-600/35 bg-rose-100 px-4 py-3 text-xs font-medium text-rose-400">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl border border-emerald-600/35 bg-emerald-100 px-4 py-3 text-xs font-medium text-emerald-400">
          {feedback}
        </div>
      )}

      {showForm && canManage && (
        <form onSubmit={handleSubmit} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">
              {editingId ? 'Edit Campaign' : 'Create ABM Campaign'}
            </h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-ink-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Campaign Name *
              <input
                type="text"
                required
                value={form.campaignName}
                onChange={(e) => setForm({ ...form, campaignName: e.target.value })}
                placeholder="e.g., Q2 High-Intent Jewellery ERP"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Status
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Minimum Intent Score (0–100)
              <input
                type="number"
                min="0"
                max="100"
                value={form.minimumIntentScore}
                onChange={(e) => setForm({ ...form, minimumIntentScore: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Target Industry
              <input
                type="text"
                value={form.targetIndustry}
                onChange={(e) => setForm({ ...form, targetIndustry: e.target.value })}
                placeholder="e.g., Jewellery Retail"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Target Location
              <input
                type="text"
                value={form.targetLocation}
                onChange={(e) => setForm({ ...form, targetLocation: e.target.value })}
                placeholder="e.g., Mumbai"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-medium text-ink-700">
                Start Date
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-2 text-xs text-ink-950"
                />
              </label>
              <label className="block text-xs font-medium text-ink-700">
                End Date
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-2 text-xs text-ink-950"
                />
              </label>
            </div>
            <label className="block text-xs font-medium text-ink-700">
              Goal Metric
              <select
                value={form.targetMetric}
                onChange={(e) => setForm({ ...form, targetMetric: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                <option value="">None</option>
                <option value="targetedCompanies">Targeted Companies</option>
                <option value="enquiries">Attributed Enquiries</option>
                <option value="convertedLeads">Converted Leads</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Goal Target Value
              <input
                type="number"
                min="1"
                value={form.targetValue}
                onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
          </div>
          <label className="block text-xs font-medium text-ink-700">
            Description
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-line-strong bg-surface p-2.5 text-xs text-ink-950"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Campaign' : 'Create Campaign'}
            </button>
          </div>
        </form>
      )}

      <div className="mp-card flex flex-wrap items-center gap-3 p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => {
            const val = e.target.value
            setSearch(val)
            const next = new URLSearchParams(searchParams)
            if (val.trim()) next.set('search', val)
            else next.delete('search')
            setSearchParams(next, { replace: true })
          }}
          placeholder="Search campaign name, industry, location..."
          className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1)
            setStatusFilter(e.target.value)
          }}
          className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
        >
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading campaigns...
          </div>
        ) : visibleCampaigns.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">No campaigns found</p>
            <p className="mt-1 text-xs text-ink-500">
              Create your first ABM campaign to target accounts by industry, location, and intent score.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Campaign</th>
                  <th className="px-4 py-3 font-semibold">Targeting Criteria</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Metrics (Attributed)</th>
                  <th className="px-4 py-3 font-semibold">Dates</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visibleCampaigns.map((c) => {
                  const m = c.metrics || {}
                  return (
                    <tr key={c._id} className="transition hover:bg-surface-50/80">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/campaigns/${c._id}`}
                          className="font-semibold text-ink-950 hover:text-brand-600"
                        >
                          {c.campaignName}
                        </Link>
                        {c.description && (
                          <p className="mt-0.5 line-clamp-1 max-w-xs text-[11px] text-ink-500">{c.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-ink-600">
                        <p>{c.targetIndustry || 'Any industry'} · {c.targetLocation || 'Any location'}</p>
                        {c.minimumIntentScore !== undefined && (
                          <p className="mt-0.5 text-[11px] text-ink-400">Min intent: {c.minimumIntentScore}/100</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[c.status] || STATUS_STYLE.Draft}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-ink-900">
                          {m.targetedCompanies ?? 0} accounts · {m.enquiries ?? 0} enquiries
                        </p>
                        <p className="mt-0.5 text-[11px] text-emerald-600">
                          {m.convertedLeads ?? 0} converted ({m.conversionRate ?? 0}%)
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-ink-500">
                        {formatDate(c.startDate)} → {formatDate(c.endDate)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/campaigns/${c._id}`}
                            className="rounded-md border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-700 hover:bg-surface-50"
                          >
                            Audience
                          </Link>
                          {canManage && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(c)}
                                className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-400 hover:bg-brand-100"
                              >
                                Edit
                              </button>
                              {confirmDeleteId === c._id ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(c._id)}
                                    className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="rounded-md border border-line px-2 py-1 text-[11px] text-ink-600"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(c._id)}
                                  className="rounded-md border border-rose-600/35 px-2.5 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-100"
                                >
                                  Delete
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-5 py-3 text-xs text-ink-500">
          <span>
            Page <strong className="text-ink-900">{meta.page}</strong> of{' '}
            <strong className="text-ink-900">{meta.totalPages}</strong> ({meta.total} campaigns)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-surface-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= (meta.totalPages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-surface-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </footer>
      </article>
    </div>
  )
}
