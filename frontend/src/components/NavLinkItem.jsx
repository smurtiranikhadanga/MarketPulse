import { NavLink } from 'react-router-dom'

export function NavLinkItem({ item, onNavigate }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        `flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
          isActive
            ? 'bg-brand-100 text-brand-700'
            : 'text-ink-700 hover:bg-slate-100 hover:text-ink-950'
        }`
      }
    >
      {item.label}
    </NavLink>
  )
}
