import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { getNavigationForRole } from '../config/navigation.js'
import { roles } from '../config/roles.js'
import { Brand } from '../components/Brand.jsx'
import { NavigationPreview } from '../components/NavigationPreview.jsx'
import { NavLinkItem } from '../components/NavLinkItem.jsx'

function SidebarContent({ role, onNavigate, navigationId }) {
  const items = getNavigationForRole(role)
  const sections = [...new Set(items.map((item) => item.section))]

  return (
    <>
      <div className="px-5 py-6"><Brand onNavigate={onNavigate} /></div>
      <nav id={navigationId} aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-3 pb-5">
        {sections.map((section) => (
          <div key={section}>
            <h2 className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">{section}</h2>
            <div className="space-y-1">
              {items.filter((item) => item.section === section).map((item) => (
                <NavLinkItem key={item.path} item={item} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-5 py-4 text-xs leading-5 text-ink-500">
        Navigation preview only. Access must be enforced by the backend.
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

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-semibold focus:text-brand-700 focus:shadow-lg"
      >
        Skip to main content
      </a>

      <aside className="hidden min-h-screen border-r border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <SidebarContent role={role} navigationId="desktop-navigation" />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            className="absolute inset-0 size-full bg-ink-950/40"
            onClick={closeMobileNavigation}
          />
          <aside
            id="mobile-navigation"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            tabIndex={-1}
            className="relative flex h-full w-[min(84vw,300px)] flex-col bg-white shadow-xl"
          >
            <div className="flex justify-end px-4 pt-3">
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close navigation"
                onClick={closeMobileNavigation}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
            <SidebarContent role={role} onNavigate={closeMobileNavigation} navigationId="mobile-navigation-links" />
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuTriggerRef}
              id="mobile-navigation-trigger"
              aria-label="Open navigation"
              aria-controls={mobileOpen ? 'mobile-navigation' : undefined}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-line text-ink-700 hover:bg-slate-50 lg:hidden"
            >
              <span aria-hidden="true" className="text-xl leading-none">☰</span>
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-950">Sales &amp; marketing intelligence</p>
              <p className="hidden text-xs text-ink-500 sm:block">A shared view of accounts and engagement</p>
            </div>
          </div>
          <NavigationPreview role={role} onRoleChange={setRole} />
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          <div className="mb-5 text-xs text-ink-500" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-brand-700">Workspace</Link>
            {location.pathname !== '/' && <span> / {location.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ')}</span>}
          </div>
          <Outlet />
        </main>
        <footer className="px-4 pb-6 text-center text-xs text-ink-500 sm:px-6 lg:px-8">
          MarketPulse · Frontend foundation
        </footer>
      </div>
    </div>
  )
}
