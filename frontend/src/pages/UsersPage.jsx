import { useCallback, useEffect, useState } from 'react'
import { getApiErrorMessage } from '../api/client.js'
import { usersApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const ALL_ROLES = [
  roles.ADMIN,
  roles.SALES_MANAGER,
  roles.SALES_REPRESENTATIVE,
  roles.MARKETING_MANAGER,
]

const ROLE_BADGE = {
  [roles.ADMIN]: 'bg-brand-50 text-brand-400 border-brand-200',
  [roles.SALES_MANAGER]: 'bg-azure-100 text-azure-600 border-azure-600/35',
  [roles.SALES_REPRESENTATIVE]: 'bg-emerald-100 text-emerald-400 border-emerald-600/35',
  [roles.MARKETING_MANAGER]: 'bg-amber-100 text-amber-400 border-amber-600/35',
}

export function UsersPage() {
  const { user: currentUser } = useAuth()
  const isAdmin = currentUser?.role === roles.ADMIN
  const isSalesManager = currentUser?.role === roles.SALES_MANAGER

  const [users, setUsers] = useState([])
  const [roleFilter, setRoleFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: roles.SALES_REPRESENTATIVE,
    managerId: '',
  })
  const [saving, setSaving] = useState(false)

  const [editingUser, setEditingUser] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', role: '', managerId: '', isActive: true })

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await usersApi.list({
        role: roleFilter || undefined,
        search: search.trim() || undefined,
        limit: 100,
      })
      setUsers(response.data?.users || [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load users.'))
    } finally {
      setLoading(false)
    }
  }, [roleFilter, search])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  const managers = users.filter((u) => u.role === roles.SALES_MANAGER && u.isActive)

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Name, email, and initial password are required.')
      return
    }
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      await usersApi.create({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        managerId: form.role === roles.SALES_REPRESENTATIVE && form.managerId ? form.managerId : null,
      })
      setFeedback(`Account provisioned for ${form.email.trim()}.`)
      setShowCreate(false)
      setForm({ name: '', email: '', password: '', role: roles.SALES_REPRESENTATIVE, managerId: '' })
      await loadUsers()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to create user account.'))
    } finally {
      setSaving(false)
    }
  }

  const openEdit = (u) => {
    setEditingUser(u)
    setEditForm({
      name: u.name || '',
      role: u.role,
      managerId: u.managerId?._id || u.managerId || '',
      isActive: Boolean(u.isActive),
    })
    setError('')
    setFeedback('')
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!editingUser) return
    setSaving(true)
    setError('')
    setFeedback('')
    try {
      const payload = isAdmin
        ? {
            name: editForm.name.trim(),
            role: editForm.role,
            managerId: editForm.role === roles.SALES_REPRESENTATIVE && editForm.managerId ? editForm.managerId : null,
            isActive: editForm.isActive,
          }
        : {
            name: editForm.name.trim(),
            isActive: editForm.isActive,
          }
      await usersApi.update(editingUser._id, payload)
      setFeedback(`Updated user ${editForm.name.trim()}.`)
      setEditingUser(null)
      await loadUsers()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update user.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivate = async (userId) => {
    setError('')
    setFeedback('')
    try {
      await usersApi.deactivate(userId)
      setFeedback('User deactivated and active tokens revoked.')
      await loadUsers()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to deactivate user.'))
    }
  }

  const activeCount = users.filter((u) => u.isActive).length
  const salesRepCount = users.filter((u) => u.role === roles.SALES_REPRESENTATIVE).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">User Management</h1>
          <p className="mt-1 text-xs text-ink-500">
            {isAdmin
              ? 'Admin-controlled account provisioning, role assignments, manager hierarchy, and session revocation.'
              : 'Team-scoped Sales Representatives reporting under your management.'}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="inline-flex h-9 items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-brand-700"
          >
            {showCreate ? 'Close Provisioner' : '+ Provision User'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Visible Users</p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{users.length}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Active Accounts</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Sales Representatives</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{salesRepCount}</p>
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

      {isAdmin && showCreate && (
        <form onSubmit={handleCreate} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">Provision New Privileged or Standard Account</h2>
            <button type="button" onClick={() => setShowCreate(false)} className="text-xs text-ink-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Full Name *
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Work Email *
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Temporary Password *
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Role *
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            {form.role === roles.SALES_REPRESENTATIVE && (
              <label className="block text-xs font-medium text-ink-700">
                Reports To (Sales Manager)
                <select
                  value={form.managerId}
                  onChange={(e) => setForm({ ...form, managerId: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                >
                  <option value="">No Manager</option>
                  {managers.map((m) => (
                    <option key={m._id} value={m._id}>{m.name}</option>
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
              {saving ? 'Provisioning...' : 'Create User'}
            </button>
          </div>
        </form>
      )}

      {editingUser && (
        <form onSubmit={handleUpdate} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">Update User: {editingUser.email}</h2>
            <button type="button" onClick={() => setEditingUser(null)} className="text-xs text-ink-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-ink-700">
              Full Name
              <input
                type="text"
                required
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            {isAdmin && (
              <label className="block text-xs font-medium text-ink-700">
                Role
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
            )}
            {isAdmin && editForm.role === roles.SALES_REPRESENTATIVE && (
              <label className="block text-xs font-medium text-ink-700">
                Sales Manager
                <select
                  value={editForm.managerId}
                  onChange={(e) => setEditForm({ ...editForm, managerId: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                >
                  <option value="">No Manager</option>
                  {managers.map((m) => (
                    <option key={m._id} value={m._id}>{m.name}</option>
                  ))}
                </select>
              </label>
            )}
            <label className="flex items-end gap-2 pb-2 text-xs font-medium text-ink-700">
              <input
                type="checkbox"
                checked={editForm.isActive}
                onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
              />
              Account Active
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {saving ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      <div className="mp-card flex flex-wrap items-center gap-3 p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search team members by name or email..."
          className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
        />
        {isAdmin && (
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
          >
            <option value="">All Roles</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        )}
      </div>

      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading team directory...
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">No users found</p>
            <p className="mt-1 text-xs text-ink-500">
              {isSalesManager
                ? 'No Sales Representatives are currently assigned under your team.'
                : 'No accounts match the selected filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Manager</th>
                  <th className="px-4 py-3 font-semibold">Auth Provider</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-surface-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-ink-950">{u.name}</p>
                      <p className="text-[11px] text-ink-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ROLE_BADGE[u.role] || 'bg-surface-100 text-ink-700 border-line'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-600">{u.managerId?.name || '—'}</td>
                    <td className="px-4 py-3.5 capitalize text-ink-600">{u.authProvider || 'local'}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        u.isActive ? 'bg-emerald-100 text-emerald-400' : 'bg-rose-100 text-rose-400'
                      }`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-400 hover:bg-brand-100"
                        >
                          Edit
                        </button>
                        {isAdmin && u.isActive && String(u._id) !== String(currentUser?._id) && (
                          <button
                            type="button"
                            onClick={() => handleDeactivate(u._id)}
                            className="rounded-md border border-rose-600/35 px-2.5 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-100"
                          >
                            Deactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </div>
  )
}
