import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const features = [
  {
    title: 'Account & Contact Intelligence',
    description: 'Centralize jewellery manufacturers, wholesalers, and retailers with linked contacts, revenue context, and sales rep ownership.',
    accent: 'text-brand-500 bg-brand-600/15 border-brand-500/30',
  },
  {
    title: 'Normalized Buying Intent (0–100)',
    description: 'Score homepage, product, pricing, brochure, enquiry, and 24-hour repeat visits into Low, Medium, and High intent accounts.',
    accent: 'text-azure-600 bg-azure-600/15 border-azure-600/30',
  },
  {
    title: '7-Stage Sales Lead Pipeline',
    description: 'Track opportunities from New through Contacted, Qualified, Proposal, Negotiation, Converted, or Lost with notes and follow-ups.',
    accent: 'text-emerald-600 bg-emerald-600/15 border-emerald-600/30',
  },
  {
    title: 'ABM Campaign Targeting',
    description: 'Build industry, location, and minimum-intent criteria audiences via CampaignAccounts with measurable enquiry and conversion tracking.',
    accent: 'text-amber-600 bg-amber-600/15 border-amber-600/30',
  },
  {
    title: 'Actionable Tasks & Overdue Derivation',
    description: 'Assign follow-up work tied to companies or leads with real-time Overdue status evaluation without stale database flags.',
    accent: 'text-brand-500 bg-brand-600/15 border-brand-500/30',
  },
  {
    title: 'Real-Time Socket.IO Notifications',
    description: 'Receive persisted, user-scoped alerts for high-intent surges, lead assignments, status changes, due-soon tasks, and campaign targets.',
    accent: 'text-azure-600 bg-azure-600/15 border-azure-600/30',
  },
]

const workflowSteps = [
  {
    step: '01',
    title: 'Capture ERP Website Signals',
    detail: 'Jewellery buyers browse product pages, check ERP pricing, download brochures, or submit contact enquiries.',
  },
  {
    step: '02',
    title: 'Score & Classify Intent',
    detail: 'Backend scoring applies documented event weights, prevents duplicate retries, and classifies Low / Medium / High intent.',
  },
  {
    step: '03',
    title: 'Target With Campaigns',
    detail: 'Marketing Managers select high-intent accounts via CampaignAccounts and track enquiries and conversions.',
  },
  {
    step: '04',
    title: 'Close With Sales Accountability',
    detail: 'Sales Managers assign accounts and leads while representatives complete follow-up tasks with live notifications.',
  },
]

export function LandingPage() {
  const { user } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#070b1e] text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070b1e]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-brand-600 text-white shadow-lg shadow-brand-600/30">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="size-5">
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </span>
            <span>
              <span className="block text-base font-bold tracking-tight text-white">MarketPulse</span>
              <span className="block text-[11px] font-medium text-slate-400">B2B Sales &amp; Marketing Intelligence</span>
            </span>
          </Link>

          <nav aria-label="Landing navigation" className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#features" className="transition-colors hover:text-white">Features</a>
            <a href="#how-it-works" className="transition-colors hover:text-white">How It Works</a>
            <a href="#jewellery-erp" className="transition-colors hover:text-white">Jewellery ERP</a>
            <Link to="/erp-demo" className="transition-colors hover:text-azure-600">Live ERP Demo</Link>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link
                to="/dashboard"
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition-colors hover:bg-brand-500"
              >
                Open Dashboard →
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/5 hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  to="/login?provider=google"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/25 transition-colors hover:bg-brand-500"
                >
                  <span>Sign in with Google</span>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="grid size-10 place-items-center rounded-lg border border-white/15 text-slate-200 md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-white/10 bg-[#0b112e] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-2 text-sm font-medium text-slate-200">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">Features</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">How It Works</a>
              <a href="#jewellery-erp" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">Jewellery ERP</a>
              <Link to="/erp-demo" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-white/5">Live ERP Demo</Link>
            </div>
            <div className="flex flex-col gap-2 border-t border-white/10 pt-3">
              {user ? (
                <Link to="/dashboard" className="rounded-xl bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white">
                  Open Dashboard →
                </Link>
              ) : (
                <>
                  <Link to="/login?provider=google" className="rounded-xl bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white">
                    Sign in with Google
                  </Link>
                  <Link to="/login" className="rounded-xl border border-white/15 px-4 py-2.5 text-center text-sm font-semibold text-slate-200">
                    Sign in with Email
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-white/10 px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[120px]"
          />
          <div className="relative mx-auto max-w-5xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/35 bg-brand-600/15 px-3.5 py-1.5 text-xs font-semibold text-brand-100">
              <span aria-hidden="true" className="size-2 rounded-full bg-azure-600" />
              Account-Based Sales &amp; Marketing Intelligence
            </span>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Spot High-Intent Buyers{' '}
              <span className="bg-gradient-to-r from-brand-500 to-azure-600 bg-clip-text text-transparent">
                Before Competitors Do.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              MarketPulse unifies target jewellery accounts, contacts, website buying signals, intent scoring,
              marketing campaigns, and sales follow-ups into one role-authorized workspace.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              {user ? (
                <Link
                  to="/dashboard"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-semibold text-white shadow-xl shadow-brand-600/30 transition-all hover:bg-brand-500"
                >
                  <span>Go to Dashboard</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <Link
                  to="/login?provider=google"
                  className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-brand-600 px-6 text-sm font-semibold text-white shadow-xl shadow-brand-600/30 transition-all hover:bg-brand-500"
                >
                  <span>Continue with Google</span>
                  <span aria-hidden="true">→</span>
                </Link>
              )}

              <Link
                to="/erp-demo"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-6 text-sm font-semibold text-white transition-colors hover:border-azure-600/50 hover:bg-white/[0.09]"
              >
                Try Jewellery ERP Demo Site
              </Link>
            </div>

            <div className="mt-14 rounded-2xl border border-white/10 bg-[#0d1433]/90 p-5 text-left shadow-2xl sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-rose-600" />
                  <span className="size-2.5 rounded-full bg-amber-600" />
                  <span className="size-2.5 rounded-full bg-emerald-600" />
                  <span className="ml-2 text-xs font-medium text-slate-400">MarketPulse Intelligence Architecture</span>
                </div>
                <span className="rounded-full border border-emerald-600/30 bg-emerald-600/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                  MERN + Socket.IO + OIDC
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-500">Intent Engine</p>
                  <p className="mt-2 text-lg font-bold text-white">0 – 100 Normalized</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Weighted scoring (+5 to +30) with 24h repeat-visit protection and Low / Medium / High bands.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-azure-600">Role Security</p>
                  <p className="mt-2 text-lg font-bold text-white">4 Enforced Roles</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Admin, Sales Manager, Sales Representative, and Marketing Manager backed by HttpOnly cookies &amp; CSRF.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Live Alerts</p>
                  <p className="mt-2 text-lg font-bold text-white">Real-Time Socket.IO</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    User-scoped alerts on high-intent surges, lead assignments, due tasks, and campaign targets.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">Capabilities</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Built for Account-Based GTM Execution</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Every module connects around target company accounts rather than disconnected spreadsheet rows.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-[#0d1433] p-6 transition-colors hover:border-brand-500/40"
              >
                <span className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-semibold ${feature.accent}`}>
                  Module
                </span>
                <h3 className="mt-4 text-lg font-bold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="border-y border-white/10 bg-[#0b112c] px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-azure-600">Workflow</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">How MarketPulse Works</h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {workflowSteps.map((item) => (
                <div key={item.step} className="rounded-2xl border border-white/10 bg-[#070b1e] p-6">
                  <span className="text-2xl font-bold text-brand-500">{item.step}</span>
                  <h3 className="mt-3 text-base font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="jewellery-erp" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-brand-500/25 bg-gradient-to-br from-[#121a42] to-[#0b1029] p-8 lg:grid-cols-12 lg:p-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-600">Industry Use Case</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
                Jewellery ERP Sales &amp; Marketing Intelligence
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-300">
                Designed for B2B vendors selling ERP software to jewellery manufacturers, bullion wholesalers, and
                multi-store retail jewellers. Identify which accounts visited your ERP pricing page, downloaded product
                brochures, or submitted contact enquiries—and route them immediately to the assigned sales rep.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/erp-demo"
                  className="inline-flex h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-500"
                >
                  Launch Jewellery ERP Demo →
                </Link>
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center rounded-xl border border-white/15 px-5 text-sm font-semibold text-slate-200 hover:bg-white/5"
                >
                  Sign In to Workspace
                </Link>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#070b1e]/85 p-5 lg:col-span-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Confirmed Activity Scoring Weights
              </h3>
              <ul className="divide-y divide-white/10 text-sm">
                {[
                  ['Homepage Visit', '+5 pts'],
                  ['Product Page Visit', '+10 pts'],
                  ['Repeated Website Visit (24h)', '+10 pts'],
                  ['Brochure Download', '+15 pts'],
                  ['Pricing Page Visit', '+20 pts'],
                  ['Contact Form Submission', '+30 pts'],
                ].map(([label, pts]) => (
                  <li key={label} className="flex items-center justify-between py-2.5">
                    <span className="text-slate-200">{label}</span>
                    <span className="font-semibold text-brand-500">{pts}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#050817] px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-xs text-slate-400 sm:flex-row">
          <p className="font-semibold text-slate-200">MarketPulse · B2B Sales &amp; Marketing Intelligence Platform</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/erp-demo" className="hover:text-white">Jewellery ERP Demo</Link>
            <Link to="/login" className="hover:text-white">Sign In</Link>
            <Link to="/register" className="hover:text-white">Register</Link>
            <Link to="/dashboard" className="hover:text-white">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
