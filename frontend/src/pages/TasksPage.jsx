import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { companiesApi, leadsApi, tasksApi, usersApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const STORED_STATUSES = ['Pending', 'In Progress', 'Completed']

const STATUS_BADGE = {
  Pending: 'bg-amber-100 text-amber-400 border-amber-600/35',
  'In Progress': 'bg-brand-50 text-brand-400 border-brand-200',
  Completed: 'bg-emerald-100 text-emerald-400 border-emerald-600/35',
  Overdue: 'bg-rose-100 text-rose-400 border-rose-600/35',
}

function formatDateTime(val) {
  if (!val) return '—'
  return new Date(val).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function TasksPage() {
  const { user } = useAuth()
  const canAssignOthers = user?.role === roles.ADMIN || user?.role === roles.SALES_MANAGER
  const canWrite = [roles.ADMIN, roles.SALES_MANAGER, roles.SALES_REPRESENTATIVE].includes(user?.role)

  const [tasks, setTasks] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 15, totalPages: 1 })
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [companies, setCompanies] = useState([])
  const [leads, setLeads] = useState([])
  const [reps, setReps] = useState([])

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: '',
    companyId: '',
    leadId: '',
    assignedToUserId: '',
    dueAt: '',
    status: 'Pending',
  })
  const [saving, setSaving] = useState(false)

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await tasksApi.list({
        status: statusFilter || undefined,
        page,
        limit: 15,
      })
      setTasks(response.data?.tasks || [])
      setMeta(response.meta || { total: 0, page: 1, limit: 15, totalPages: 1 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load tasks.'))
    } finally {
      setLoading(false)
    }
  }, [statusFilter, page])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  useEffect(() => {
    let active = true
    Promise.all([
      companiesApi.list({ limit: 100 }).catch(() => ({ data: { companies: [] } })),
      leadsApi.list({ limit: 100 }).catch(() => ({ data: { leads: [] } })),
      canAssignOthers
        ? usersApi.list({ role: roles.SALES_REPRESENTATIVE, isActive: true, limit: 100 }).catch(() => ({ data: { users: [] } }))
        : Promise.resolve({ data: { users: [] } }),
    ]).then(([cRes, lRes, uRes]) => {
      if (!active) return
      const comps = cRes.data?.companies || []
      setCompanies(comps)
      setLeads(lRes.data?.leads || [])
      setReps(uRes.data?.users || [])
      setForm((prev) => ({
        ...prev,
        companyId: prev.companyId || comps[0]?._id || '',
        assignedToUserId:
          prev.assignedToUserId || (user?.role === roles.SALES_REPRESENTATIVE ? user._id : ''),
      }))
    })
    return () => {
      active = false
    }
  }, [canAssignOthers, user])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('Task title is required.')
      return
    }
    if (!form.companyId && !form.leadId) {
      setError('Associate the task with a company or a lead.')
      return
    }
    if (!form.dueAt) {
      setError('Due date & time is required.')
      return
    }
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      await tasksApi.create({
        title: form.title.trim(),
        companyId: form.companyId || undefined,
        leadId: form.leadId || undefined,
        assignedToUserId: canAssignOthers && form.assignedToUserId ? form.assignedToUserId : undefined,
        dueAt: new Date(form.dueAt).toISOString(),
        status: form.status,
      })
      setFeedback('Task scheduled successfully.')
      setShowForm(false)
      setForm((prev) => ({ ...prev, title: '', dueAt: '', status: 'Pending' }))
      await loadTasks()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to create task.'))
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (taskId, nextStatus) => {
    setError('')
    setFeedback('')
    try {
      await tasksApi.update(taskId, { status: nextStatus })
      setFeedback(`Task marked ${nextStatus}.`)
      await loadTasks()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update task.'))
    }
  }

  const handleDelete = async (taskId) => {
    setError('')
    setFeedback('')
    try {
      await tasksApi.remove(taskId)
      setFeedback('Task deleted.')
      await loadTasks()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete task.'))
    }
  }

  const canDeleteTask = (task) => {
    if (user?.role === roles.ADMIN || user?.role === roles.SALES_MANAGER) return true
    if (user?.role === roles.SALES_REPRESENTATIVE) {
      const creatorId = task.createdByUserId?._id || task.createdByUserId
      return Boolean(creatorId && String(creatorId) === String(user._id))
    }
    return false
  }

  const overdueCount = tasks.filter((t) => (t.effectiveStatus || t.status) === 'Overdue').length
  const completedCount = tasks.filter((t) => t.status === 'Completed').length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Follow-Up Tasks</h1>
          <p className="mt-1 text-xs text-ink-500">
            Account and lead follow-ups with server-derived Overdue status tracking.
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="inline-flex h-9 items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-brand-700"
          >
            {showForm ? 'Close Form' : '+ Schedule Task'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Tasks</p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{meta.total}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Derived Overdue (Page)</p>
          <p className="mt-1 text-2xl font-bold text-rose-400">{overdueCount}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Completed (Page)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{completedCount}</p>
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

      {showForm && canWrite && (
        <form onSubmit={handleCreate} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">Create Follow-Up Task</h2>
            <button type="button" onClick={() => setShowForm(false)} className="text-xs text-ink-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700 lg:col-span-2">
              Task Title *
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Schedule ERP pricing walkthrough with CFO"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Due Date &amp; Time *
              <input
                type="datetime-local"
                required
                value={form.dueAt}
                onChange={(e) => setForm({ ...form, dueAt: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Company
              <select
                value={form.companyId}
                onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                <option value="">None (use Lead instead)</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>{c.companyName}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Linked Lead (optional)
              <select
                value={form.leadId}
                onChange={(e) => setForm({ ...form, leadId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.companyId?.companyName || 'Lead'} — {l.status}
                  </option>
                ))}
              </select>
            </label>
            {canAssignOthers && (
              <label className="block text-xs font-medium text-ink-700">
                Assignee
                <select
                  value={form.assignedToUserId}
                  onChange={(e) => setForm({ ...form, assignedToUserId: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                >
                  <option value="">Myself ({user?.name})</option>
                  {reps.map((r) => (
                    <option key={r._id} value={r._id}>{r.name}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Scheduling...' : 'Create Task'}
            </button>
          </div>
        </form>
      )}

      <div className="mp-card flex flex-wrap items-center gap-1.5 p-4">
        {['', 'Pending', 'In Progress', 'Overdue', 'Completed'].map((st) => (
          <button
            key={st || 'all'}
            type="button"
            onClick={() => {
              setPage(1)
              setStatusFilter(st)
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              statusFilter === st ? 'bg-brand-600 text-white' : 'bg-surface-100 text-ink-600 hover:bg-surface-100'
            }`}
          >
            {st || 'All Tasks'}
          </button>
        ))}
      </div>

      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading tasks...
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">No tasks match this filter</p>
            <p className="mt-1 text-xs text-ink-500">
              Schedule a new follow-up task or switch status filters above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Task</th>
                  <th className="px-4 py-3 font-semibold">Account / Lead</th>
                  <th className="px-4 py-3 font-semibold">Assignee</th>
                  <th className="px-4 py-3 font-semibold">Due Date</th>
                  <th className="px-4 py-3 font-semibold">Effective Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {tasks.map((t) => {
                  const eff = t.effectiveStatus || t.status
                  return (
                    <tr key={t._id} className="transition hover:bg-surface-50/80">
                      <td className="px-5 py-3.5 font-semibold text-ink-950">{t.title}</td>
                      <td className="px-4 py-3.5">
                        {t.companyId ? (
                          <Link
                            to={`/companies/${t.companyId._id || t.companyId}`}
                            className="font-medium text-brand-600 hover:underline"
                          >
                            {t.companyId.companyName || 'Account'}
                          </Link>
                        ) : (
                          <span className="text-ink-500">—</span>
                        )}
                        {t.leadId && (
                          <p className="mt-0.5 text-[11px] text-ink-400">Lead: {t.leadId.status}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-ink-700">{t.assignedToUserId?.name || '—'}</td>
                      <td className="px-4 py-3.5 text-ink-600">{formatDateTime(t.dueAt)}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[eff] || STATUS_BADGE.Pending}`}>
                          {eff}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canWrite && (
                            <select
                              value={t.status}
                              onChange={(e) => handleStatusChange(t._id, e.target.value)}
                              aria-label={`Workflow status for ${t.title}`}
                              className="h-7 rounded-md border border-line-strong bg-surface px-2 text-[11px] font-medium text-ink-800"
                            >
                              {STORED_STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          )}
                          {canDeleteTask(t) && (
                            <button
                              type="button"
                              onClick={() => handleDelete(t._id)}
                              className="rounded-md border border-rose-600/35 px-2.5 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-100"
                            >
                              Delete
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
            <strong className="text-ink-900">{meta.totalPages}</strong> ({meta.total} tasks)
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
