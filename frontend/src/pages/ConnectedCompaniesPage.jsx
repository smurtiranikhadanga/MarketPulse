import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { companiesApi, usersApi } from '../api/services.js'
import { classifyIntentScore } from '../components/companies/intentScore.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY_FORM = {
  companyName: '',
  industry: '',
  website: '',
  location: '',
  companySize: '',
  status: 'Prospect',
  employeeCount: '',
  annualRevenue: '',
  assignedSalesRepId: '',
  description: '',
}

const STATUS_BADGE = {
  Prospect: 'bg-azure-100 text-azure-600 border-azure-600/35',
  Customer: 'bg-emerald-100 text-emerald-400 border-emerald-600/35',
  Inactive: 'bg-surface-100 text-ink-600 border-line',
}

function getIntentBadge(score) {
  const band = classifyIntentScore(Number(score ?? 0))
  if (band === 'High') {
    return { label: 'High Intent', cls: 'bg-emerald-100 text-emerald-400 border-emerald-600/35', bar: 'bg-emerald-1000' }
  }
  if (band === 'Medium') {
    return { label: 'Medium Intent', cls: 'bg-amber-100 text-amber-400 border-amber-600/35', bar: 'bg-amber-1000' }
  }
  return { label: 'Low Intent', cls: 'bg-surface-100 text-ink-600 border-line', bar: 'bg-slate-400' }
}

export function ConnectedCompaniesPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const isMarketing = user?.role === roles.MARKETING_MANAGER
  const canCreateOrEdit = user?.role === roles.ADMIN || user?.role === roles.SALES_MANAGER
  const canDelete = user?.role === roles.ADMIN
  const canViewDetails = user?.role !== roles.MARKETING_MANAGER

  const [companies, setCompanies] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 })
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    industry: '',
    location: '',
    companySize: '',
    status: '',
    intentClassification: '',
    sortBy: 'intentScore',
    sortOrder: 'desc',
  })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [salesReps, setSalesReps] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  useEffect(() => {
    const querySearch = searchParams.get('search') || ''
    setFilters((prev) => (prev.search === querySearch ? prev : { ...prev, search: querySearch }))
  }, [searchParams])

  const loadCompanies = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await companiesApi.list({
        search: filters.search.trim() || undefined,
        industry: filters.industry.trim() || undefined,
        location: filters.location.trim() || undefined,
        companySize: filters.companySize || undefined,
        status: filters.status || undefined,
        intentClassification: filters.intentClassification || undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        page,
        limit: 12,
      })
      setCompanies(response.data?.companies || [])
      setMeta(response.meta || { total: 0, page: 1, limit: 12, totalPages: 1 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load companies.'))
    } finally {
      setLoading(false)
    }
  }, [filters, page])

  useEffect(() => {
    loadCompanies()
  }, [loadCompanies])

  useEffect(() => {
    if (!canCreateOrEdit) return
    let active = true
    usersApi
      .list({ role: roles.SALES_REPRESENTATIVE, isActive: true, limit: 100 })
      .then((res) => {
        if (active) setSalesReps(res.data?.users || [])
      })
      .catch(() => {
        if (active) setSalesReps([])
      })
    return () => {
      active = false
    }
  }, [canCreateOrEdit])

  const handleFilterChange = (field, value) => {
    setPage(1)
    setFilters((prev) => ({ ...prev, [field]: value }))
    if (field === 'search') {
      const next = new URLSearchParams(searchParams)
      if (value.trim()) next.set('search', value)
      else next.delete('search')
      setSearchParams(next, { replace: true })
    }
  }

  const resetFilters = () => {
    setPage(1)
    setFilters({
      search: '',
      industry: '',
      location: '',
      companySize: '',
      status: '',
      intentClassification: '',
      sortBy: 'intentScore',
      sortOrder: 'desc',
    })
    setSearchParams({}, { replace: true })
  }

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
    setFeedback('')
    setError('')
  }

  const openEdit = (company) => {
    setEditingId(company._id)
    setForm({
      companyName: company.companyName || '',
      industry: company.industry || '',
      website: company.website || '',
      location: company.location || '',
      companySize: company.companySize || '',
      status: company.status || 'Prospect',
      employeeCount: company.employeeCount ?? '',
      annualRevenue: company.annualRevenue ?? '',
      assignedSalesRepId: company.assignedSalesRepId?._id || company.assignedSalesRepId || '',
      description: company.description || '',
    })
    setShowForm(true)
    setFeedback('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.companyName.trim()) {
      setError('Company name is required.')
      return
    }
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      const payload = {
        companyName: form.companyName.trim(),
        industry: form.industry.trim() || undefined,
        website: form.website.trim() || undefined,
        location: form.location.trim() || undefined,
        companySize: form.companySize || undefined,
        status: form.status,
        employeeCount: form.employeeCount === '' ? undefined : Number(form.employeeCount),
        annualRevenue: form.annualRevenue === '' ? undefined : Number(form.annualRevenue),
        assignedSalesRepId: form.assignedSalesRepId || null,
        description: form.description.trim() || undefined,
      }
      if (editingId) {
        await companiesApi.update(editingId, payload)
        setFeedback('Company updated successfully.')
      } else {
        await companiesApi.create(payload)
        setFeedback('Company created successfully.')
      }
      setShowForm(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
      await loadCompanies()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save company.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (companyId) => {
    setError('')
    setFeedback('')
    try {
      await companiesApi.remove(companyId)
      setConfirmDeleteId(null)
      setFeedback('Company deleted successfully.')
      await loadCompanies()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete company.'))
    }
  }

  const highIntentOnPage = companies.filter((c) => Number(c.intentScore ?? 0) >= 70).length
  const avgIntentOnPage = companies.length
    ? Math.round(companies.reduce((sum, c) => sum + Number(c.intentScore ?? 0), 0) / companies.length)
    : 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Companies</h1>
          <p className="mt-1 text-xs text-ink-500">
            {isMarketing
              ? 'Read-only minimal account directory for campaign audience selection.'
              : 'Target account intelligence, buyer intent classifications, and rep ownership.'}
          </p>
        </div>
        {canCreateOrEdit && (
          <button
            type="button"
            onClick={showForm ? () => setShowForm(false) : openCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-700"
          >
            {showForm ? 'Close Form' : '+ Add Company'}
          </button>
        )}
      </div>

      {/* Role-scoped summary strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Accounts</p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{meta.total}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">High-Intent (Page)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{highIntentOnPage}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Avg. Intent Score (Page)</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{avgIntentOnPage} / 100</p>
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

      {/* Create / Edit form */}
      {showForm && canCreateOrEdit && (
        <form onSubmit={handleSubmit} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">
              {editingId ? 'Edit Account Details' : 'Create New Account'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-ink-500 hover:text-ink-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Company Name *
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                placeholder="e.g., Shakti Jewellers Pvt Ltd"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Industry
              <input
                type="text"
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                placeholder="e.g., Jewellery Retail"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Location
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g., Mumbai"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Website
              <input
                type="text"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                placeholder="https://example.com"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Company Size
              <select
                value={form.companySize}
                onChange={(e) => setForm({ ...form, companySize: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              >
                <option value="">Unspecified</option>
                <option value="Small">Small</option>
                <option value="Medium">Medium</option>
                <option value="Large">Large</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Status
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              >
                <option value="Prospect">Prospect</option>
                <option value="Customer">Customer</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Employee Count
              <input
                type="number"
                min="0"
                value={form.employeeCount}
                onChange={(e) => setForm({ ...form, employeeCount: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Annual Revenue (USD)
              <input
                type="number"
                min="0"
                value={form.annualRevenue}
                onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Assigned Sales Rep
              <select
                value={form.assignedSalesRepId}
                onChange={(e) => setForm({ ...form, assignedSalesRepId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              >
                <option value="">Unassigned</option>
                {salesReps.map((rep) => (
                  <option key={rep._id} value={rep._id}>{rep.name}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-xs font-medium text-ink-700">
            Description
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full rounded-lg border border-line-strong bg-surface p-2.5 text-xs text-ink-950 outline-none focus:border-brand-600"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Company' : 'Create Company'}
            </button>
          </div>
        </form>
      )}

      {/* Filters toolbar */}
      <div className="mp-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          <input
            type="search"
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            placeholder="Search company, industry, location..."
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600 lg:col-span-2"
          />
          <input
            type="text"
            value={filters.industry}
            onChange={(e) => handleFilterChange('industry', e.target.value)}
            placeholder="Industry"
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
          />
          <select
            value={filters.companySize}
            onChange={(e) => handleFilterChange('companySize', e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
          >
            <option value="">All Sizes</option>
            <option value="Small">Small</option>
            <option value="Medium">Medium</option>
            <option value="Large">Large</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
          >
            <option value="">All Statuses</option>
            <option value="Prospect">Prospect</option>
            <option value="Customer">Customer</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select
            value={filters.intentClassification}
            onChange={(e) => handleFilterChange('intentClassification', e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
          >
            <option value="">All Intent Tiers</option>
            <option value="High Intent">High Intent (70–100)</option>
            <option value="Medium Intent">Medium Intent (40–69)</option>
            <option value="Low Intent">Low Intent (0–39)</option>
          </select>
          <div className="flex gap-1.5">
            <select
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(':')
                setPage(1)
                setFilters((prev) => ({ ...prev, sortBy, sortOrder }))
              }}
              aria-label="Sort companies"
              className="h-9 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink-950 outline-none focus:border-brand-600"
            >
              <option value="intentScore:desc">Intent: High → Low</option>
              <option value="intentScore:asc">Intent: Low → High</option>
              <option value="companyName:asc">Name: A → Z</option>
              <option value="createdAt:desc">Newest First</option>
              {!isMarketing && <option value="annualRevenue:desc">Revenue: High → Low</option>}
            </select>
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 shrink-0 rounded-lg border border-line px-2.5 text-xs font-medium text-ink-600 hover:bg-surface-50"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Unified enterprise table */}
      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading companies...
          </div>
        ) : companies.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">No matching companies found</p>
            <p className="mt-1 text-xs text-ink-500">
              Try adjusting your search or filter criteria, or add a new account if your role permits it.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Company</th>
                  <th className="px-4 py-3 font-semibold">Industry &amp; Location</th>
                  <th className="px-4 py-3 font-semibold">Size &amp; Status</th>
                  <th className="px-4 py-3 font-semibold">Intent Score</th>
                  {!isMarketing && <th className="px-4 py-3 font-semibold">Assigned Rep</th>}
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {companies.map((c) => {
                  const score = Number(c.intentScore ?? 0)
                  const intent = getIntentBadge(score)
                  const repName = c.assignedSalesRepId?.name || 'Unassigned'
                  return (
                    <tr key={c._id} className="transition hover:bg-surface-50/80">
                      <td className="px-5 py-3.5">
                        {canViewDetails ? (
                          <Link
                            to={`/companies/${c._id}`}
                            className="font-semibold text-ink-950 hover:text-brand-600"
                          >
                            {c.companyName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink-950">{c.companyName}</span>
                        )}
                        {!isMarketing && c.website && (
                          <p className="mt-0.5 truncate text-[11px] text-ink-500">{c.website}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink-800">{c.industry || 'Unspecified'}</p>
                        <p className="mt-0.5 text-[11px] text-ink-500">{c.location || 'No location'}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[c.status] || STATUS_BADGE.Prospect}`}>
                            {c.status || 'Prospect'}
                          </span>
                          {c.companySize && (
                            <span className="inline-flex rounded-full bg-surface-100 px-2 py-0.5 text-[11px] font-medium text-ink-600">
                              {c.companySize}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-20">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-ink-800">
                              <span>{score}</span>
                              <span className="text-ink-400">/100</span>
                            </div>
                            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-100">
                              <div
                                className={`h-full rounded-full ${intent.bar}`}
                                style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                              />
                            </div>
                          </div>
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${intent.cls}`}>
                            {c.intentClassification || intent.label}
                          </span>
                        </div>
                      </td>
                      {!isMarketing && (
                        <td className="px-4 py-3.5 text-ink-700">{repName}</td>
                      )}
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canViewDetails && (
                            <Link
                              to={`/companies/${c._id}`}
                              className="rounded-md border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-700 hover:bg-surface-50"
                            >
                              Details
                            </Link>
                          )}
                          {canCreateOrEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-400 hover:bg-brand-100"
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            confirmDeleteId === c._id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(c._id)}
                                  className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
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
                            )
                          )}
                          {!canViewDetails && !canCreateOrEdit && (
                            <span className="text-[11px] text-ink-400">Read-only</span>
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

        {/* Pagination footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-5 py-3 text-xs text-ink-500">
          <span>
            Showing page <strong className="text-ink-900">{meta.page}</strong> of{' '}
            <strong className="text-ink-900">{meta.totalPages}</strong> ({meta.total} accounts)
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
