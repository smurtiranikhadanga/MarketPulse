export function FoundationPage({ title, description }) {
  return (
    <section aria-labelledby="page-title" className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-brand-700">MarketPulse workspace</p>
        <h1 id="page-title" className="text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-500">{description}</p>
      </div>
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 sm:p-8">
        <h2 className="text-sm font-semibold text-ink-950">Foundation route</h2>
        <p className="mt-2 text-sm leading-6 text-ink-500">
          This destination is wired into the frontend foundation. Its product workflow will be built in a later approved task.
        </p>
      </div>
    </section>
  )
}
