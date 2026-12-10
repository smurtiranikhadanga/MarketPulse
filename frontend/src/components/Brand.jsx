import { Link } from 'react-router-dom'

export function Brand({ onNavigate, to = '/' }) {
  return (
    <Link
      to={to}
      onClick={onNavigate}
      className="group flex items-center gap-3 rounded-lg focus-visible:outline-offset-4"
    >
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-600 text-white shadow-sm shadow-brand-600/30 transition-transform duration-150 group-hover:scale-[1.03]"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="size-5">
          <path d="M3 12h4l3-7 4 14 3-7h4" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-bold tracking-tight text-white">MarketPulse</span>
        <span className="block truncate text-[11px] font-medium text-sidebar-muted/80">ABM Intelligence</span>
      </span>
    </Link>
  )
}
