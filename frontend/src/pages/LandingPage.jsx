import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Brand } from '../components/Brand.jsx'
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const features = [
  {
    tag: 'Accounts',
    title: 'Account & Contact Intelligence',
    description: 'Centralize jewellery manufacturers, wholesalers, and retailers with linked contacts, revenue context, and sales rep ownership.',
    accent: 'text-brand-500 bg-brand-600/15 border-brand-500/30',
  },
  {
    tag: 'Intent',
    title: 'Normalized Buying Intent (0–100)',
    description: 'Score homepage, product, pricing, brochure, enquiry, and 24-hour repeat visits into Low (0–39), Medium (40–69), and High (70–100) bands.',
    accent: 'text-azure-600 bg-azure-600/15 border-azure-600/30',
  },
  {
    tag: 'Pipeline',
    title: '7-Stage Sales Lead Pipeline',
    description: 'Track opportunities across New, Contacted, Qualified, Proposal, Negotiation, Converted, and Lost with notes and follow-ups.',
    accent: 'text-emerald-600 bg-emerald-600/15 border-emerald-600/30',
  },
  {
    tag: 'ABM',
    title: 'Campaign Audience Targeting',
    description: 'Build industry, location, and minimum-intent criteria audiences via CampaignAccounts with duplicate-account prevention.',
    accent: 'text-amber-600 bg-amber-600/15 border-amber-600/30',
  },
  {
    tag: 'Analytics',
    title: 'Role-Scoped Analytics & Reports',
    description: 'Monitor real MongoDB-backed KPI trends, monthly lead generation, top industries, and exportable business reports.',
    accent: 'text-brand-500 bg-brand-600/15 border-brand-500/30',
  },
  {
    tag: 'Alerts',
    title: 'Tasks & Socket.IO Notifications',
    description: 'Assign follow-up tasks with automatic due-date Overdue derivation and receive real-time user-scoped Socket.IO alerts.',
    accent: 'text-azure-600 bg-azure-600/15 border-azure-600/30',
  },
]

const workflowSteps = [
  {
    step: '01',
    title: 'Capture Website Signals',
    detail: 'Jewellery ERP buyers browse product pages, review pricing, download brochures, or submit contact enquiries.',
  },
  {
    step: '02',
    title: 'Score & Classify Intent',
    detail: 'Backend scoring applies confirmed weights, deduplicates retries, and updates Low / Medium / High intent bands.',
  },
  {
    step: '03',
    title: 'Launch ABM Campaigns',
    detail: 'Marketing Managers select high-intent accounts via CampaignAccounts and monitor campaign metrics.',
  },
  {
    step: '04',
    title: 'Convert With Accountability',
    detail: 'Sales Managers assign team accounts and leads while Sales Representatives execute follow-up tasks.',
  },
]

export function LandingPage() {
  const { user } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [googleError, setGoogleError] = useState('')

  return (
    <div className="min-h-screen bg-[#0b1128] text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b1128]/90 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Brand to="/" subtitle="B2B Sales & Marketing Intelligence" />

          <nav aria-label="Landing navigation" className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#features" className="transition-colors hover:text-white">Features</a>
            <a href="#pillars" className="transition-colors hover:text-white">Intelligence</a>
            <a href="#how-it-works" className="transition-colors hover:text-white">How It Works</a>
            <a href="#jewellery-erp" className="transition-colors hover:text-white">Jewellery ERP</a>
            <Link to="/erp-demo" className="transition-colors hover:text-azure-600">Live ERP Demo</Link>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link
                to="/dashboard"
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition-colors hover:bg-brand-500"
              >
                Open Dashboard →
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-surface/5 hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl border border-white/15 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-surface/5 hover:text-white"
                >
                  Register
                </Link>
                <Link
                  to="/login?provider=google"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition-colors hover:bg-brand-500"
                >
                  Sign in with Google
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="grid size-10 place-items-center rounded-xl border border-white/15 text-slate-200 md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="space-y-3 border-t border-white/10 bg-[#111936] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1.5 text-sm font-medium text-slate-200">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface/5">Features</a>
              <a href="#pillars" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface/5">Intelligence</a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface/5">How It Works</a>
              <a href="#jewellery-erp" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface/5">Jewellery ERP</a>
              <Link to="/erp-demo" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-surface/5">Live ERP Demo</Link>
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
        <section className="relative overflow-hidden border-b border-white/10 px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-brand-600/20 blur-[120px]"
          />
          <div className="relative mx-auto max-w-5xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/35 bg-brand-600/15 px-3.5 py-1.5 text-xs font-semibold text-brand-100">
              <span aria-hidden="true" className="size-2 rounded-full bg-azure-600" />
              Account-Based B2B Sales &amp; Marketing Intelligence
            </span>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Prioritize High-Intent Accounts{' '}
              <span className="bg-gradient-to-r from-brand-500 to-azure-600 bg-clip-text text-transparent">
                Across Every GTM Team.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
              MarketPulse connects target companies, decision-maker contacts, real-time website buying signals,
              normalized intent scores, ABM campaigns, and sales follow-ups in one role-authorized platform.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
              {user ? (
                <Link
                  to="/dashboard"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-semibold text-white shadow-xl shadow-brand-600/30 transition-all hover:bg-brand-500"
                >
                  <span>Go to Workspace Dashboard</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <>
                  <div className="w-full max-w-[300px]">
                    <GoogleSignInButton onError={setGoogleError} redirectTo="/dashboard" />
                  </div>
                  <Link
                    to="/login"
                    className="inline-flex h-11 items-center rounded-xl border border-white/15 bg-surface/[0.04] px-5 text-sm font-semibold text-white transition-colors hover:bg-surface/[0.09]"
                  >
                    Email Sign In
                  </Link>
                </>
              )}

              <Link
                to="/erp-demo"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-azure-600/40 bg-azure-600/10 px-5 text-sm font-semibold text-azure-100 transition-colors hover:bg-azure-600/20"
              >
                Try Live ERP Signal Demo
              </Link>
            </div>

            {googleError && (
              <p role="alert" className="mx-auto mt-4 max-w-md rounded-xl border border-rose-500/30 bg-rose-1000/10 px-4 py-2.5 text-xs text-rose-200">
                {googleError}
              </p>
            )}

            <div className="mt-14 rounded-2xl border border-white/10 bg-[#111936]/90 p-5 text-left shadow-2xl sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-rose-600" />
                  <span className="size-2.5 rounded-full bg-amber-600" />
                  <span className="size-2.5 rounded-full bg-emerald-600" />
                  <span className="ml-2 text-xs font-medium text-slate-400">MarketPulse Core Architecture</span>
                </div>
                <span className="rounded-full border border-emerald-600/30 bg-emerald-600/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                  MERN · RBAC · Socket.IO · OIDC
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-surface/[0.03] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-500">Account Intelligence</p>
                  <p className="mt-2 text-lg font-bold text-white">Unified Account Graph</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Links companies, contacts, leads, activities, campaigns, and tasks with team-level ownership.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-surface/[0.03] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-azure-600">Intent Scoring</p>
                  <p className="mt-2 text-lg font-bold text-white">0–100 Explainable</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Weighted page/enquiry signals capped at 100 while preserving raw event breakdowns.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-surface/[0.03] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Authorization</p>
                  <p className="mt-2 text-lg font-bold text-white">4 Server-Enforced Roles</p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    Admin, Sales Manager, Sales Representative, and Marketing Manager backed by HttpOnly &amp; CSRF cookies.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-500">Platform Capabilities</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">Eight Connected Modules in One Workspace</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Built for full-lifecycle B2B revenue intelligence from anonymous visitor tracking to closed-won ERP adoption.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-2xl border border-white/10 bg-[#111936] p-6 transition-colors hover:border-brand-500/45"
              >
                <span className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-semibold ${feature.accent}`}>
                  {feature.tag}
                </span>
                <h3 className="mt-4 text-lg font-bold text-white">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{feature.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="pillars" className="border-t border-white/10 bg-[#0d1430] px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-2">
            <article className="rounded-2xl border border-white/10 bg-[#111936] p-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-500">Account Intelligence &amp; Lead Intent Scoring</p>
              <h3 className="mt-2 text-xl font-bold text-white">Transparent Buying Signal Attribution</h3>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Every website interaction is recorded with a session ID and deduplicated via <code className="rounded bg-surface/10 px-1.5 py-0.5 text-xs">sourceEventId</code>.
                Raw activity points are preserved for auditability while the company&apos;s final score is normalized via <code className="rounded bg-surface/10 px-1.5 py-0.5 text-xs">Math.min(rawPoints, 100)</code>.
              </p>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center text-xs">
                <div className="rounded-xl border border-white/10 bg-[#0b1128] p-3">
                  <p className="font-bold text-slate-300">0–39</p>
                  <p className="mt-1 text-slate-400">Low Intent</p>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-1000/10 p-3">
                  <p className="font-bold text-amber-400">40–69</p>
                  <p className="mt-1 text-amber-200">Medium Intent</p>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-1000/10 p-3">
                  <p className="font-bold text-emerald-400">70–100</p>
                  <p className="mt-1 text-emerald-200">High Intent</p>
                </div>
              </div>
            </article>

            <article className="rounded-2xl border border-white/10 bg-[#111936] p-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-azure-600">Campaign Management &amp; Analytics Overview</p>
              <h3 className="mt-2 text-xl font-bold text-white">Targeted Outreach &amp; Executive Visibility</h3>
              <p className="mt-3 text-sm leading-6 text-slate-300">
                Marketing Managers define target industry, location, and minimum intent score thresholds to populate
                <code className="rounded bg-surface/10 px-1.5 py-0.5 text-xs">CampaignAccounts</code> without duplicating records.
                Dashboards and exportable reports aggregate real MongoDB pipelines scoped to each user&apos;s authorization level.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {['Monthly Lead Trend', 'Stage Distribution', 'Top Industries', 'High-Intent Accounts', 'Rep Performance', 'CSV Reports'].map((pill) => (
                  <span key={pill} className="rounded-full border border-white/15 bg-[#0b1128] px-3 py-1.5 font-medium text-slate-200">
                    {pill}
                  </span>
                ))}
              </div>
            </article>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-white/10 bg-[#0b1128] px-4 py-20 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-azure-600">Workflow</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">How MarketPulse Works</h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {workflowSteps.map((item) => (
                <div key={item.step} className="rounded-2xl border border-white/10 bg-[#111936] p-6">
                  <span className="text-2xl font-bold text-brand-500">{item.step}</span>
                  <h3 className="mt-3 text-base font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="jewellery-erp" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 rounded-3xl border border-brand-500/25 bg-gradient-to-br from-[#162048] to-[#0d1430] p-8 lg:grid-cols-12 lg:p-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-amber-600">Industry Use Case</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-white">
                Jewellery ERP Sales &amp; Marketing Intelligence
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-300">
                Built for B2B software teams selling ERP suites to jewellery manufacturers, bullion wholesalers, and
                multi-branch retail jewellers. Detect when an account explores pricing, downloads product datasheets,
                or submits a demo enquiry—and notify the assigned sales representative instantly.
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
                  className="inline-flex h-11 items-center rounded-xl border border-white/15 px-5 text-sm font-semibold text-slate-200 hover:bg-surface/5"
                >
                  Sign In to Workspace
                </Link>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0b1128]/90 p-5 lg:col-span-5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Approved Activity Scoring Weights
              </h3>
              <ul className="divide-y divide-white/10 text-sm">
                {[
                  ['Homepage Visit', '+5 pts'],
                  ['Product Page Visit', '+10 pts'],
                  ['Repeated Visit (24h rule)', '+10 pts'],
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

        <section className="border-t border-white/10 bg-[#111936]/70 px-4 py-16 text-center sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to explore MarketPulse?</h2>
            <p className="mt-3 text-sm text-slate-300">
              Sign in with Google or email credentials, or simulate live buyer signals on the RatnaERP demonstration site.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={user ? '/dashboard' : '/login'}
                className="inline-flex h-11 items-center rounded-xl bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-500"
              >
                {user ? 'Open Dashboard' : 'Sign In Now'}
              </Link>
              <Link
                to="/register"
                className="inline-flex h-11 items-center rounded-xl border border-white/15 px-6 text-sm font-semibold text-slate-200 hover:bg-surface/5"
              >
                Create Sales Rep Account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#080d20] px-4 py-10 sm:px-6 lg:px-8">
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
