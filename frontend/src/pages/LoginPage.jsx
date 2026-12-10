import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton.jsx'
import { useAuth } from '../context/AuthContext.jsx'

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const rawFrom = location.state?.from
  const redirectTo = typeof rawFrom === 'string'
    && rawFrom.startsWith('/')
    && !rawFrom.startsWith('//')
    && !rawFrom.startsWith('/\\')
    && !/[\r\n\\]/.test(rawFrom)
    ? rawFrom
    : '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const queryParams = new URLSearchParams(location.search)
  const oauthError = queryParams.get('error')
  const oauthErrorMessage = oauthError === 'account_inactive'
    ? 'Account is deactivated. Contact an administrator.'
    : oauthError
      ? 'Google sign-in failed or was cancelled.'
      : ''

  if (user) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Email and password are required.')
      return
    }

    setSubmitting(true)
    try {
      await login({ email: email.trim(), password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Invalid credentials.'))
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
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">Welcome back</h1>
          <p className="mt-1.5 text-sm text-slate-400">Sign in to access your MarketPulse workspace</p>
        </div>

        {(error || oauthErrorMessage) && (
          <div role="alert" className="mt-5 rounded-xl border border-rose-500/30 bg-rose-1000/10 px-4 py-3 text-xs font-medium text-rose-200">
            {error || oauthErrorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-300">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#0b1128] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 h-11 w-full rounded-xl border border-white/10 bg-[#0b1128] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-xl bg-brand-600 text-sm font-semibold text-white transition-colors hover:bg-brand-500 disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-surface/10" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">or</span>
          <span className="h-px flex-1 bg-surface/10" />
        </div>

        <GoogleSignInButton onError={setError} redirectTo={redirectTo} />

        <div className="mt-6 flex flex-col gap-2 text-center text-xs text-slate-400">
          <p>
            Need a Sales Representative account?{' '}
            <Link to="/register" className="font-semibold text-brand-500 hover:text-brand-100">
              Create account
            </Link>
          </p>
          <p>
            <Link to="/" className="text-slate-400 hover:text-white">← Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
