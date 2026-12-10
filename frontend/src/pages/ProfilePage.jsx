import { useState } from 'react'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

export function ProfilePage() {
  const { user, setUser } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' })
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' })

  async function handleProfileSave(event) {
    event.preventDefault()
    setProfileMsg({ type: '', text: '' })
    try {
      const res = await apiClient.patch('/auth/me', { name })
      setUser(res.data?.data?.user ?? user)
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' })
    } catch (err) {
      setProfileMsg({ type: 'error', text: getApiErrorMessage(err, 'Failed to update profile.') })
    }
  }

  async function handlePasswordSave(event) {
    event.preventDefault()
    setPwdMsg({ type: '', text: '' })
    try {
      const res = await apiClient.patch('/auth/password', {
        currentPassword,
        newPassword,
      })
      if (res.data?.data?.user) setUser(res.data.data.user)
      setCurrentPassword('')
      setNewPassword('')
      setPwdMsg({ type: 'success', text: 'Password updated and session refreshed.' })
    } catch (err) {
      setPwdMsg({ type: 'error', text: getApiErrorMessage(err, 'Failed to update password.') })
    }
  }

  return (
    <section aria-labelledby="profile-title" className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Account</p>
        <h1 id="profile-title" className="mt-1 text-2xl font-bold tracking-tight text-ink-950">My Profile</h1>
        <p className="mt-1 text-sm text-ink-500">Manage your account details and security credentials.</p>
      </header>

      <form onSubmit={handleProfileSave} className="space-y-4 rounded-xl border border-line bg-white p-6 shadow-2xs">
        <h2 className="text-base font-bold text-ink-950">Account Information</h2>

        {profileMsg.text && (
          <div role={profileMsg.type === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-xs font-medium ${profileMsg.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {profileMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium text-ink-700">
            Full Name
            <input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-line-strong px-3 text-sm" />
          </label>
          <label className="block text-xs font-medium text-ink-700">
            Email Address
            <input disabled value={user?.email || ''} className="mt-1 h-10 w-full rounded-lg border border-line bg-slate-50 px-3 text-sm text-ink-500" />
          </label>
          <label className="block text-xs font-medium text-ink-700">
            Assigned Role (read-only)
            <input disabled value={user?.role || ''} className="mt-1 h-10 w-full rounded-lg border border-line bg-slate-50 px-3 text-sm text-ink-500" />
          </label>
          <label className="block text-xs font-medium text-ink-700">
            Auth Provider
            <input disabled value={user?.authProvider || 'local'} className="mt-1 h-10 w-full rounded-lg border border-line bg-slate-50 px-3 text-sm capitalize text-ink-500" />
          </label>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
            Save Profile
          </button>
        </div>
      </form>

      <form onSubmit={handlePasswordSave} className="space-y-4 rounded-xl border border-line bg-white p-6 shadow-2xs">
        <h2 className="text-base font-bold text-ink-950">Change Password</h2>

        {pwdMsg.text && (
          <div role={pwdMsg.type === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-xs font-medium ${pwdMsg.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {pwdMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {user?.authProvider !== 'google' && (
            <label className="block text-xs font-medium text-ink-700">
              Current Password
              <input required type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-line-strong px-3 text-sm" />
            </label>
          )}
          <label className="block text-xs font-medium text-ink-700">
            New Password (min 8 chars)
            <input required minLength={8} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-line-strong px-3 text-sm" />
          </label>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700">
            Update Password
          </button>
        </div>
      </form>
    </section>
  )
}
