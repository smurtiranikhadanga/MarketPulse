import { Link } from 'react-router-dom'

export function UnauthorizedPage() {
  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-rose-400">403 · Access Restricted</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-950">You do not have permission</h1>
      <p className="mt-2 text-sm leading-6 text-ink-500">
        Your current role does not have access to this workspace area. Backend authorization enforces these boundaries.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          to="/dashboard"
          className="inline-flex h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Back to Dashboard
        </Link>
        <Link
          to="/"
          className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink-700 hover:bg-surface-50"
        >
          Home
        </Link>
      </div>
    </section>
  )
}
