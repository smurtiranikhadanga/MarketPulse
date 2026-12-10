import { useCallback, useEffect, useState } from 'react'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

export function TasksPage() {
  const { user } = useAuth()
  const canAssignOthers = ['Admin', 'Sales Manager'].includes(user?.role)

  const [tasks, setTasks] = useState([])
  const [companies, setCompanies] = useState([])
  const [leads, setLeads] = useState([])
  const [users, setUsers] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ title: '', assignedToUserId: '', companyId: '', leadId: '', dueAt: '' })

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [taskRes, compRes, leadRes, userRes] = await Promise.allSettled([
        apiClient.get('/tasks', { params: { ...(statusFilter ? { status: statusFilter } : {}), limit: 100 } }),
        apiClient.get('/companies', { params: { limit: 100 } }),
        apiClient.get('/leads', { params: { limit: 100 } }),
        canAssignOthers ? apiClient.get('/users') : Promise.resolve(null),
      ])

      if (taskRes.status === 'fulfilled') setTasks(taskRes.value.data?.data?.tasks ?? [])
      else setError(getApiErrorMessage(taskRes.reason, 'Failed to load tasks.'))

      if (compRes.status === 'fulfilled') setCompanies(compRes.value.data?.data?.companies ?? [])
      if (leadRes.status === 'fulfilled') setLeads(leadRes.value.data?.data?.leads ?? [])
      if (userRes.status === 'fulfilled' && userRes.value) setUsers(userRes.value.data?.data?.users ?? [])
    } finally {
      setLoading(false)
    }
  }, [statusFilter, canAssignOthers])

  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  async function handleCreate(event) {
    event.preventDefault()
    setError('')
    try {
      await apiClient.post('/tasks', {
        title: form.title,
        assignedToUserId: canAssignOthers && form.assignedToUserId ? form.assignedToUserId : user._id,
        companyId: form.companyId || undefined,
        leadId: form.leadId || undefined,
        dueAt: form.dueAt,
      })
      setShowCreate(false)
      setForm({ title: '', assignedToUserId: '', companyId: '', leadId: '', dueAt: '' })
      await loadTasks()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create task.'))
    }
  }

  async function handleStatusChange(taskId, status) {
    setError('')
    try {
      await apiClient.patch(`/tasks/${taskId}`, { status })
      await loadTasks()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update task status.'))
    }
  }

  async function handleDelete(taskId) {
    if (!window.confirm('Delete this task?')) return
    try {
      await apiClient.delete(`/tasks/${taskId}`)
      await loadTasks()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete task.'))
    }
  }

  return (
    <section aria-labelledby="tasks-title" className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Work Management</p>
          <h1 id="tasks-title" className="mt-1 text-2xl font-bold tracking-tight text-ink-950">Tasks</h1>
          <p className="mt-1 text-sm text-ink-500">Track assigned follow-up work; overdue status is derived automatically from due dates.</p>
        </div>

        <button type="button" onClick={() => setShowCreate((v) => !v)} className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
          {showCreate ? 'Close' : '+ New Task'}
        </button>
      </header>

      <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-xs shadow-2xs">
        <label htmlFor="task-status-filter" className="font-semibold text-ink-700">Filter status:</label>
        <select
          id="task-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 rounded-lg border border-line-strong bg-white px-2.5"
        >
          <option value="">All tasks</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="Overdue">Overdue</option>
        </select>
      </div>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</div>}

      {showCreate && (
        <form onSubmit={handleCreate} className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-2xs">
          <h2 className="text-base font-bold text-ink-950">Create Follow-Up Task</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Title *
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Schedule ERP demo call" className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Due Date *
              <input required type="datetime-local" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            {canAssignOthers && (
              <label className="block text-xs font-medium text-ink-700">
                Assignee
                <select value={form.assignedToUserId} onChange={(e) => setForm({ ...form, assignedToUserId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                  <option value="">Myself ({user?.name})</option>
                  {users.filter((u) => u.isActive).map((u) => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
                </select>
              </label>
            )}
            <label className="block text-xs font-medium text-ink-700">
              Company
              <select value={form.companyId} onChange={(e) => setForm({ ...form, companyId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">Select company (or lead)</option>
                {companies.map((c) => <option key={c._id} value={c._id}>{c.companyName}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Lead (optional)
              <select value={form.leadId} onChange={(e) => setForm({ ...form, leadId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">Optional lead</option>
                {leads.map((l) => <option key={l._id} value={l._id}>{l.companyId?.companyName || 'Lead'} — {l.status}</option>)}
              </select>
            </label>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
              Create Task
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-xl border border-line bg-white p-8 text-center text-sm text-ink-500">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-white p-8 text-center text-sm text-ink-500">No tasks match this view.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-2xs">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-line bg-slate-50 text-ink-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Task</th>
                <th className="px-4 py-3 font-semibold">Context</th>
                <th className="px-4 py-3 font-semibold">Assignee</th>
                <th className="px-4 py-3 font-semibold">Due Date</th>
                <th className="px-4 py-3 font-semibold">Effective Status</th>
                <th className="px-4 py-3 font-semibold">Update</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((task) => (
                <tr key={task._id}>
                  <td className="px-4 py-3 font-semibold text-ink-950">{task.title}</td>
                  <td className="px-4 py-3 text-ink-700">{task.companyId?.companyName || 'Lead'}</td>
                  <td className="px-4 py-3">{task.assignedToUserId?.name || '—'}</td>
                  <td className="px-4 py-3">{new Date(task.dueAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${
                      task.displayStatus === 'Overdue'
                        ? 'bg-rose-100 text-rose-700'
                        : task.displayStatus === 'Completed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}>
                      {task.displayStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Status for ${task.title}`}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task._id, e.target.value)}
                      className="h-8 rounded-lg border border-line-strong bg-white px-2"
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => handleDelete(task._id)} className="font-semibold text-rose-600 hover:underline">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
