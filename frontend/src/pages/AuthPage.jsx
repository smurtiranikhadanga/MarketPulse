import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand.jsx'
import { useAuth } from '../auth/AuthProvider.jsx'

function AuthArtwork() {
  return (
    <div className="relative hidden min-h-full overflow-hidden bg-sidebar px-10 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-14">
      <div aria-hidden="true" className="absolute -right-24 top-[-5rem] size-96 rounded-full bg-brand-600/20 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-32 -left-28 size-96 rounded-full bg-brand-500/10 blur-3xl" />
      <div className="relative z-10"><Brand to="/" /></div>
      <div className="relative z-10 max-w-lg py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-200">Account intelligence, connected</p>
        <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] text-white xl:text-4xl">A clearer view of the relationships that move business forward.</h2>
        <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">Bring account context, engagement, and team follow-up together in MarketPulse.</p>
        <div aria-hidden="true" className="mt-9 flex items-center gap-2">
          <span className="h-1.5 w-8 rounded-full bg-brand-400" />
          <span className="size-1.5 rounded-full bg-white/25" />
          <span className="size-1.5 rounded-full bg-white/25" />
        </div>
      </div>
      <p className="relative z-10 text-xs text-sidebar-muted">MarketPulse · B2B Sales &amp; Marketing Intelligence</p>
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 right-[-3rem] size-72 rounded-full border border-white/[0.06]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-2 right-5 size-40 rounded-full border border-brand-300/10" />
    </div>
  )
}

export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { login, register, status, user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const redirectTo = location.state?.from?.pathname || '/app'

  if (status === 'authenticated' && user) return <Navigate to="/app" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) await register({ name: name.trim(), email: email.trim(), password })
      else await login({ email: email.trim(), password })
      navigate(redirectTo, { replace: true })
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(440px,0.9fr)]">
      <AuthArtwork />
      <section aria-labelledby="auth-title" className="flex min-h-screen flex-col px-5 py-5 sm:px-10 lg:px-12 xl:px-20">
        <header className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden"><Brand to="/" /></div>
          <Link to="/" className="rounded-lg px-2 py-2 text-sm font-medium text-ink-500 transition-colors hover:text-brand-700">Back to home</Link>
        </header>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-10">
          <p className="text-xs font-semibold uppercase tracking-[0.13em] text-brand-700">{isRegister ? 'Join your workspace' : 'Welcome back'}</p>
          <h1 id="auth-title" className="mt-2 text-[28px] font-semibold tracking-tight text-ink-950 sm:text-[32px]">
            {isRegister ? 'Create your account' : 'Sign in to MarketPulse'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-ink-500">
            {isRegister ? 'Create an account to get started with your sales workspace.' : 'Enter your account details to continue to your workspace.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isRegister && (
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-ink-700">Full name</label>
                <input id="name" name="name" type="text" autoComplete="name" required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 text-sm text-ink-950 shadow-2xs placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15" placeholder="Your name" />
              </div>
            )}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink-700">Work email</label>
              <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 text-sm text-ink-950 shadow-2xs placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15" placeholder="you@company.com" />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label htmlFor="password" className="block text-sm font-medium text-ink-700">Password</label>
                {isRegister && <span className="text-xs text-ink-500">At least 8 characters</span>}
              </div>
              <div className="relative">
                <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 8 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 w-full rounded-xl border border-line-strong bg-white px-3.5 pr-16 text-sm text-ink-950 shadow-2xs placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15" placeholder={isRegister ? 'Create a password' : 'Enter your password'} />
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 rounded-r-xl px-3.5 text-xs font-semibold text-brand-700 hover:text-brand-600">{showPassword ? 'Hide' : 'Show'}</button>
              </div>
            </div>

            {error && <p role="alert" className="rounded-xl border border-rose-600/20 bg-rose-100 px-3.5 py-3 text-sm leading-5 text-rose-700">{error}</p>}

            <button type="submit" disabled={busy} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-wait disabled:opacity-70">
              {busy && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-500">
            {isRegister ? 'Already have an account?' : 'New to MarketPulse?'}{' '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-brand-700 hover:text-brand-600">{isRegister ? 'Sign in' : 'Create an account'}</Link>
          </p>
        </div>

        <footer className="pb-2 text-center text-xs text-ink-400">Your session token stays out of browser JavaScript storage.</footer>
      </section>
    </main>
  )
}
