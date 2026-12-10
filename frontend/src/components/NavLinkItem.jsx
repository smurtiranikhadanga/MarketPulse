import { NavLink } from 'react-router-dom'

const navigationIcons = {
  Dashboard: <><rect x="3" y="3" width="7.5" height="7.5" rx="1.5" /><rect x="13.5" y="3" width="7.5" height="5" rx="1.5" /><rect x="13.5" y="10.5" width="7.5" height="10.5" rx="1.5" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" /></>,
  Companies: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h2m4 0h2M8 11h2m4 0h2M10 21v-5h4v5" /></>,
  Contacts: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0m2-9a3 3 0 0 0 0-6m1 8a4.5 4.5 0 0 1 3 4" /></>,
  Leads: <><path d="M4 19V5m0 14h16" /><path d="m7 15 4-4 3 2 5-6" /><path d="M16 7h3v3" /></>,
  Campaigns: <><path d="m4 13 13 5V6L4 11v2Zm0 0 2 6h4l-2-5" /><path d="M20 9a4 4 0 0 1 0 6" /></>,
  Tasks: <><rect x="4" y="4" width="16" height="17" rx="2" /><path d="m8 12 2.5 2.5L16 9" /></>,
  Notifications: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></>,
  'User management': <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0m3-9v6m-3-3h6" /></>,
  Profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
}

export function NavLinkItem({ item, onNavigate }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/dashboard' || item.path === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        `group relative flex min-h-10 items-center rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors duration-150 ${
          isActive
            ? 'bg-sidebar-active text-white shadow-xs ring-1 ring-inset ring-brand-500/35'
            : 'text-sidebar-muted hover:bg-sidebar-hover hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-600"
            />
          )}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`mr-3 size-[18px] shrink-0 transition-colors ${
              isActive ? 'text-brand-500' : 'text-sidebar-muted/80 group-hover:text-white'
            }`}
          >
            {navigationIcons[item.label]}
          </svg>
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}
