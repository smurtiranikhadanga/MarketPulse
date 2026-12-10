import { NavLink } from 'react-router-dom'

const navigationIcons = {
  Dashboard: <><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" /></>,
  Companies: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h2m4 0h2M8 11h2m4 0h2M10 21v-5h4v5" /></>,
  Contacts: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20a5.5 5.5 0 0 1 11 0m2-9a3 3 0 0 0 0-6m1 8a4.5 4.5 0 0 1 3 4" /></>,
  Leads: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M8 10h8M8 14h5" /></>,
  Activities: <><path d="M3 12h4l3-7 4 14 3-7h4" /></>,
  Campaigns: <><path d="m4 13 13 5V6L4 11v2Zm0 0 2 6h4l-2-5" /><path d="M20 9a4 4 0 0 1 0 6" /></>,
  Tasks: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></>,
  Notifications: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" /></>,
  Analytics: <><path d="M4 19V5m0 14h16" /><path d="m7 15 4-4 3 2 5-6" /><path d="M16 7h3v3" /></>,
  Reports: <><path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>,
  'User Management': <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0m3-9v6m-3-3h6" /></>,
  Settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" /></>,
  Profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
}

export function NavLinkItem({ item, onNavigate, badge }) {
  return (
    <NavLink
      to={item.path}
      end={item.path === '/dashboard' || item.path === '/'}
      onClick={onNavigate}
      className={({ isActive }) =>
        `group flex min-h-[40px] items-center justify-between rounded-xl px-3.5 py-2 text-[13.5px] font-medium transition-all duration-150 ${
          isActive
            ? 'border border-brand-600/45 bg-gradient-to-r from-brand-600/35 to-brand-600/12 text-white shadow-sm shadow-brand-600/20'
            : 'border border-transparent text-sidebar-muted hover:bg-sidebar-hover hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className="flex min-w-0 items-center">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`mr-3 size-[17px] shrink-0 transition-colors ${
                isActive ? 'text-brand-400' : 'text-sidebar-muted/80 group-hover:text-white'
              }`}
            >
              {navigationIcons[item.label]}
            </svg>
            <span className="truncate">{item.label}</span>
          </span>
          <span className="flex items-center gap-1.5">
            {badge > 0 && (
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                isActive ? 'bg-brand-600 text-white' : 'bg-brand-600/30 text-brand-400'
              }`}>
                {badge > 99 ? '99+' : badge}
              </span>
            )}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`size-3.5 shrink-0 transition-colors ${
                isActive ? 'text-brand-400' : 'text-sidebar-muted/45 group-hover:text-sidebar-muted'
              }`}
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          </span>
        </>
      )}
    </NavLink>
  )
}
