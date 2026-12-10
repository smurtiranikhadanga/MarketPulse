import { useCallback, useEffect, useState } from 'react'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { leadStatuses } from '../components/leads/leadData.js'
import { useAuth } from '../context/AuthContext.jsx'
import { LeadsPage } from './LeadsPage.jsx'

export function ConnectedLeadsPage() {
  const { user } = useAuth()
  const canAssign = ['Admin', 'Sales Manager'].includes(user?.role)

  const [leads, setLeads] = useState([])
  const [companies, setCompanies] = useState([])
  const [contacts, setContacts] = useState([])
  const [reps, setReps] = useState([])
  const [campaigns, setCampaigns] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [state, setState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ companyId: '', contactId: '', assignedToUserId: '', campaignId: '', status: 'New', estimatedValue: '', followUpAt: '', note: '' })
  const [noteDrafts, setNoteDrafts] = useState({})
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  const loadData = useCallback(async () => {
    setState('loading')
    try {
      const [leadRes, compRes, contactRes, usersRes, campRes] = await Promise.allSettled([
        apiClient.get('/leads', { params: { ...(statusFilter ? { status: statusFilter } : {}), limit: 100 } }),
        apiClient.get('/companies', { params: { limit: 100 } }),
        apiClient.get('/contacts', { params: { limit: 100 } }),
        canAssign ? apiClient.get('/users') : Promise.resolve(null),
        apiClient.get('/campaigns', { params: { limit: 50 } }),
      ])

      if (leadRes.status === 'fulfilled') {
        const list = leadRes.value.data?.data?.leads ?? []
        setLeads(list)
        setState(list.length === 0 ? 'empty' : 'success')
      } else {
        setState('error')
        setErrorMessage(getApiErrorMessage(leadRes.reason, 'Failed to load leads.'))
      }

      if (compRes.status === 'fulfilled') setCompanies(compRes.value.data?.data?.companies ?? [])
      if (contactRes.status === 'fulfilled') setContacts(contactRes.value.data?.data?.contacts ?? [])
      if (usersRes.status === 'fulfilled' && usersRes.value) {
        setReps((usersRes.value.data?.data?.users ?? []).filter((u) => u.role === 'Sales Representative' && u.isActive))
      }
      if (campRes.status === 'fulfilled') setCampaigns(campRes.value.data?.data?.campaigns ?? [])
    } catch (err) {
      setState('error')
      setErrorMessage(getApiErrorMessage(err, 'Failed to load leads.'))
    }
  }, [statusFilter, canAssign])

  useEffect(() => {
    loadData()
  }, [loadData])

  async function handleCreateLead(event) {
    event.preventDefault()
    setFeedback({ type: '', text: '' })
    try {
      await apiClient.post('/leads', {
        companyId: form.companyId,
        contactId: form.contactId || null,
        assignedToUserId: form.assignedToUserId || null,
        campaignId: form.campaignId || null,
        status: form.status,
        estimatedValue: form.estimatedValue === '' ? undefined : Number(form.estimatedValue),
        followUpAt: form.followUpAt || null,
        note: form.note || undefined,
      })
      setShowCreate(false)
      setForm({ companyId: '', contactId: '', assignedToUserId: '', campaignId: '', status: 'New', estimatedValue: '', followUpAt: '', note: '' })
      setFeedback({ type: 'success', text: 'Lead created.' })
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Could not create lead.') })
    }
  }

  async function handleUpdateLead(leadId, patch) {
    setFeedback({ type: '', text: '' })
    try {
      await apiClient.put(`/leads/${leadId}`, patch)
      setFeedback({ type: 'success', text: 'Lead updated.' })
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Could not update lead.') })
    }
  }

  async function handleAddNote(leadId) {
    const text = (noteDrafts[leadId] || '').trim()
    if (!text) return
    try {
      await apiClient.post(`/leads/${leadId}/notes`, { text })
      setNoteDrafts((prev) => ({ ...prev, [leadId]: '' }))
      setFeedback({ type: 'success', text: 'Note added.' })
      await loadData()
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Could not add note.') })
    }
  }

  const companyViewRecords = companies.map((c) => ({ companyId: c._id, name: c.companyName }))
  const leadViewRecords = leads.map((l) => ({
    status: l.status,
    companyId: l.companyId?._id || l.companyId || '',
  }))
  const companyContacts = contacts.filter((c) => (c.companyId?._id || c.companyId) === form.companyId)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="lead-status-filter" className="font-semibold text-ink-700">Status filter:</label>
          <select
            id="lead-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-lg border border-line-strong bg-white px-2.5 text-ink-950"
          >
            <option value="">All stages</option>
            {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="h-9 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white hover:bg-brand-700"
        >
          {showCreate ? 'Close Form' : '+ Create Lead'}
        </button>
      </div>

      {feedback.text && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateLead} className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-2xs">
          <h2 className="text-base font-bold text-ink-950">New Sales Lead</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Company *
              <select required value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value, contactId: '' })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">Select company</option>
                {companies.map((c) => <option key={c._id} value={c._id}>{c.companyName}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Contact (same company)
              <select value={form.contactId} onChange={(e) => setForm({ ...form, contactId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">Optional</option>
                {companyContacts.map((c) => <option key={c._id} value={c._id}>{c.firstName} {c.lastName}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Stage
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            {canAssign && (
              <label className="block text-xs font-medium text-ink-700">
                Assign Sales Rep
                <select value={form.assignedToUserId} onChange={(e) => setForm({ ...form, assignedToUserId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                  <option value="">Unassigned</option>
                  {reps.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
                </select>
              </label>
            )}
            <label className="block text-xs font-medium text-ink-700">
              Campaign Attribution
              <select value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">None</option>
                {campaigns.map((camp) => <option key={camp._id} value={camp._id}>{camp.campaignName}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Follow-Up Date
              <input type="date" value={form.followUpAt} onChange={(e) => setForm({ ...form, followUpAt: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
          </div>
          <label className="block text-xs font-medium text-ink-700">
            Initial Note
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Initial discovery context..." className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
          </label>
          <div className="flex justify-end">
            <button type="submit" className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
              Create Lead
            </button>
          </div>
        </form>
      )}

      <LeadsPage leads={leadViewRecords} companies={companyViewRecords} state={state} errorMessage={errorMessage} />

      {leads.length > 0 && (
        <article className="rounded-xl border border-line bg-white p-5 shadow-2xs">
          <h2 className="mb-4 text-sm font-bold text-ink-950">Pipeline Management &amp; Notes</h2>
          <div className="space-y-4">
            {leads.map((lead) => (
              <div key={lead._id} className="rounded-xl border border-line bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-ink-950">{lead.companyId?.companyName || 'Company'}</p>
                    <p className="text-xs text-ink-500">
                      Contact: {lead.contactId ? `${lead.contactId.firstName} ${lead.contactId.lastName}` : '—'} ·
                      Owner: {lead.assignedToUserId?.name || 'Unassigned'}
                      {lead.followUpAt ? ` · Follow-up: ${new Date(lead.followUpAt).toLocaleDateString()}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      aria-label={`Status for ${lead.companyId?.companyName}`}
                      value={lead.status}
                      onChange={(e) => handleUpdateLead(lead._id, { status: e.target.value })}
                      className="h-8 rounded-lg border border-line-strong bg-white px-2.5 font-semibold text-ink-950"
                    >
                      {leadStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>

                    {canAssign && (
                      <select
                        aria-label={`Assign rep for ${lead.companyId?.companyName}`}
                        value={lead.assignedToUserId?._id || ''}
                        onChange={(e) => handleUpdateLead(lead._id, { assignedToUserId: e.target.value || null })}
                        className="h-8 rounded-lg border border-line-strong bg-white px-2.5 text-ink-950"
                      >
                        <option value="">Unassigned</option>
                        {reps.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
                      </select>
                    )}
                  </div>
                </div>

                {lead.notes?.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-slate-200 pt-2 text-xs text-ink-700">
                    {lead.notes.slice(-3).map((n) => (
                      <li key={n._id}>• {n.text}</li>
                    ))}
                  </ul>
                )}

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={noteDrafts[lead._id] || ''}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [lead._id]: e.target.value }))}
                    placeholder="Add interaction note..."
                    className="h-8 flex-1 rounded-lg border border-line-strong bg-white px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddNote(lead._id)}
                    className="h-8 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    Add Note
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>
      )}
    </div>
  )
}
