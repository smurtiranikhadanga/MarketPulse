export const dashboardStatusMeta = {
  success: {
    label: 'Analytics ready',
    badgeClass: 'border-emerald-600/35 bg-emerald-100/70 text-emerald-400',
    dotClass: 'bg-emerald-600',
    message: 'Analytics data is available.',
  },
  loading: {
    label: 'Loading analytics',
    badgeClass: 'border-brand-100 bg-brand-50 text-brand-400',
    dotClass: 'bg-brand-600 animate-pulse',
    message: 'Fetching authorized dashboard analytics...',
  },
  empty: {
    label: 'No records yet',
    badgeClass: 'border-line-strong bg-surface text-ink-700',
    dotClass: 'bg-ink-400',
    message: 'No records are available for this view.',
  },
  error: {
    label: 'Analytics unavailable',
    badgeClass: 'border-rose-600/35 bg-rose-100/70 text-rose-400',
    dotClass: 'bg-rose-600',
    message: 'Dashboard analytics could not be loaded.',
  },
  unavailable: {
    label: 'Data source not connected',
    badgeClass: 'border-amber-600/35 bg-amber-100/80 text-amber-300',
    dotClass: 'bg-amber-600',
    message: 'Backend analytics API is not connected yet.',
  },
}

export function DashboardStateView({ state = 'unavailable', errorMessage, emptyMessage, compact = false }) {
  const meta = dashboardStatusMeta[state] ?? dashboardStatusMeta.unavailable

  if (state === 'loading') {
    return (
      <div role="status" aria-label="Loading dashboard data" className={`w-full space-y-2.5 ${compact ? '' : 'py-2'}`}>
        <div className="h-3 w-3/4 animate-pulse rounded-full bg-surface-100" />
        <div className="h-3 w-1/2 animate-pulse rounded-full bg-surface-100" />
        {!compact && <div className="h-3 w-2/3 animate-pulse rounded-full bg-surface-100" />}
        <span className="sr-only">Loading dashboard data</span>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 text-center">
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-rose-100 text-rose-400">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4.5">
            <circle cx="12" cy="12" r="9" />
            <path strokeLinecap="round" d="M12 8v4m0 4h.01" />
          </svg>
        </span>
        <p className="text-xs font-medium text-rose-400">{errorMessage || meta.message}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <span aria-hidden="true" className="grid size-9 place-items-center rounded-full border border-line bg-surface-50 text-ink-400">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4.5">
          <path d="M4 19V5m0 14h16" />
          <path d="M8 15v-3m4 3V9m4 6v-4" />
        </svg>
      </span>
      <p className="max-w-[240px] text-xs leading-5 text-ink-500">
        {state === 'empty' ? (emptyMessage || meta.message) : meta.message}
      </p>
    </div>
  )
}

