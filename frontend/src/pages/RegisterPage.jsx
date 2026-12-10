import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!name.trim() || !email.trim() || password.length < 8) {
      setError('Name, valid email, and a password of at least 8 characters are required.')
      return
    }

    setSubmitting(true)
    try {
      await register({ name: name.trim(), email: email.trim(), password })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#0b1128] px-4 py-12 text-white sm:px-6">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-white/10 bg-[#111936] p-7 shadow-2xl sm:p-8">
        <div className="text-center">
          <Link to="/" className="mx-auto inline-flex items-center gap-2.5">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-600/30">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">Create your account</h1>
          <p className="mt-1.5 text-xs leading-5 text-slate-400">
            Self-registered accounts are created as Sales Representative. Elevated roles are provisioned by Administrators.
          </p>
        </div>

        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-rose-500/30 bg-rose-1000/10 px-4 py-3 text-xs font-medium text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-slate-300">Full name</label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Priya Sharma"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#0b1128] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-slate-300">Work email</label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@company.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#0b1128] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-xs font-medium text-slate-300">Password (min 8 chars)</label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#0b1128] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white transition-colors hover:bg-brand-500 disabled:opacity-60"
          >
            {submitting ? 'Creating account...' : 'Create Sales Representative account'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-surface/10" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">or</span>
          <span className="h-px flex-1 bg-surface/10" />
        </div>

        <GoogleSignInButton onError={setError} />

        <p className="mt-6 text-center text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-500 hover:text-brand-100">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
