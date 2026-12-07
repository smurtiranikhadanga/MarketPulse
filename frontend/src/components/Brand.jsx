import { Link } from 'react-router-dom'

export function Brand({ onNavigate }) {
  return (
    <Link to="/" onClick={onNavigate} className="flex items-center gap-3 rounded-lg focus-visible:outline-offset-4">
      <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-brand-600 text-lg font-bold text-white shadow-sm">
        M
      </span>
      <span>
        <span className="block text-base font-bold tracking-tight text-ink-950">MarketPulse</span>
        <span className="block text-xs text-ink-500">Revenue workspace</span>
      </span>
    </Link>
  )
}
