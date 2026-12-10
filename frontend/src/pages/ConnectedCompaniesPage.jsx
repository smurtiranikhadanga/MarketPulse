import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { CompaniesPage } from './CompaniesPage.jsx'

function toCompanyViewRecord(c) {
  return {
    companyId: c._id,
    name: c.companyName,
    ...(c.industry ? { industry: c.industry } : {}),
    ...(c.companySize ? { companySize: c.companySize } : {}),
    ...(c.location ? { location: c.location } : {}),
    ...(c.website ? { website: c.website } : {}),
    ...(c.description ? { description: c.description } : {}),
  }
}

export function ConnectedCompaniesPage() {
  const { user } = useAuth()
  const canCreateOrEdit = ['Admin', 'Sales Manager'].includes(user?.role)
  const canDelete = user?.role === 'Admin'

  const [rawCompanies, setRawCompanies] = useState([])
  const [salesReps, setSalesReps] = useState([])
  const [state, setState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [sortBy, setSortBy] = useState('createdAt')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 })

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    companyName: '',
    industry: 'Jewellery',
    location: '',
    website: '',
    companySize: 'Medium',
    status: 'Prospect',
    employeeCount: '',
    annualRevenue: '',
    assignedSalesRepId: '',
    description: '',
  })
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  const loadCompanies = useCallback(async () => {
    setState('loading')
    setErrorMessage('')
    try {
      const [compRes, usersRes] = await Promise.allSettled([
        apiClient.get('/companies', { params: { sortBy, sortOrder: 'desc', page, limit: 20 } }),
        canCreateOrEdit ? apiClient.get('/users') : Promise.resolve(null),
      ])

      if (compRes.status === 'fulfilled') {
        const list = compRes.value.data?.data?.companies ?? []
        setRawCompanies(list)
        setMeta(compRes.value.data?.meta ?? { total: list.length, totalPages: 1 })
        setState(list.length === 0 ? 'empty' : 'success')
      } else {
        setState('error')
        setErrorMessage(getApiErrorMessage(compRes.reason, 'Could not load companies.'))
      }

      if (usersRes.status === 'fulfilled' && usersRes.value) {
        const reps = (usersRes.value.data?.data?.users ?? []).filter((u) => u.role === 'Sales Representative' && u.isActive)
        setSalesReps(reps)
      }
    } catch (err) {
      setState('error')
      setErrorMessage(getApiErrorMessage(err, 'Could not load companies.'))
    }
  }, [sortBy, page, canCreateOrEdit])

  useEffect(() => {
    loadCompanies()
  }, [loadCompanies])

  function openCreate() {
    setEditingId(null)
    setForm({
      companyName: '',
      industry: 'Jewellery',
      location: '',
      website: '',
      companySize: 'Medium',
      status: 'Prospect',
      employeeCount: '',
      annualRevenue: '',
      assignedSalesRepId: '',
      description: '',
    })
    setShowForm(true)
    setFeedback({ type: '', text: '' })
  }

  function openEdit(company) {
    setEditingId(company._id)
    setForm({
      companyName: company.companyName || '',
      industry: company.industry || '',
      location: company.location || '',
      website: company.website || '',
      companySize: company.companySize || '',
      status: company.status || 'Prospect',
      employeeCount: company.employeeCount ?? '',
      annualRevenue: company.annualRevenue ?? '',
      assignedSalesRepId: company.assignedSalesRepId?._id || company.assignedSalesRepId || '',
      description: company.description || '',
    })
    setShowForm(true)
    setFeedback({ type: '', text: '' })
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    setFeedback({ type: '', text: '' })
    try {
      const payload = {
        ...form,
        employeeCount: form.employeeCount === '' ? undefined : Number(form.employeeCount),
        annualRevenue: form.annualRevenue === '' ? undefined : Number(form.annualRevenue),
        assignedSalesRepId: form.assignedSalesRepId || null,
      }
      if (editingId) {
        await apiClient.put(`/companies/${editingId}`, payload)
        setFeedback({ type: 'success', text: 'Company updated successfully.' })
      } else {
        await apiClient.post('/companies', payload)
        setFeedback({ type: 'success', text: 'Company created successfully.' })
      }
      setShowForm(false)
      await loadCompanies()
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to save company.') })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(company) {
    if (!window.confirm(`Delete "${company.companyName}"? Companies with linked records cannot be deleted.`)) return
    setFeedback({ type: '', text: '' })
    try {
      await apiClient.delete(`/companies/${company._id}`)
      setFeedback({ type: 'success', text: 'Company deleted.' })
      await loadCompanies()
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to delete company.') })
    }
  }

  const viewCompanies = rawCompanies.map(toCompanyViewRecord)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="company-sort" className="font-semibold text-ink-700">Server sort:</label>
          <select
            id="company-sort"
            value={sortBy}
            onChange={(e) => { setSortBy(e.target.value); setPage(1) }}
            className="h-8 rounded-lg border border-line-strong bg-white px-2.5 text-ink-950"
          >
            <option value="createdAt">Newest</option>
            <option value="intentScore">Highest Intent Score</option>
            <option value="annualRevenue">Highest Revenue</option>
          </select>
        </div>

        {canCreateOrEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="h-9 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700"
          >
            + Add Company
          </button>
        )}
      </div>

      {feedback.text && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink-950">{editingId ? 'Edit Company' : 'New Company'}</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs font-semibold text-ink-500 hover:text-ink-950">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Company Name *
              <input
                required
                value={form.companyName}
                onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Industry
              <input
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Location
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Website
              <input
                type="url"
                placeholder="https://..."
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Company Size
              <select
                value={form.companySize}
                onChange={(e) => setForm({ ...form, companySize: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm text-ink-950"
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
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm text-ink-950"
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
                className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Annual Revenue
              <input
                type="number"
                min="0"
                value={form.annualRevenue}
                onChange={(e) => setForm({ ...form, annualRevenue: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Assigned Sales Rep
              <select
                value={form.assignedSalesRepId}
                onChange={(e) => setForm({ ...form, assignedSalesRepId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm text-ink-950"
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
              className="mt-1 w-full rounded-lg border border-line-strong p-2.5 text-sm text-ink-950"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
              {saving ? 'Saving...' : editingId ? 'Update Company' : 'Create Company'}
            </button>
          </div>
        </form>
      )}

      <CompaniesPage companies={viewCompanies} state={state} errorMessage={errorMessage} />

      {rawCompanies.length > 0 && (
        <article className="rounded-xl border border-line bg-white shadow-2xs">
          <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-sm font-bold text-ink-950">Intent Scores, Ownership &amp; Account Actions</h2>
            <span className="text-xs text-ink-500">Page {page} of {meta.totalPages} ({meta.total} total)</span>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-line bg-slate-50 text-ink-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Company</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Intent Score</th>
                  <th className="px-4 py-3 font-semibold">Assigned Rep</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rawCompanies.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-ink-950">
                      <Link to={`/companies/${c._id}`} className="hover:text-brand-700">{c.companyName}</Link>
                    </td>
                    <td className="px-4 py-3">{c.status}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${
                        c.intentScore >= 70
                          ? 'bg-emerald-100 text-emerald-700'
                          : c.intentScore >= 40
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-ink-700'
                      }`}>
                        {c.intentScore}/100 · {c.intentClassification}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-ink-700">{c.assignedSalesRepId?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link to={`/companies/${c._id}`} className="font-semibold text-brand-700 hover:underline">Details</Link>
                        {canCreateOrEdit && (
                          <button type="button" onClick={() => openEdit(c)} className="font-semibold text-ink-700 hover:text-brand-700">
                            Edit
                          </button>
                        )}
                        {canDelete && (
                          <button type="button" onClick={() => handleDelete(c)} className="font-semibold text-rose-600 hover:underline">
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meta.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3 text-xs">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-line px-3 py-1 disabled:opacity-50">
                Previous
              </button>
              <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-line px-3 py-1 disabled:opacity-50">
                Next
              </button>
            </div>
          )}
        </article>
      )}
    </div>
  )
}
