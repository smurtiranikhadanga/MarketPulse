import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { companiesApi, contactsApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY_FORM = {
  companyId: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  designation: '',
}

function formatDate(val) {
  if (!val) return '—'
  return new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function ConnectedContactsPage() {
  const { user } = useAuth()
  const canCreateOrEdit = [roles.ADMIN, roles.SALES_MANAGER, roles.SALES_REPRESENTATIVE].includes(user?.role)
  const canDelete = user?.role === roles.ADMIN

  const [contacts, setContacts] = useState([])
  const [companies, setCompanies] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 })
  const [search, setSearch] = useState('')
  const [companyIdFilter, setCompanyIdFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const loadContacts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await contactsApi.list({
        search: search.trim() || undefined,
        companyId: companyIdFilter || undefined,
        page,
        limit: 12,
      })
      setContacts(response.data?.contacts || [])
      setMeta(response.meta || { total: 0, page: 1, limit: 12, totalPages: 1 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load contacts.'))
    } finally {
      setLoading(false)
    }
  }, [search, companyIdFilter, page])

  useEffect(() => {
    loadContacts()
  }, [loadContacts])

  useEffect(() => {
    let active = true
    companiesApi
      .list({ limit: 100 })
      .then((res) => {
        if (active) setCompanies(res.data?.companies || [])
      })
      .catch(() => {
        if (active) setCompanies([])
      })
    return () => {
      active = false
    }
  }, [])

  const openCreate = () => {
    setEditingId(null)
    setForm({ ...EMPTY_FORM, companyId: companies[0]?._id || '' })
    setShowForm(true)
    setError('')
    setFeedback('')
  }

  const openEdit = (contact) => {
    setEditingId(contact._id)
    setForm({
      companyId: contact.companyId?._id || contact.companyId || '',
      firstName: contact.firstName || '',
      lastName: contact.lastName || '',
      email: contact.email || '',
      phone: contact.phone || '',
      designation: contact.designation || '',
    })
    setShowForm(true)
    setError('')
    setFeedback('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.companyId) {
      setError('Please select a company for this contact.')
      return
    }
    if (!form.firstName.trim()) {
      setError('First name is required.')
      return
    }
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      const payload = {
        companyId: form.companyId,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        designation: form.designation.trim() || undefined,
      }
      if (editingId) {
        await contactsApi.update(editingId, payload)
        setFeedback('Contact updated successfully.')
      } else {
        await contactsApi.create(payload)
        setFeedback('Contact created successfully.')
      }
      setShowForm(false)
      setEditingId(null)
      setForm(EMPTY_FORM)
      await loadContacts()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save contact.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (contactId) => {
    setError('')
    setFeedback('')
    try {
      await contactsApi.remove(contactId)
      setConfirmDeleteId(null)
      setFeedback('Contact deleted successfully.')
      await loadContacts()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete contact.'))
    }
  }

  const uniqueCompaniesOnPage = new Set(
    contacts.map((c) => c.companyId?._id || c.companyId).filter(Boolean),
  ).size

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Contacts</h1>
          <p className="mt-1 text-xs text-ink-500">
            Decision-makers and key stakeholders across your scoped target accounts.
          </p>
        </div>
        {canCreateOrEdit && (
          <button
            type="button"
            onClick={showForm ? () => setShowForm(false) : openCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-700"
          >
            {showForm ? 'Close Form' : '+ Add Contact'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Contacts</p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{meta.total}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Showing on Page</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{contacts.length}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Accounts Represented</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{uniqueCompaniesOnPage}</p>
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

      {showForm && canCreateOrEdit && (
        <form onSubmit={handleSubmit} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">
              {editingId ? 'Edit Contact' : 'Create New Contact'}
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
              Company *
              <select
                required
                value={form.companyId}
                onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              >
                <option value="">Select company...</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>{c.companyName}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              First Name *
              <input
                type="text"
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Last Name *
              <input
                type="text"
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Email
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Phone
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Designation
              <input
                type="text"
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                placeholder="e.g., Head of Operations"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingId ? 'Update Contact' : 'Create Contact'}
            </button>
          </div>
        </form>
      )}

      {/* Search & filter bar */}
      <div className="mp-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1)
              setSearch(e.target.value)
            }}
            placeholder="Search name, email, phone, designation..."
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600 sm:col-span-2"
          />
          <div className="flex gap-2">
            <select
              value={companyIdFilter}
              onChange={(e) => {
                setPage(1)
                setCompanyIdFilter(e.target.value)
              }}
              aria-label="Filter contacts by company"
              className="h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
            >
              <option value="">All Companies</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>{c.companyName}</option>
              ))}
            </select>
            {(search || companyIdFilter) && (
              <button
                type="button"
                onClick={() => {
                  setPage(1)
                  setSearch('')
                  setCompanyIdFilter('')
                }}
                className="h-9 shrink-0 rounded-lg border border-line px-3 text-xs font-medium text-ink-600 hover:bg-surface-50"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contacts table */}
      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading contacts...
          </div>
        ) : contacts.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">No contacts found</p>
            <p className="mt-1 text-xs text-ink-500">
              Adjust your search filters or add a new stakeholder contact.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">Company</th>
                  <th className="px-4 py-3 font-semibold">Email &amp; Phone</th>
                  <th className="px-4 py-3 font-semibold">Designation</th>
                  <th className="px-4 py-3 font-semibold">Added</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {contacts.map((ct) => {
                  const compId = ct.companyId?._id || ct.companyId
                  const compName = ct.companyId?.companyName || 'Unknown account'
                  return (
                    <tr key={ct._id} className="transition hover:bg-surface-50/80">
                      <td className="px-5 py-3.5 font-semibold text-ink-950">
                        {ct.firstName} {ct.lastName}
                      </td>
                      <td className="px-4 py-3.5">
                        {compId ? (
                          <Link to={`/companies/${compId}`} className="font-medium text-brand-600 hover:underline">
                            {compName}
                          </Link>
                        ) : (
                          <span className="text-ink-500">{compName}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-ink-800">{ct.email || '—'}</p>
                        {ct.phone && <p className="mt-0.5 text-[11px] text-ink-400">{ct.phone}</p>}
                      </td>
                      <td className="px-4 py-3.5 text-ink-700">{ct.designation || '—'}</td>
                      <td className="px-4 py-3.5 text-ink-500">{formatDate(ct.createdAt)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canCreateOrEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(ct)}
                              className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-400 hover:bg-brand-100"
                            >
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            confirmDeleteId === ct._id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDelete(ct._id)}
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
                                onClick={() => setConfirmDeleteId(ct._id)}
                                className="rounded-md border border-rose-600/35 px-2.5 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-100"
                              >
                                Delete
                              </button>
                            )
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
            <strong className="text-ink-900">{meta.totalPages}</strong> ({meta.total} contacts)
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
