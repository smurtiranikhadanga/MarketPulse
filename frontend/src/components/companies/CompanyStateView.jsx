const stateMessages = {
  loading: 'Loading company information…',
  empty: 'No companies are available yet.',
  unavailable: 'Company data is not connected yet.',
  notFound: 'This company could not be found.',
  error: 'Company information could not be loaded.',
}

export function CompanyStateView({ state = 'unavailable', errorMessage, message, compact = false }) {
  const resolvedMessage = message || stateMessages[state] || stateMessages.unavailable

  if (state === 'loading') {
    return (
      <div role="status" aria-label="Loading company data" className={`w-full ${compact ? 'max-w-sm' : 'max-w-md'} rounded-xl border border-line bg-white p-5`}>
        <span className="sr-only">{resolvedMessage}</span>
        <div aria-hidden="true" className="space-y-3">
          <span className="block h-3 w-2/3 animate-pulse rounded-full bg-slate-100" />
          <span className="block h-3 w-1/2 animate-pulse rounded-full bg-slate-100" />
        </div>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div role="alert" className={`w-full ${compact ? 'max-w-sm' : 'max-w-md'} rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700`}>
        {errorMessage || resolvedMessage}
      </div>
    )
  }

  return (
    <div className={`w-full ${compact ? 'max-w-sm' : 'max-w-md'} rounded-xl border border-line bg-white px-5 py-7 text-center`}>
      <span aria-hidden="true" className="mx-auto grid size-10 place-items-center rounded-xl bg-slate-50 text-ink-500 ring-1 ring-inset ring-line">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5">
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 7h2m4 0h2M8 11h2m4 0h2M10 21v-5h4v5" />
        </svg>
      </span>
      <p className="mt-3 text-sm font-medium text-ink-700">{resolvedMessage}</p>
    </div>
  )
}
