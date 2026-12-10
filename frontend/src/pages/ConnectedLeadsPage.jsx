import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { campaignsApi, companiesApi, contactsApi, leadsApi, usersApi } from '../api/services.js'
import { leadStatuses } from '../components/leads/leadData.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const EMPTY_FORM = {
  companyId: '',
  contactId: '',
  campaignId: '',
  assignedToUserId: '',
  status: 'New',
  estimatedValue: '',
  followUpAt: '',
  note: '',
}

const STAGE_STYLE = {
  New: 'bg-brand-50 text-brand-400 border-brand-200',
  Contacted: 'bg-azure-100 text-azure-600 border-azure-600/35',
  Qualified: 'bg-emerald-100 text-emerald-400 border-emerald-600/35',
  Proposal: 'bg-amber-100 text-amber-400 border-amber-600/35',
  Negotiation: 'bg-amber-100 text-amber-400 border-amber-600/35',
  Converted: 'bg-emerald-100 text-emerald-300 border-emerald-300',
  Lost: 'bg-surface-100 text-ink-600 border-line',
}

function formatCurrency(val) {
  if (val === undefined || val === null || val === '') return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)
}

function formatDate(val) {
  if (!val) return '—'
  return new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function ConnectedLeadsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === roles.ADMIN
  const canAssignRep = user?.role === roles.ADMIN || user?.role === roles.SALES_MANAGER
  const canCreateOrEdit = [roles.ADMIN, roles.SALES_MANAGER, roles.SALES_REPRESENTATIVE].includes(user?.role)

  const [leads, setLeads] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 })
  const [statusFilter, setStatusFilter] = useState('')
  const [companyFilter, setCompanyFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [companies, setCompanies] = useState([])
  const [contacts, setContacts] = useState([])
  const [salesReps, setSalesReps] = useState([])
  const [campaigns, setCampaigns] = useState([])

  const [showForm, setShowForm] = useState(false)
  const [editingLeadId, setEditingLeadId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  const [activeNotesLeadId, setActiveNotesLeadId] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [addingNote, setAddingNote] = useState(false)

  const loadLeads = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await leadsApi.list({
        status: statusFilter || undefined,
        companyId: companyFilter || undefined,
        page,
        limit: 12,
      })
      setLeads(response.data?.leads || [])
      setMeta(response.meta || { total: 0, page: 1, limit: 12, totalPages: 1 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load leads.'))
    } finally {
      setLoading(false)
    }
  }, [statusFilter, companyFilter, page])

  useEffect(() => {
    loadLeads()
  }, [loadLeads])

  useEffect(() => {
    let active = true
    const reqs = [
      companiesApi.list({ limit: 100 }).catch(() => ({ data: { companies: [] } })),
      contactsApi.list({ limit: 100 }).catch(() => ({ data: { contacts: [] } })),
      canAssignRep
        ? usersApi.list({ role: roles.SALES_REPRESENTATIVE, isActive: true, limit: 100 }).catch(() => ({ data: { users: [] } }))
        : Promise.resolve({ data: { users: [] } }),
      isAdmin
        ? campaignsApi.list({ limit: 100 }).catch(() => ({ data: { campaigns: [] } }))
        : Promise.resolve({ data: { campaigns: [] } }),
    ]
    Promise.all(reqs).then(([compRes, ctRes, userRes, campRes]) => {
      if (!active) return
      setCompanies(compRes.data?.companies || [])
      setContacts(ctRes.data?.contacts || [])
      setSalesReps(userRes.data?.users || [])
      setCampaigns(campRes.data?.campaigns || [])
    })
    return () => {
      active = false
    }
  }, [canAssignRep, isAdmin])

  const companyContacts = useMemo(() => {
    if (!form.companyId) return contacts
    return contacts.filter((c) => String(c.companyId?._id || c.companyId) === String(form.companyId))
  }, [contacts, form.companyId])

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return leads
    return leads.filter((l) => {
      const companyName = l.companyId?.companyName || ''
      const contactName = l.contactId ? `${l.contactId.firstName} ${l.contactId.lastName}` : ''
      const ownerName = l.assignedToUserId?.name || ''
      return [companyName, contactName, ownerName, l.status].some((v) =>
        String(v).toLowerCase().includes(q),
      )
    })
  }, [leads, search])

  const openCreate = () => {
    setEditingLeadId(null)
    setForm({
      ...EMPTY_FORM,
      companyId: companies[0]?._id || '',
      assignedToUserId: user?.role === roles.SALES_REPRESENTATIVE ? user._id : '',
    })
    setShowForm(true)
    setError('')
    setFeedback('')
  }

  const openEdit = (lead) => {
    setEditingLeadId(lead._id)
    setForm({
      companyId: lead.companyId?._id || lead.companyId || '',
      contactId: lead.contactId?._id || lead.contactId || '',
      campaignId: lead.campaignId?._id || lead.campaignId || '',
      assignedToUserId: lead.assignedToUserId?._id || lead.assignedToUserId || '',
      status: lead.status || 'New',
      estimatedValue: lead.estimatedValue ?? '',
      followUpAt: lead.followUpAt ? String(lead.followUpAt).slice(0, 10) : '',
      note: '',
    })
    setShowForm(true)
    setError('')
    setFeedback('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.companyId) {
      setError('Company is required.')
      return
    }
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      const payload = {
        status: form.status,
        estimatedValue: form.estimatedValue === '' ? undefined : Number(form.estimatedValue),
        followUpAt: form.followUpAt || null,
      }
      if (!editingLeadId) {
        payload.companyId = form.companyId
        if (form.contactId) payload.contactId = form.contactId
        if (form.campaignId && isAdmin) payload.campaignId = form.campaignId
        if (canAssignRep && form.assignedToUserId) payload.assignedToUserId = form.assignedToUserId
        if (form.note.trim()) payload.note = form.note.trim()
        await leadsApi.create(payload)
        setFeedback('Lead created successfully.')
      } else {
        if (canAssignRep) payload.assignedToUserId = form.assignedToUserId || null
        if (isAdmin) payload.campaignId = form.campaignId || null
        await leadsApi.update(editingLeadId, payload)
        setFeedback('Lead updated successfully.')
      }
      setShowForm(false)
      setEditingLeadId(null)
      setForm(EMPTY_FORM)
      await loadLeads()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to save lead.'))
    } finally {
      setSaving(false)
    }
  }

  const handleInlineStageChange = async (leadId, nextStatus) => {
    setError('')
    setFeedback('')
    try {
      await leadsApi.update(leadId, { status: nextStatus })
      setFeedback(`Lead status updated to ${nextStatus}.`)
      await loadLeads()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update lead stage.'))
    }
  }

  const handleAddNote = async (e) => {
    e.preventDefault()
    if (!activeNotesLeadId || !noteDraft.trim()) return
    setAddingNote(true)
    setError('')
    try {
      await leadsApi.addNote(activeNotesLeadId, noteDraft.trim())
      setNoteDraft('')
      setFeedback('Interaction note added.')
      await loadLeads()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to add lead note.'))
    } finally {
      setAddingNote(false)
    }
  }

  const totalPipelineValue = leads.reduce((sum, l) => sum + Number(l.estimatedValue ?? 0), 0)
  const convertedCount = leads.filter((l) => l.status === 'Converted').length
  const activeNotesLead = leads.find((l) => l._id === activeNotesLeadId) || null

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Leads Pipeline</h1>
          <p className="mt-1 text-xs text-ink-500">
            Track qualified buyer opportunities, deal estimates, assignments, and interaction notes.
          </p>
        </div>
        {canCreateOrEdit && (
          <button
            type="button"
            onClick={showForm ? () => setShowForm(false) : openCreate}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-brand-700"
          >
            {showForm ? 'Close Form' : '+ Create Lead'}
          </button>
        )}
      </div>

      {/* Pipeline metrics strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Leads</p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{meta.total}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Page Pipeline Value</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{formatCurrency(totalPipelineValue)}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Converted (Page)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{convertedCount}</p>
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

      {/* Create / Edit Lead Form */}
      {showForm && canCreateOrEdit && (
        <form onSubmit={handleSubmit} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">
              {editingLeadId ? 'Update Lead' : 'Create New Lead'}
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
                disabled={Boolean(editingLeadId)}
                value={form.companyId}
                onChange={(e) => setForm({ ...form, companyId: e.target.value, contactId: '' })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 disabled:bg-surface-50"
              >
                <option value="">Select company...</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>{c.companyName}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Contact
              <select
                disabled={Boolean(editingLeadId)}
                value={form.contactId}
                onChange={(e) => setForm({ ...form, contactId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 disabled:bg-surface-50"
              >
                <option value="">Optional contact...</option>
                {companyContacts.map((ct) => (
                  <option key={ct._id} value={ct._id}>
                    {ct.firstName} {ct.lastName} ({ct.email || 'no email'})
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Pipeline Stage
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                {leadStatuses.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Estimated Value (USD)
              <input
                type="number"
                min="0"
                value={form.estimatedValue}
                onChange={(e) => setForm({ ...form, estimatedValue: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Follow-up Date
              <input
                type="date"
                value={form.followUpAt}
                onChange={(e) => setForm({ ...form, followUpAt: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            {canAssignRep && (
              <label className="block text-xs font-medium text-ink-700">
                Assigned Sales Rep
                <select
                  value={form.assignedToUserId}
                  onChange={(e) => setForm({ ...form, assignedToUserId: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                >
                  <option value="">Unassigned</option>
                  {salesReps.map((rep) => (
                    <option key={rep._id} value={rep._id}>{rep.name}</option>
                  ))}
                </select>
              </label>
            )}
            {isAdmin && (
              <label className="block text-xs font-medium text-ink-700">
                Campaign Attribution (Admin)
                <select
                  value={form.campaignId}
                  onChange={(e) => setForm({ ...form, campaignId: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                >
                  <option value="">None</option>
                  {campaigns.map((camp) => (
                    <option key={camp._id} value={camp._id}>{camp.campaignName}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {!editingLeadId && (
            <label className="block text-xs font-medium text-ink-700">
              Initial Interaction Note
              <textarea
                rows={2}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                placeholder="Context on enquiry, product interest, or next step..."
                className="mt-1 w-full rounded-lg border border-line-strong bg-surface p-2.5 text-xs text-ink-950"
              />
            </label>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingLeadId ? 'Update Lead' : 'Create Lead'}
            </button>
          </div>
        </form>
      )}

      {/* Stage filter pills + search */}
      <div className="mp-card space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPage(1)
              setStatusFilter('')
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              statusFilter === '' ? 'bg-brand-600 text-white' : 'bg-surface-100 text-ink-600 hover:bg-surface-100'
            }`}
          >
            All Stages
          </button>
          {leadStatuses.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setPage(1)
                setStatusFilter(st)
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                statusFilter === st ? 'bg-brand-600 text-white' : 'bg-surface-100 text-ink-600 hover:bg-surface-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter displayed leads by company, contact, rep..."
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600 sm:col-span-2"
          />
          <select
            value={companyFilter}
            onChange={(e) => {
              setPage(1)
              setCompanyFilter(e.target.value)
            }}
            aria-label="Filter leads by company"
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>{c.companyName}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Leads table */}
      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading pipeline leads...
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">No leads match this filter</p>
            <p className="mt-1 text-xs text-ink-500">
              Try selecting another stage or creating a new lead for a target account.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Company &amp; Contact</th>
                  <th className="px-4 py-3 font-semibold">Stage</th>
                  <th className="px-4 py-3 font-semibold">Est. Value</th>
                  <th className="px-4 py-3 font-semibold">Owner</th>
                  <th className="px-4 py-3 font-semibold">Follow-Up</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredLeads.map((lead) => {
                  const compId = lead.companyId?._id || lead.companyId
                  const compName = lead.companyId?.companyName || 'Unknown account'
                  const contactLabel = lead.contactId
                    ? `${lead.contactId.firstName} ${lead.contactId.lastName}`
                    : 'No linked contact'
                  return (
                    <tr key={lead._id} className="transition hover:bg-surface-50/80">
                      <td className="px-5 py-3.5">
                        {compId ? (
                          <Link to={`/companies/${compId}`} className="font-semibold text-ink-950 hover:text-brand-600">
                            {compName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-ink-950">{compName}</span>
                        )}
                        <p className="mt-0.5 text-[11px] text-ink-500">{contactLabel}</p>
                        {lead.campaignId?.campaignName && (
                          <span className="mt-1 inline-flex rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-medium text-brand-400">
                            Campaign: {lead.campaignId.campaignName}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {canCreateOrEdit ? (
                          <select
                            value={lead.status}
                            onChange={(e) => handleInlineStageChange(lead._id, e.target.value)}
                            aria-label={`Change stage for ${compName}`}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold outline-none ${
                              STAGE_STYLE[lead.status] || STAGE_STYLE.New
                            }`}
                          >
                            {leadStatuses.map((st) => (
                              <option key={st} value={st} className="bg-surface text-ink-900">
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STAGE_STYLE[lead.status] || STAGE_STYLE.New}`}>
                            {lead.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-ink-900">
                        {formatCurrency(lead.estimatedValue)}
                      </td>
                      <td className="px-4 py-3.5 text-ink-700">
                        {lead.assignedToUserId?.name || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5 text-ink-500">
                        {formatDate(lead.followUpAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveNotesLeadId(activeNotesLeadId === lead._id ? null : lead._id)}
                            className="rounded-md border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-700 hover:bg-surface-50"
                          >
                            Notes ({lead.notes?.length || 0})
                          </button>
                          {canCreateOrEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(lead)}
                              className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-400 hover:bg-brand-100"
                            >
                              Edit
                            </button>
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
            <strong className="text-ink-900">{meta.totalPages}</strong> ({meta.total} leads)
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

      {/* Selected lead notes panel */}
      {activeNotesLead && (
        <article className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h2 className="text-sm font-bold text-ink-950">
                Interaction Notes — {activeNotesLead.companyId?.companyName || 'Lead'}
              </h2>
              <p className="text-[11px] text-ink-500">
                Stage: {activeNotesLead.status} · Owner: {activeNotesLead.assignedToUserId?.name || 'Unassigned'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNotesLeadId(null)}
              className="text-xs font-medium text-ink-500 hover:text-ink-900"
            >
              Close
            </button>
          </div>

          {(!activeNotesLead.notes || activeNotesLead.notes.length === 0) ? (
            <p className="text-xs text-ink-500">No notes recorded for this lead yet.</p>
          ) : (
            <div className="space-y-2">
              {activeNotesLead.notes.map((n, idx) => (
                <div key={n._id || idx} className="rounded-lg bg-surface-50 px-3.5 py-2.5 text-xs">
                  <p className="text-ink-900">{n.text}</p>
                  <p className="mt-1 text-[10px] text-ink-400">{formatDate(n.createdAt)}</p>
                </div>
              ))}
            </div>
          )}

          {canCreateOrEdit && (
            <form onSubmit={handleAddNote} className="flex gap-2">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Write a call summary, qualification update, or follow-up note..."
                className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
              />
              <button
                type="submit"
                disabled={addingNote || !noteDraft.trim()}
                className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {addingNote ? 'Saving...' : 'Add Note'}
              </button>
            </form>
          )}
        </article>
      )}
    </div>
  )
}
