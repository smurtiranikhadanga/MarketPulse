import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthProvider.jsx'

export function AuthGate() {
  const { status, sessionError, refresh } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <main className="grid min-h-screen place-items-center bg-canvas px-5" aria-live="polite"><p className="text-sm font-medium text-ink-500">Checking your session…</p></main>
  }

  if (status === 'error') {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas px-5">
        <section aria-labelledby="session-error-title" className="w-full max-w-md rounded-2xl border border-line bg-white p-6 text-center shadow-sm">
          <h1 id="session-error-title" className="text-lg font-semibold text-ink-950">Workspace unavailable</h1>
          <p className="mt-2 text-sm leading-6 text-ink-500">{sessionError || 'We could not check your session. Please try again.'}</p>
          <button type="button" onClick={refresh} className="mt-5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Try again</button>
        </section>
      </main>
    )
  }

  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
