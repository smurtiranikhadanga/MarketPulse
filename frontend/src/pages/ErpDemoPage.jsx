import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient, DEMO_TRACKING_KEY, getApiErrorMessage } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

function getOrCreateSessionValue(key, prefix) {
  const existing = window.sessionStorage.getItem(key)
  if (existing) return existing
  const generated = `${prefix}-${Math.random().toString(36).slice(2, 10)}`
  window.sessionStorage.setItem(key, generated)
  return generated
}

export function ErpDemoPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('home')
  const [companies, setCompanies] = useState([])
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [visitorId] = useState(() => getOrCreateSessionValue('mp_demo_visitor', 'visitor'))
  const [sessionId] = useState(() => getOrCreateSessionValue('mp_demo_session', 'sess'))
  const [eventsLog, setEventsLog] = useState([])
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '', createLead: true })
  const [statusMsg, setStatusMsg] = useState('')

  useEffect(() => {
    if (!user) return
    apiClient.get('/companies', { params: { limit: 50 } })
      .then((res) => {
        const list = res.data?.data?.companies ?? []
        setCompanies(list)
        if (list.length > 0 && !selectedCompanyId) {
          setSelectedCompanyId(list[0]._id)
        }
      })
      .catch(() => {})
  }, [user, selectedCompanyId])

  async function sendTrackedEvent(eventType, visitedPage, extra = {}) {
    setStatusMsg('')
    try {
      const sourceEventId = `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const headers = DEMO_TRACKING_KEY ? { 'X-Demo-Tracking-Key': DEMO_TRACKING_KEY } : {}

      const res = await apiClient.post(
        '/activities/track',
        {
          ...(selectedCompanyId ? { companyId: selectedCompanyId } : {}),
          visitorId,
          sessionId,
          sourceEventId,
          eventType,
          visitedPage,
          occurredAt: new Date().toISOString(),
          ...extra,
        },
        { headers },
      )

      const data = res.data?.data
      setEventsLog((prev) => [
        {
          id: sourceEventId,
          eventType,
          visitedPage,
          pointsAwarded: data?.activity?.pointsAwarded ?? 0,
          intentScore: data?.intentSummary?.intentScore,
          classification: data?.intentSummary?.intentClassification,
          repeatSuppressed: data?.repeatWindowSuppressed,
          leadCreated: Boolean(data?.leadCreated),
          time: new Date().toLocaleTimeString(),
        },
        ...prev,
      ])
      setStatusMsg(`Tracked "${eventType}" on ${visitedPage}.`)
    } catch (err) {
      setStatusMsg(getApiErrorMessage(err, 'Could not deliver tracking event. Ensure backend is running and DEMO_TRACKING_KEY matches or sign in.'))
    }
  }

  function handleNavigatePage(tab, eventType, path) {
    setActiveTab(tab)
    sendTrackedEvent(eventType, path)
  }

  async function handleContactSubmit(event) {
    event.preventDefault()
    await sendTrackedEvent('Contact Form Submission', '/erp/contact', {
      createLead: contactForm.createLead,
      metadata: {
        contactName: contactForm.name,
        email: contactForm.email,
        message: contactForm.message,
      },
    })
    setContactForm({ name: '', email: '', message: '', createLead: true })
  }

  return (
    <div className="min-h-screen bg-[#070b1e] text-white">
      <header className="border-b border-white/10 bg-[#0d1433]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">Demonstration Vendor Website</span>
            <h1 className="text-lg font-bold text-white">RatnaERP — Jewellery Business Software</h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" onClick={() => handleNavigatePage('home', 'Homepage Visit', '/erp/home')} className={`rounded-lg px-3 py-1.5 font-semibold ${activeTab === 'home' ? 'bg-brand-600 text-white' : 'bg-white/5 text-slate-200'}`}>
              Homepage (+5)
            </button>
            <button type="button" onClick={() => handleNavigatePage('product', 'Product Page Visit', '/erp/product')} className={`rounded-lg px-3 py-1.5 font-semibold ${activeTab === 'product' ? 'bg-brand-600 text-white' : 'bg-white/5 text-slate-200'}`}>
              Product (+10)
            </button>
            <button type="button" onClick={() => handleNavigatePage('pricing', 'Pricing Page Visit', '/erp/pricing')} className={`rounded-lg px-3 py-1.5 font-semibold ${activeTab === 'pricing' ? 'bg-brand-600 text-white' : 'bg-white/5 text-slate-200'}`}>
              Pricing (+20)
            </button>
            <button type="button" onClick={() => handleNavigatePage('about', 'Repeated Visit', '/erp/about')} className={`rounded-lg px-3 py-1.5 font-semibold ${activeTab === 'about' ? 'bg-brand-600 text-white' : 'bg-white/5 text-slate-200'}`}>
              Return Visit (+10 / 24h)
            </button>
            <button type="button" onClick={() => setActiveTab('contact')} className={`rounded-lg px-3 py-1.5 font-semibold ${activeTab === 'contact' ? 'bg-brand-600 text-white' : 'bg-white/5 text-slate-200'}`}>
              Contact Enquiry
            </button>
            <Link to={user ? '/dashboard' : '/'} className="ml-2 rounded-lg border border-white/15 px-3 py-1.5 font-semibold text-slate-200 hover:bg-white/5">
              {user ? 'Back to MarketPulse' : 'MarketPulse Home'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-white/10 bg-[#0d1433] p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Simulated Visitor Association</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="text-xs">
                <span className="text-slate-400">Session Visitor ID:</span>
                <p className="mt-1 font-mono text-slate-200">{visitorId}</p>
              </div>
              <label className="block text-xs text-slate-400">
                Associate With Company (optional)
                {companies.length > 0 ? (
                  <select
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#070b1e] px-2.5 text-xs text-white"
                  >
                    <option value="">Anonymous visitor only</option>
                    {companies.map((c) => <option key={c._id} value={c._id}>{c.companyName} ({c.intentScore}/100)</option>)}
                  </select>
                ) : (
                  <input
                    placeholder="Paste Company ID (or sign in to pick)"
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    className="mt-1 h-9 w-full rounded-lg border border-white/15 bg-[#070b1e] px-2.5 text-xs text-white"
                  />
                )}
              </label>
            </div>
          </div>

          <article className="rounded-2xl border border-white/10 bg-[#0d1433] p-6">
            {activeTab === 'home' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold">Jewellery ERP Built for Gold, Diamond &amp; Retail Operations</h2>
                <p className="text-sm leading-6 text-slate-300">
                  Manage karat purity tracking, karigar job-work, hallmark inventory, GST billing, and multi-branch showroom POS in one ERP suite.
                </p>
                <button
                  type="button"
                  onClick={() => sendTrackedEvent('Brochure Download', '/erp/brochure.pdf')}
                  className="rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  Download Jewellery ERP Brochure (+15 pts)
                </button>
              </div>
            )}

            {activeTab === 'product' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold">Product Modules</h2>
                <ul className="list-disc space-y-2 pl-5 text-sm text-slate-300">
                  <li>Bullion &amp; Karat Purity Ledger</li>
                  <li>Karigar Manufacturing &amp; Loss Tracking</li>
                  <li>RFID Jewellery Tagging &amp; Showroom POS</li>
                </ul>
                <button
                  type="button"
                  onClick={() => sendTrackedEvent('Brochure Download', '/erp/brochure.pdf')}
                  className="rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  Download Product Datasheet (+15 pts)
                </button>
              </div>
            )}

            {activeTab === 'pricing' && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold">Enterprise Jewellery ERP Plans</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-[#070b1e] p-4">
                    <h3 className="font-bold">Showroom Standard</h3>
                    <p className="mt-1 text-xs text-slate-400">Multi-branch billing, barcode/RFID inventory, GST compliance.</p>
                  </div>
                  <div className="rounded-xl border border-brand-500/40 bg-[#070b1e] p-4">
                    <h3 className="font-bold text-brand-500">Manufacturing Enterprise</h3>
                    <p className="mt-1 text-xs text-slate-400">Karigar workflows, diamond assortment, bullion hedging.</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="space-y-3">
                <h2 className="text-2xl font-bold">About RatnaERP</h2>
                <p className="text-sm leading-6 text-slate-300">
                  Built specifically for jewellery manufacturers, wholesalers, and retailers. Visiting this page simulates a Repeated Website Visit (scored once per 24-hour window).
                </p>
              </div>
            )}

            {activeTab === 'contact' && (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <h2 className="text-xl font-bold">Request a Jewellery ERP Demo (+30 pts)</h2>
                <input
                  required
                  placeholder="Your Name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  className="h-10 w-full rounded-lg border border-white/15 bg-[#070b1e] px-3 text-sm text-white"
                />
                <input
                  required
                  type="email"
                  placeholder="Business Email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  className="h-10 w-full rounded-lg border border-white/15 bg-[#070b1e] px-3 text-sm text-white"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Tell us about your showroom or manufacturing workflow..."
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="w-full rounded-lg border border-white/15 bg-[#070b1e] p-3 text-sm text-white"
                />
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={contactForm.createLead}
                    onChange={(e) => setContactForm({ ...contactForm, createLead: e.target.checked })}
                  />
                  Automatically create a New Lead in MarketPulse (when company selected)
                </label>
                <button type="submit" className="h-10 rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-500">
                  Submit Enquiry (+30 pts)
                </button>
              </form>
            )}
          </article>
        </div>

        <aside className="rounded-2xl border border-white/10 bg-[#0d1433] p-5 lg:col-span-5">
          <h2 className="text-sm font-bold text-white">Live MarketPulse Event Telemetry</h2>
          <p className="mt-1 text-xs text-slate-400">Real HTTP events posted to <code className="text-slate-200">/api/activities/track</code>.</p>

          {statusMsg && (
            <p role="status" className="mt-3 rounded-lg border border-brand-500/30 bg-brand-600/15 px-3 py-2 text-xs text-brand-100">
              {statusMsg}
            </p>
          )}

          <ul className="mt-4 space-y-2.5 text-xs">
            {eventsLog.length === 0 ? (
              <li className="text-slate-400">Interact with the tabs, brochure button, or enquiry form to record events.</li>
            ) : (
              eventsLog.map((evt) => (
                <li key={evt.id} className="rounded-xl border border-white/10 bg-[#070b1e] p-3">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-white">{evt.eventType}</span>
                    <span className="text-brand-500">+{evt.pointsAwarded} pts</span>
                  </div>
                  <p className="mt-1 text-slate-400">
                    {evt.visitedPage} · {evt.time}
                    {evt.repeatSuppressed ? ' · Repeat suppressed (24h window)' : ''}
                    {evt.leadCreated ? ' · Lead created' : ''}
                  </p>
                  {evt.intentScore !== undefined && (
                    <p className="mt-1 text-emerald-400">
                      Company Intent: {evt.intentScore}/100 ({evt.classification})
                    </p>
                  )}
                </li>
              ))
            )}
          </ul>
        </aside>
      </main>
    </div>
  )
}
