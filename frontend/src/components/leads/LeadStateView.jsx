const stateMessages = {
  loading: 'Loading leads…',
  empty: 'No leads are available yet.',
  noResults: 'No leads match the current criteria.',
  unavailable: 'Lead data is not connected yet.',
  error: 'Lead information could not be loaded.',
}

export function LeadStateView({ state = 'unavailable', errorMessage, message }) {
  const resolvedMessage = message || stateMessages[state] || stateMessages.unavailable

  if (state === 'loading') {
    return (
      <div role="status" aria-label="Loading leads" className="w-full max-w-md rounded-xl border border-line bg-white p-5">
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
      <div role="alert" className="w-full max-w-md rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        {errorMessage || resolvedMessage}
      </div>
    )
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-line bg-white px-5 py-7 text-center">
      <span aria-hidden="true" className="mx-auto grid size-10 place-items-center rounded-xl bg-slate-50 text-ink-500 ring-1 ring-inset ring-line">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z" />
          <path d="M4 5.5v16M8 7h8M8 11h7" />
        </svg>
      </span>
      <p className="mt-3 text-sm font-medium text-ink-700">{resolvedMessage}</p>
    </div>
  )
}
