import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { getNavigationForRole } from '../config/navigation.js'
import { roles } from '../config/roles.js'
import { Brand } from '../components/Brand.jsx'
import { NavigationPreview } from '../components/NavigationPreview.jsx'
import { NavLinkItem } from '../components/NavLinkItem.jsx'

function getRoleInitials(role) {
  return role
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function SidebarContent({ role, onNavigate, navigationId }) {
  const items = getNavigationForRole(role)
  const sections = [...new Set(items.map((item) => item.section))]
  const roleInitials = getRoleInitials(role)

  return (
    <>
      <div className="flex h-[68px] shrink-0 items-center border-b border-sidebar-border px-5">
        <Brand onNavigate={onNavigate} />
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
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-600/25 text-xs font-bold text-brand-100 ring-1 ring-inset ring-brand-500/30"
          >
            {roleInitials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-sidebar-muted/75">
              Preview profile
            </p>
            <p className="truncate text-[13px] font-semibold text-white">{role}</p>
          </div>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="size-4 shrink-0 text-sidebar-muted transition-transform group-hover:translate-x-0.5 group-hover:text-white"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="m7.5 5 5 5-5 5" />
          </svg>
        </Link>
        <p className="px-1 text-[11px] leading-4 text-sidebar-muted/75">
          Navigation preview only. Backend authorization remains required.
        </p>
      </div>
    </>
  )
}

export function AppLayout() {
  const [role, setRole] = useState(roles.ADMIN)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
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

  const routeLabel = location.pathname === '/'
    ? 'Dashboard'
    : location.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ')
  const roleInitials = getRoleInitials(role)

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-brand-700 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside className="hidden min-h-screen border-r border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <SidebarContent role={role} navigationId="desktop-navigation" />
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
            <SidebarContent role={role} onNavigate={closeMobileNavigation} navigationId="mobile-navigation-links" />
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
              <Link to="/" className="font-medium text-ink-500 transition-colors hover:text-brand-700">
                Workspace
              </Link>
              <span aria-hidden="true" className="text-ink-400">/</span>
              <span className="truncate font-semibold capitalize text-ink-950">{routeLabel}</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <NavigationPreview role={role} onRoleChange={setRole} />

            <div className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />

            <Link
              to="/profile"
              aria-label={`Profile (${role} preview)`}
              className="group flex items-center gap-2.5 rounded-lg p-1 pr-2 transition-colors hover:bg-slate-50"
            >
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 ring-1 ring-inset ring-brand-600/20"
              >
                {roleInitials}
              </span>
              <span className="hidden text-left md:block">
                <span className="block text-[12.5px] font-semibold leading-tight text-ink-950 group-hover:text-brand-700">
                  {role}
                </span>
                <span className="block text-[11px] leading-tight text-ink-500">Preview account</span>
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
