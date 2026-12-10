const stateMessages = {
  loading: 'Loading contacts…',
  empty: 'No contacts are available yet.',
  noResults: 'No contacts match your search.',
  unavailable: 'Contact data is not connected yet.',
  error: 'Contact information could not be loaded.',
}

export function ContactsStateView({ state = 'unavailable', errorMessage, message }) {
  const resolvedMessage = message || stateMessages[state] || stateMessages.unavailable

  if (state === 'loading') {
    return (
      <div role="status" aria-label="Loading contacts" className="w-full max-w-md rounded-xl border border-line bg-white p-5">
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
          <circle cx="9" cy="8" r="3.5" />
          <path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20M16 5.3a3.5 3.5 0 0 1 0 5.4m2 3.8a4.5 4.5 0 0 1 3 4.3V20" />
        </svg>
      </span>
      <p className="mt-3 text-sm font-medium text-ink-700">{resolvedMessage}</p>
    </div>
  )
}
