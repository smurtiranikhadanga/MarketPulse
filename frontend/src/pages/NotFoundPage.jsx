import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-8 text-center shadow-sm sm:p-10">
      <p className="text-sm font-semibold text-brand-400">404 · Page not found</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink-950">We can’t find that page</h1>
      <p className="mt-2 text-sm leading-6 text-ink-500">The address may be incorrect or the page may have moved.</p>
      <Link to="/dashboard" className="mt-6 inline-flex min-h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">Go to dashboard</Link>
    </section>
  )
}
