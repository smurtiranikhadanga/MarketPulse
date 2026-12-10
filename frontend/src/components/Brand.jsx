import { Link } from 'react-router-dom'

export function Brand({ onNavigate, to = '/dashboard', subtitle = '' }) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className="group flex items-center gap-3 rounded-xl focus-visible:outline-offset-4"
    >
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-600/35 transition-transform duration-150 group-hover:scale-[1.03]"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
          <path d="M4 18V7l4.5 6L13 7l3.5 5L20 6v12" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[17px] font-bold tracking-tight text-white">MarketPulse</span>
        {subtitle && <span className="block truncate text-[11px] font-medium text-sidebar-muted">{subtitle}</span>}
      </span>
    </Link>
  )
}
