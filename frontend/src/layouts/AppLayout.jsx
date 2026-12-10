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

function SidebarContent({ user, onNavigate, navigationId, onLogout }) {
  const items = getNavigationForRole(user?.role)
  const sections = [...new Set(items.map((item) => item.section))]
  const initials = getInitials(user?.name || user?.role)

  return (
    <>
      <div className="flex h-[68px] shrink-0 items-center border-b border-sidebar-border px-5">
        <Brand onNavigate={onNavigate} to="/dashboard" />
      </div>

      <nav
        id={navigationId}
        aria-label="Main navigation"
        className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-3.5 py-5"
      >
        {sections.map((section) => (
          <div key={section}>
            <h2 className="px-3 pb-2 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-sidebar-muted/65">
              {section}
            </h2>
            <div className="space-y-1">
              {items
                .filter((item) => item.section === section)
                .map((item) => (
                  <NavLinkItem key={item.path} item={item} onNavigate={onNavigate} />
                ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-2.5 border-t border-sidebar-border bg-sidebar-deep/60 px-4 py-4">
        <Link
          to="/profile"
          onClick={onNavigate}
          className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 transition-colors hover:border-brand-500/40 hover:bg-white/[0.07]"
        >
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt=""
              className="size-9 shrink-0 rounded-lg object-cover ring-1 ring-white/15"
            />
          ) : (
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-600/25 text-xs font-bold text-brand-100 ring-1 ring-inset ring-brand-500/30"
            >
              {initials}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-white">{user?.name || 'Signed-in user'}</p>
            <p className="truncate text-[11px] font-medium text-sidebar-muted/80">{user?.role}</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-sidebar-muted transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
        >
          Sign out
        </button>
      </div>
    </>
  )
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const { unreadCount } = useSocket()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const menuTriggerRef = useRef(null)
  const closeButtonRef = useRef(null)
  const drawerRef = useRef(null)

  useEffect(() => {
    if (!mobileOpen) return undefined

    const drawer = drawerRef.current
    const previousBodyOverflow = document.body.style.overflow
    const previousDocumentOverflow = document.documentElement.style.overflow
    const focusableSelector = 'a[href], button:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMobileOpen(false)
        return
      }

      if (event.key !== 'Tab' || !drawer) return

      const focusableElements = [...drawer.querySelectorAll(focusableSelector)]
      const firstElement = focusableElements[0]
      const lastElement = focusableElements.at(-1)
      const focusIsOutsideDrawer = !drawer.contains(document.activeElement)

      if (!firstElement || !lastElement) {
        event.preventDefault()
        drawer.focus()
      } else if (event.shiftKey && (document.activeElement === firstElement || focusIsOutsideDrawer)) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && (document.activeElement === lastElement || focusIsOutsideDrawer)) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousDocumentOverflow

      if (window.matchMedia('(min-width: 1024px)').matches) {
        document.querySelector('#desktop-navigation a[href]')?.focus()
      } else {
        menuTriggerRef.current?.focus()
      }
    }
  }, [mobileOpen])

  useEffect(() => {
    const desktopViewport = window.matchMedia('(min-width: 1024px)')
    const closeDrawerOnDesktop = (event) => {
      if (event.matches) setMobileOpen(false)
    }

    desktopViewport.addEventListener('change', closeDrawerOnDesktop)
    return () => desktopViewport.removeEventListener('change', closeDrawerOnDesktop)
  }, [])

  function closeMobileNavigation() {
    setMobileOpen(false)
  }

  async function handleLogout() {
    setMobileOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  const routeLabel = location.pathname === '/dashboard'
    ? 'Dashboard'
    : location.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ') || 'Workspace'
  const initials = getInitials(user?.name || user?.role)

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-brand-700 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside className="hidden min-h-screen border-r border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <SidebarContent user={user} navigationId="desktop-navigation" onLogout={handleLogout} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 size-full bg-ink-950/50 backdrop-blur-[1px]"
            onClick={closeMobileNavigation}
          />
          <aside
            id="mobile-navigation"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            tabIndex={-1}
            className="relative flex h-full w-[min(84vw,290px)] flex-col bg-sidebar shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-sidebar-muted">Menu</span>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close navigation"
                onClick={closeMobileNavigation}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-sidebar-hover hover:text-white"
              >
                Close
              </button>
            </div>
            <SidebarContent
              user={user}
              onNavigate={closeMobileNavigation}
              navigationId="mobile-navigation-links"
              onLogout={handleLogout}
            />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center justify-between gap-3 border-b border-line bg-white px-4 shadow-2xs sm:px-6 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuTriggerRef}
              id="mobile-navigation-trigger"
              type="button"
              aria-label="Open navigation"
              aria-controls={mobileOpen ? 'mobile-navigation' : undefined}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="grid size-9 shrink-0 place-items-center rounded-lg border border-line-strong text-ink-700 transition-colors hover:bg-slate-50 lg:hidden"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-xs text-ink-500">
              <Link to="/dashboard" className="font-medium text-ink-500 transition-colors hover:text-brand-700">
                Workspace
              </Link>
              <span aria-hidden="true" className="text-ink-400">/</span>
              <span className="truncate font-semibold capitalize text-ink-950">{routeLabel}</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            <Link
              to="/erp-demo"
              className="hidden rounded-lg border border-line-strong bg-slate-50 px-3 py-1.5 text-xs font-semibold text-ink-700 transition-colors hover:border-brand-500/40 hover:text-brand-700 sm:inline-flex"
            >
              Jewellery ERP Demo
            </Link>

            <Link
              to="/notifications"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative grid size-9 place-items-center rounded-lg border border-line text-ink-700 transition-colors hover:border-brand-500/40 hover:bg-brand-50 hover:text-brand-700"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4.5">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 grid min-w-4.5 place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-bold leading-4 text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <div className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />

            <Link
              to="/profile"
              aria-label={`Profile (${user?.name || user?.role})`}
              className="group flex items-center gap-2.5 rounded-lg p-1 pr-2 transition-colors hover:bg-slate-50"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="size-8 shrink-0 rounded-full object-cover ring-1 ring-line-strong"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 ring-1 ring-inset ring-brand-600/20"
                >
                  {initials}
                </span>
              )}
              <span className="hidden text-left md:block">
                <span className="block max-w-[140px] truncate text-[12.5px] font-semibold leading-tight text-ink-950 group-hover:text-brand-700">
                  {user?.name || 'User'}
                </span>
                <span className="block text-[11px] leading-tight text-ink-500">{user?.role}</span>
              </span>
            </Link>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-7">
          <Outlet />
        </main>

        <footer className="border-t border-line bg-white/70 px-4 py-4 text-center text-xs text-ink-500 sm:px-6 lg:px-7">
          MarketPulse · B2B Sales &amp; Marketing Intelligence
        </footer>
      </div>
    </div>
  )
}
