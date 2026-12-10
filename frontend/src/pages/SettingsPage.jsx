import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_BASE_URL, getApiErrorMessage } from '../api/client.js'
import { authApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const ROLE_CAPABILITIES = {
  [roles.ADMIN]: [
    'Application-wide access across all accounts, contacts, leads, activities, campaigns, tasks, and users.',
    'Provision privileged accounts (Admin, Sales Manager, Marketing Manager) and deactivate accounts.',
    'Associate anonymous ERP visitors with target company accounts and delete CRM contacts/companies.',
  ],
  [roles.SALES_MANAGER]: [
    'Team-scoped access to Companies, Contacts, Leads, Activities, and Tasks owned by reporting Sales Representatives.',
    'Reassign team leads and tasks across team reps and manage team member status.',
    'Campaigns management and Marketing analytics endpoints are restricted by RBAC.',
  ],
  [roles.SALES_REPRESENTATIVE]: [
    'Scoped access strictly to assigned Companies, Contacts, Leads, Activities, and Tasks.',
    'Create and edit contacts for assigned accounts; update lead stages and log interaction notes.',
    'Delete only tasks you created; user provisioning and campaigns are restricted.',
  ],
  [roles.MARKETING_MANAGER]: [
    'Full Campaign creation, audience criteria matching, manual account attachment, and attribution reports.',
    'Read-only minimal metadata access to the Company directory for campaign targeting.',
    'Sales CRM contact tables, deal pipelines, and rep-level views are restricted by RBAC.',
  ],
}

export function SettingsPage() {
  const { user, providers: contextProviders, logout } = useAuth()
  const [providers, setProviders] = useState(contextProviders)
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [savingPw, setSavingPw] = useState(false)
  const [pwMsg, setPwMsg] = useState('')
  const [pwErr, setPwErr] = useState('')

  useEffect(() => {
    let active = true
    authApi
      .getProviders()
      .then((res) => {
        if (active && res) setProviders(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (pwForm.newPassword.length < 8) {
      setPwErr('New password must be at least 8 characters.')
      return
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwErr('Passwords do not match.')
      return
    }
    setSavingPw(true)
    setPwErr('')
    setPwMsg('')
    try {
      const res = await authApi.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      })
      setPwMsg(res?.message || 'Password updated and tokenVersion incremented.')
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      setPwErr(getApiErrorMessage(err, 'Unable to change password.'))
    } finally {
      setSavingPw(false)
    }
  }

  const capabilities = ROLE_CAPABILITIES[user?.role] || []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-950">Workspace Settings</h1>
        <p className="mt-1 text-xs text-ink-500">
          Session security posture, authentication provider status, and active RBAC permissions.
        </p>
      </div>

      {/* Security & Integration Overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Session Cookie</p>
          <p className="mt-1.5 text-sm font-bold text-ink-950">HttpOnly · SameSite Protected</p>
          <p className="mt-1 text-xs text-ink-500">
            Authenticated via <code className="text-brand-600">marketpulse_session</code> + CSRF token header.
          </p>
        </div>
        <div className="mp-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Google OAuth Status</p>
          <p className="mt-1.5 text-sm font-bold text-ink-950">
            {providers?.googleConfigured ? 'Configured & Enabled' : 'Environment Not Configured'}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            Verified server-side via Google ID token / OAuth callback.
          </p>
        </div>
        <div className="mp-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Backend API Endpoint</p>
          <p className="mt-1.5 truncate font-mono text-xs font-bold text-ink-950">{API_BASE_URL}</p>
          <p className="mt-1 text-xs text-ink-500">Socket.IO live notifications enabled for active sessions.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* RBAC Role Scope */}
        <article className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">Active Role Permissions</h2>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-400">
              {user?.role}
            </span>
          </div>
          <ul className="space-y-2.5 text-xs text-ink-700">
            {capabilities.map((cap) => (
              <li key={cap} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                <span>{cap}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              to="/profile"
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-surface-50"
            >
              Edit Profile
            </Link>
            {(user?.role === roles.ADMIN || user?.role === roles.SALES_MANAGER) && (
              <Link
                to="/users"
                className="rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-400 hover:bg-brand-100"
              >
                Open User Directory
              </Link>
            )}
          </div>
        </article>

        {/* Password & Session Control */}
        <article className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-bold text-ink-950">Security &amp; Credentials</h2>
            <button
              type="button"
              onClick={logout}
              className="text-xs font-semibold text-rose-400 hover:underline"
            >
              Revoke Current Session
            </button>
          </div>

          {user?.authProvider === 'google' ? (
            <p className="text-xs leading-relaxed text-ink-500">
              Signed in via Google OAuth (<strong className="text-ink-900">{user?.email}</strong>). Local password changes are disabled for Google-provisioned sessions.
            </p>
          ) : (
            <form onSubmit={handlePasswordChange} className="space-y-3">
              {pwErr && (
                <p className="rounded-lg border border-rose-600/35 bg-rose-100 px-3 py-2 text-xs text-rose-400">
                  {pwErr}
                </p>
              )}
              {pwMsg && (
                <p className="rounded-lg border border-emerald-600/35 bg-emerald-100 px-3 py-2 text-xs text-emerald-400">
                  {pwMsg}
                </p>
              )}
              <label className="block text-xs font-medium text-ink-700">
                Current Password
                <input
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                />
              </label>
              <label className="block text-xs font-medium text-ink-700">
                New Password
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                />
              </label>
              <label className="block text-xs font-medium text-ink-700">
                Confirm New Password
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                />
              </label>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPw}
                  className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingPw ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}
        </article>
      </div>
    </div>
  )
}
