import { useState } from 'react'
import { getApiErrorMessage } from '../api/client.js'
import { authApi } from '../api/services.js'
import { useAuth } from '../context/AuthContext.jsx'

export function ProfilePage() {
  const { user, setUser, refreshUser, logout } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [savingName, setSavingName] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')
  const [profileErr, setProfileErr] = useState('')

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [savingPass, setSavingPass] = useState(false)
  const [passMsg, setPassMsg] = useState('')
  const [passErr, setPassErr] = useState('')

  const initials = (user?.name || 'MP')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  const handleProfileSave = async (e) => {
    e.preventDefault()
    if (!name.trim()) {
      setProfileErr('Display name cannot be empty.')
      return
    }
    setSavingName(true)
    setProfileErr('')
    setProfileMsg('')
    try {
      const data = await authApi.updateProfile({ name: name.trim() })
      if (data?.user) setUser(data.user)
      else await refreshUser()
      setProfileMsg('Profile name updated successfully.')
    } catch (err) {
      setProfileErr(getApiErrorMessage(err, 'Unable to update profile.'))
    } finally {
      setSavingName(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (passwords.newPassword.length < 8) {
      setPassErr('New password must be at least 8 characters.')
      return
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPassErr('New password and confirmation do not match.')
      return
    }
    setSavingPass(true)
    setPassErr('')
    setPassMsg('')
    try {
      const res = await authApi.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      })
      setPassMsg(res?.message || 'Password updated. All prior tokens have been revoked.')
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      setPassErr(getApiErrorMessage(err, 'Unable to change password.'))
    } finally {
      setSavingPass(false)
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink-950">My Profile</h1>
        <p className="mt-1 text-xs text-ink-500">
          Manage your MarketPulse account details, authentication provider status, and credentials.
        </p>
      </div>

      {/* Identity Overview Card */}
      <section className="mp-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white">
            {initials || 'U'}
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink-950">{user?.name}</h2>
            <p className="text-xs text-ink-500">{user?.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-400">
                {user?.role}
              </span>
              <span className="rounded-full bg-surface-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-ink-600">
                Auth: {user?.authProvider || 'local'}
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                {user?.isActive ? 'Active Account' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="h-9 rounded-lg border border-rose-600/35 bg-surface px-4 text-xs font-semibold text-rose-400 hover:bg-rose-100"
        >
          Sign Out Everywhere
        </button>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <form onSubmit={handleProfileSave} className="mp-card space-y-4 p-5">
          <h2 className="text-sm font-bold text-ink-950">Display Name &amp; Account Metadata</h2>
          {profileErr && (
            <p className="rounded-lg border border-rose-600/35 bg-rose-100 px-3 py-2 text-xs text-rose-400">
              {profileErr}
            </p>
          )}
          {profileMsg && (
            <p className="rounded-lg border border-emerald-600/35 bg-emerald-100 px-3 py-2 text-xs text-emerald-400">
              {profileMsg}
            </p>
          )}
          <label className="block text-xs font-medium text-ink-700">
            Full Name
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
            />
          </label>
          <label className="block text-xs font-medium text-ink-700">
            Email Address (Managed by identity provider)
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="mt-1 h-9 w-full rounded-lg border border-line bg-surface-50 px-3 text-xs text-ink-500"
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingName}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {savingName ? 'Saving...' : 'Update Name'}
            </button>
          </div>
        </form>

        <form onSubmit={handlePasswordChange} className="mp-card space-y-4 p-5">
          <h2 className="text-sm font-bold text-ink-950">Update Password</h2>
          {user?.authProvider === 'google' ? (
            <p className="text-xs leading-relaxed text-ink-500">
              Your account authenticates through Google OAuth. Password management is handled by your Google Workspace account.
            </p>
          ) : (
            <>
              {passErr && (
                <p className="rounded-lg border border-rose-600/35 bg-rose-100 px-3 py-2 text-xs text-rose-400">
                  {passErr}
                </p>
              )}
              {passMsg && (
                <p className="rounded-lg border border-emerald-600/35 bg-emerald-100 px-3 py-2 text-xs text-emerald-400">
                  {passMsg}
                </p>
              )}
              <label className="block text-xs font-medium text-ink-700">
                Current Password
                <input
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                />
              </label>
              <label className="block text-xs font-medium text-ink-700">
                New Password (min 8 chars)
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                />
              </label>
              <label className="block text-xs font-medium text-ink-700">
                Confirm New Password
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                  className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
                />
              </label>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPass}
                  className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {savingPass ? 'Updating...' : 'Change Password'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
