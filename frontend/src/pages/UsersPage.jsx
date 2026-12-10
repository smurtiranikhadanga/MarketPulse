import { useCallback, useEffect, useState } from 'react'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { roleOptions } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

export function UsersPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'Admin'

  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Sales Representative', managerId: '' })

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiClient.get('/users')
      setUsers(res.data?.data?.users ?? [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load users.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  async function handleCreateUser(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await apiClient.post('/users', {
        ...form,
        managerId: form.managerId || null,
      })
      setShowCreate(false)
      setForm({ name: '', email: '', password: '', role: 'Sales Representative', managerId: '' })
      setMessage('User created successfully.')
      await loadUsers()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create user.'))
    }
  }

  async function handleUpdateUser(id, patch) {
    setError('')
    setMessage('')
    try {
      await apiClient.put(`/users/${id}`, patch)
      setMessage('User updated.')
      await loadUsers()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update user.'))
    }
  }

  const managers = users.filter((u) => u.role === 'Sales Manager' && u.isActive)

  return (
    <section aria-labelledby="users-title" className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Administration</p>
          <h1 id="users-title" className="mt-1 text-2xl font-bold tracking-tight text-ink-950">User Management</h1>
          <p className="mt-1 text-sm text-ink-500">
            {isAdmin ? 'Provision user accounts, assign roles, and manage access.' : 'Manage Sales Representatives and manager assignments.'}
          </p>
        </div>

        {isAdmin && (
          <button type="button" onClick={() => setShowCreate((v) => !v)} className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
            {showCreate ? 'Close' : '+ Create User'}
          </button>
        )}
      </header>

      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">{message}</div>}
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">{error}</div>}

      {showCreate && isAdmin && (
        <form onSubmit={handleCreateUser} className="space-y-4 rounded-xl border border-line bg-white p-5 shadow-2xs">
          <h2 className="text-base font-bold text-ink-950">Create User Account</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Full Name *
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Email *
              <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Password (min 8 chars) *
              <input required minLength={8} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Role *
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                {roleOptions.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Manager (for Sales Reps)
              <select value={form.managerId} onChange={(e) => setForm({ ...form, managerId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-white px-3 text-sm">
                <option value="">None</option>
                {managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}
              </select>
            </label>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
              Create User
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-xl border border-line bg-white p-8 text-center text-sm text-ink-500">Loading users...</div>
      ) : users.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-strong bg-white p-8 text-center text-sm text-ink-500">No users found.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-white shadow-2xs">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-line bg-slate-50 text-ink-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Name</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="px-4 py-3 font-semibold text-ink-950">{u.name}</td>
                  <td className="px-4 py-3 text-ink-700">{u.email}</td>
                  <td className="px-4 py-3">
                    {isAdmin && u._id !== user._id ? (
                      <select
                        aria-label={`Role for ${u.name}`}
                        value={u.role}
                        onChange={(e) => handleUpdateUser(u._id, { role: e.target.value })}
                        className="h-8 rounded-lg border border-line-strong bg-white px-2"
                      >
                        {roleOptions.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    ) : (
                      <span>{u.role}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-ink-700'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u._id !== user._id && (
                      <button
                        type="button"
                        onClick={() => handleUpdateUser(u._id, { isActive: !u.isActive })}
                        className="font-semibold text-brand-700 hover:underline"
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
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
