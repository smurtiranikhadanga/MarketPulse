import { useCallback, useEffect, useState } from 'react'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { ContactsPage } from './ContactsPage.jsx'

export function ConnectedContactsPage() {
  const { user } = useAuth()
  const canWrite = ['Admin', 'Sales Manager', 'Sales Representative'].includes(user?.role)
  const canDelete = ['Admin', 'Sales Manager'].includes(user?.role)

  const [rawContacts, setRawContacts] = useState([])
  const [companies, setCompanies] = useState([])
  const [state, setState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', designation: '', companyId: '' })
  const [feedback, setFeedback] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)

  const loadContacts = useCallback(async () => {
    setState('loading')
    try {
      const [contactRes, companyRes] = await Promise.all([
        apiClient.get('/contacts', { params: { limit: 100 } }),
        apiClient.get('/companies', { params: { limit: 100 } }),
      ])
      const list = contactRes.data?.data?.contacts ?? []
      const companyList = companyRes.data?.data?.companies ?? []
      setRawContacts(list)
      setCompanies(companyList)
      setState(list.length === 0 ? 'empty' : 'success')
    } catch (err) {
      setState('error')
      setErrorMessage(getApiErrorMessage(err, 'Failed to load contacts.'))
    }
  }, [])

  useEffect(() => {
    loadContacts()
  }, [loadContacts])

  function openCreate() {
    setEditingId(null)
    setForm({ firstName: '', lastName: '', email: '', phone: '', designation: '', companyId: companies[0]?._id || '' })
    setShowForm(true)
    setFeedback({ type: '', text: '' })
  }

  function openEdit(contact) {
    setEditingId(contact._id)
    setForm({
      firstName: contact.firstName || '',
      lastName: contact.lastName || '',
      email: contact.email || '',
      phone: contact.phone || '',
      designation: contact.designation || '',
      companyId: contact.companyId?._id || contact.companyId || '',
    })
    setShowForm(true)
    setFeedback({ type: '', text: '' })
  }

  async function handleSave(event) {
    event.preventDefault()
    setSaving(true)
    setFeedback({ type: '', text: '' })
    try {
      if (editingId) {
        await apiClient.put(`/contacts/${editingId}`, form)
        setFeedback({ type: 'success', text: 'Contact updated.' })
      } else {
        await apiClient.post('/contacts', form)
        setFeedback({ type: 'success', text: 'Contact created.' })
      }
      setShowForm(false)
      await loadContacts()
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to save contact.') })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(contact) {
    if (!window.confirm(`Delete contact ${contact.firstName} ${contact.lastName}?`)) return
    try {
      await apiClient.delete(`/contacts/${contact._id}`)
      setFeedback({ type: 'success', text: 'Contact deleted.' })
      await loadContacts()
    } catch (err) {
      setFeedback({ type: 'error', text: getApiErrorMessage(err, 'Failed to delete contact.') })
    }
  }

  const companyViewRecords = companies.map((c) => ({ companyId: c._id, name: c.companyName }))
  const contactViewRecords = rawContacts.map((c) => ({
    firstName: c.firstName,
    lastName: c.lastName,
    ...(c.email ? { email: c.email } : {}),
    ...(c.phone ? { phone: c.phone } : {}),
    ...(c.designation ? { designation: c.designation } : {}),
    companyId: c.companyId?._id || c.companyId || '',
    ...(c.createdAt ? { createdAt: new Date(c.createdAt).toLocaleDateString() } : {}),
  }))

  return (
    <div className="space-y-6">
      {canWrite && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={openCreate}
            disabled={companies.length === 0}
            className="h-9 rounded-lg bg-brand-600 px-3.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            + Add Contact
          </button>
        </div>
      )}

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

      {showForm && (
        <form onSubmit={handleSave} className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink-950">{editingId ? 'Edit Contact' : 'New Contact'}</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs font-semibold text-ink-500">Cancel</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              First Name *
              <input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Last Name *
              <input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Company *
              <select required value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">Select company</option>
                {companies.map((c) => <option key={c._id} value={c._id}>{c.companyName}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Email
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Phone
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Designation
              <input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
              {saving ? 'Saving...' : editingId ? 'Update Contact' : 'Create Contact'}
            </button>
          </div>
        </form>
      )}

      <ContactsPage contacts={contactViewRecords} companies={companyViewRecords} state={state} errorMessage={errorMessage} />

      {rawContacts.length > 0 && canWrite && (
        <article className="rounded-xl border border-line bg-white p-4 shadow-2xs">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-500">Manage Contacts</h2>
          <div className="flex flex-wrap gap-2">
            {rawContacts.map((c) => (
              <div key={c._id} className="flex items-center gap-2 rounded-lg border border-line bg-slate-50 px-3 py-1.5 text-xs">
                <span className="font-semibold text-ink-950">{c.firstName} {c.lastName}</span>
                <button type="button" onClick={() => openEdit(c)} className="font-semibold text-brand-700 hover:underline">Edit</button>
                {canDelete && (
                  <button type="button" onClick={() => handleDelete(c)} className="font-semibold text-rose-600 hover:underline">Delete</button>
                )}
              </div>
            ))}
          </div>
        </article>
      )}
    </div>
  )
}
