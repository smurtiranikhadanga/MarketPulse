import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand.jsx'
import { NavLinkItem } from '../components/NavLinkItem.jsx'
import { getNavigationForRole } from '../config/navigation.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useSocket } from '../context/SocketContext.jsx'

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'MP'
  return parts.map((p) => p[0]).join('').slice(0, 2).toUpperCase()
}

function SidebarContent({ user, unreadCount, onNavigate, navigationId }) {
  const items = getNavigationForRole(user?.role)
  const coreItems = items.filter((item) => item.section !== 'System')
  const systemItems = items.filter((item) => item.section === 'System')
  const initials = getInitials(user?.name || user?.role)

  return (
    <>
      <div className="flex h-[70px] shrink-0 items-center px-5">
        <Brand onNavigate={onNavigate} to="/dashboard" />
      </div>

      <nav
        id={navigationId}
        aria-label="Main navigation"
        className="sidebar-scroll flex flex-1 flex-col justify-between overflow-y-auto px-3.5 py-3"
      >
        <div className="space-y-1">
          {coreItems.map((item) => (
            <NavLinkItem
              key={item.path}
              item={item}
              onNavigate={onNavigate}
              badge={item.path === '/notifications' ? unreadCount : 0}
            />
          ))}
        </div>

        <div className="mt-6 space-y-1 border-t border-sidebar-border pt-4">
          {systemItems.map((item) => (
            <NavLinkItem key={item.path} item={item} onNavigate={onNavigate} />
          ))}
          <Link
            to="/erp-demo"
            onClick={onNavigate}
            className="group flex min-h-[42px] items-center rounded-xl px-3.5 py-2 text-[13.5px] font-medium text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-white"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mr-3 size-[18px] shrink-0 text-sidebar-muted/85 group-hover:text-white">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01" />
            </svg>
            <span className="truncate">ERP Signal Demo</span>
          </Link>
        </div>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border bg-sidebar-deep/50 px-3.5 py-3.5">
        <Link
          to="/profile"
          onClick={onNavigate}
          className="group flex min-w-0 items-center justify-between gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-sidebar-hover"
        >
          <div className="flex min-w-0 items-center gap-3">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt=""
                className="size-9 shrink-0 rounded-full object-cover ring-2 ring-brand-500/35"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700"
              >
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-white">{user?.name || 'Signed-in user'}</p>
              <p className="truncate text-[11px] font-medium text-sidebar-muted">{user?.role}</p>
            </div>
          </div>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0 text-sidebar-muted group-hover:text-white">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </Link>
      </div>
    </>
  )
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const { unreadCount } = useSocket()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [globalQuery, setGlobalQuery] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const menuTriggerRef = useRef(null)
  const closeButtonRef = useRef(null)
  const drawerRef = useRef(null)
  const userMenuRef = useRef(null)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    function handleOutsideClick(event) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return undefined
    const drawer = drawerRef.current
    const previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMobileOpen(false)
        return
      }
      if (event.key !== 'Tab' || !drawer) return
      const focusable = [...drawer.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      const first = focusable[0]
      const last = focusable.at(-1)
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousBodyOverflow
      menuTriggerRef.current?.focus()
    }
  }, [mobileOpen])

  useEffect(() => {
    const desktopViewport = window.matchMedia('(min-width: 1024px)')
    const closeDrawer = (e) => { if (e.matches) setMobileOpen(false) }
    desktopViewport.addEventListener('change', closeDrawer)
    return () => desktopViewport.removeEventListener('change', closeDrawer)
  }, [])

  async function handleLogout() {
    setMobileOpen(false)
    setMenuOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  function handleGlobalSearch(event) {
    event.preventDefault()
    const trimmed = globalQuery.trim()
    if (!trimmed) return
    const targetPath = user?.role === 'Marketing Manager' ? '/campaigns' : '/companies'
    navigate(`${targetPath}?search=${encodeURIComponent(trimmed)}`)
  }

  const initials = getInitials(user?.name || user?.role)

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-brand-700 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside className="hidden min-h-screen border-r border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <SidebarContent user={user} unreadCount={unreadCount} navigationId="desktop-navigation" />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 size-full bg-ink-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            id="mobile-navigation"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            tabIndex={-1}
            className="relative flex h-full w-[min(84vw,280px)] flex-col bg-sidebar shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-sidebar-muted">Navigation</span>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-sidebar-hover hover:text-white"
              >
                Close
              </button>
            </div>
            <SidebarContent
              user={user}
              unreadCount={unreadCount}
              onNavigate={() => setMobileOpen(false)}
              navigationId="mobile-navigation-links"
            />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center justify-between gap-4 border-b border-sidebar-border bg-sidebar/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              ref={menuTriggerRef}
              id="mobile-navigation-trigger"
              type="button"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-line-strong bg-surface text-ink-700 hover:bg-surface-50 lg:hidden"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>

            <form onSubmit={handleGlobalSearch} className="relative w-full max-w-[380px]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                aria-label="Search companies and workspace"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder={user?.role === 'Marketing Manager' ? 'Search campaigns or target accounts...' : 'Search'}
                className="h-9 w-full rounded-xl border border-line bg-surface-50 pl-10 pr-4 text-xs text-ink-950 placeholder:text-ink-400 transition-colors focus:border-brand-500 focus:bg-surface focus:outline-none"
              />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-line bg-surface-50 px-3 py-1.5 sm:flex">
              <span className="grid size-5 place-items-center rounded-md bg-brand-600/25 text-[10px] font-bold text-brand-400">
                MP
              </span>
              <span className="text-xs font-medium text-ink-800">{user?.role}</span>
              {unreadCount > 0 && (
                <span className="grid size-4 place-items-center rounded-full bg-rose-600 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </div>

            <Link
              to="/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative grid size-9 place-items-center rounded-xl text-ink-600 transition-colors hover:bg-surface-50 hover:text-white"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-rose-600 px-1 text-[9px] font-bold leading-4 text-white ring-2 ring-sidebar">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Account menu"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full p-0.5 transition-shadow hover:ring-2 hover:ring-brand-500/35"
              >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="size-8 rounded-full object-cover ring-1 ring-line-strong" />
                ) : (
                  <span className="grid size-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-400 ring-1 ring-inset ring-brand-600/40">
                    {initials}
                  </span>
                )}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-line bg-surface p-2 shadow-2xl shadow-black/50"
                >
                  <div className="border-b border-line px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-ink-950">{user?.name || 'User'}</p>
                    <p className="truncate text-xs text-ink-500">{user?.email}</p>
                    <span className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-[10.5px] font-semibold text-brand-400">
                      {user?.role}
                    </span>
                  </div>
                  <div className="py-1 text-xs font-medium text-ink-700">
                    <Link to="/profile" role="menuitem" className="block rounded-lg px-3 py-2 hover:bg-surface-50 hover:text-white">
                      Profile
                    </Link>
                    <Link to="/settings" role="menuitem" className="block rounded-lg px-3 py-2 hover:bg-surface-50 hover:text-white">
                      Settings
                    </Link>
                    <Link to="/erp-demo" role="menuitem" className="block rounded-lg px-3 py-2 hover:bg-surface-50 hover:text-white">
                      Jewellery ERP Signal Demo
                    </Link>
                  </div>
                  <div className="border-t border-line pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-400 hover:bg-rose-100"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>

        <footer className="border-t border-line bg-sidebar/60 px-4 py-3.5 text-center text-xs text-ink-500 sm:px-6 lg:px-8">
          MarketPulse · B2B Sales &amp; Marketing Intelligence Platform
        </footer>
      </div>
    </div>
  )
}
