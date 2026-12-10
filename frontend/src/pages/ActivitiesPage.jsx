import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { activitiesApi, companiesApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

const EVENT_TYPES = [
  { value: 'Homepage Visit', weight: '+5' },
  { value: 'Product Page Visit', weight: '+10' },
  { value: 'Pricing Page Visit', weight: '+20' },
  { value: 'Brochure Download', weight: '+15' },
  { value: 'Contact Form Submission', weight: '+30' },
  { value: 'Repeated Visit', weight: '+10' },
]

function formatDateTime(val) {
  if (!val) return '—'
  return new Date(val).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ActivitiesPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const isAdmin = user?.role === roles.ADMIN
  const canRecord = [roles.ADMIN, roles.SALES_MANAGER, roles.SALES_REPRESENTATIVE].includes(user?.role)

  const [activities, setActivities] = useState([])
  const [companies, setCompanies] = useState([])
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 })
  const [filters, setFilters] = useState({
    search: '',
    eventType: '',
    companyId: searchParams.get('companyId') || '',
    startDate: '',
    endDate: '',
    visitorOnly: false,
  })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [showRecordForm, setShowRecordForm] = useState(false)
  const [recordForm, setRecordForm] = useState({
    companyId: '',
    visitorId: '',
    sessionId: `sess-${Date.now()}`,
    eventType: 'Pricing Page Visit',
    visitedPage: '/pricing',
    createLead: false,
  })
  const [savingRecord, setSavingRecord] = useState(false)

  const [associateForm, setAssociateForm] = useState({ visitorId: '', companyId: '' })
  const [showAssociate, setShowAssociate] = useState(false)
  const [associating, setAssociating] = useState(false)

  const loadActivities = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await activitiesApi.list({
        search: filters.search.trim() || undefined,
        eventType: filters.eventType || undefined,
        companyId: filters.companyId || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        visitorOnly: isAdmin && filters.visitorOnly ? 'true' : undefined,
        page,
        limit: 20,
      })
      setActivities(response.data?.activities || [])
      setMeta(response.meta || { total: 0, page: 1, limit: 20, totalPages: 1 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load engagement activities.'))
    } finally {
      setLoading(false)
    }
  }, [filters, page, isAdmin])

  useEffect(() => {
    loadActivities()
  }, [loadActivities])

  useEffect(() => {
    let active = true
    companiesApi
      .list({ limit: 100 })
      .then((res) => {
        if (!active) return
        const list = res.data?.companies || []
        setCompanies(list)
        if (list.length > 0) {
          setRecordForm((prev) => ({ ...prev, companyId: prev.companyId || list[0]._id }))
          setAssociateForm((prev) => ({ ...prev, companyId: prev.companyId || list[0]._id }))
        }
      })
      .catch(() => {
        if (active) setCompanies([])
      })
    return () => {
      active = false
    }
  }, [])

  const updateFilter = (field, value) => {
    setPage(1)
    setFilters((prev) => ({ ...prev, [field]: value }))
    if (field === 'companyId') {
      const next = new URLSearchParams(searchParams)
      if (value) next.set('companyId', value)
      else next.delete('companyId')
      setSearchParams(next, { replace: true })
    }
  }

  const handleRecordSubmit = async (e) => {
    e.preventDefault()
    if (!recordForm.companyId && !recordForm.visitorId.trim()) {
      setError('Select a company or specify a visitorId.')
      return
    }
    setSavingRecord(true)
    setError('')
    setFeedback('')
    try {
      const res = await activitiesApi.record({
        companyId: recordForm.companyId || undefined,
        visitorId: recordForm.visitorId.trim() || undefined,
        sessionId: recordForm.sessionId.trim() || `sess-${Date.now()}`,
        eventType: recordForm.eventType,
        visitedPage: recordForm.visitedPage.trim() || '/',
        createLead:
          recordForm.eventType === 'Contact Form Submission' ? Boolean(recordForm.createLead) : false,
      })
      const note = res.data?.repeatWindowSuppressed
        ? 'Recorded (repeat-visit points suppressed within 24h window).'
        : res.message || 'Activity recorded and company intent score recalculated.'
      setFeedback(note)
      setShowRecordForm(false)
      setRecordForm((prev) => ({ ...prev, sessionId: `sess-${Date.now()}` }))
      await loadActivities()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to record activity.'))
    } finally {
      setSavingRecord(false)
    }
  }

  const handleAssociateSubmit = async (e) => {
    e.preventDefault()
    if (!associateForm.visitorId.trim() || !associateForm.companyId) {
      setError('Both visitorId and target company are required.')
      return
    }
    setAssociating(true)
    setError('')
    setFeedback('')
    try {
      const res = await activitiesApi.associateVisitor({
        visitorId: associateForm.visitorId.trim(),
        companyId: associateForm.companyId,
      })
      setFeedback(res.message || 'Visitor sessions associated with company.')
      setShowAssociate(false)
      setAssociateForm((prev) => ({ ...prev, visitorId: '' }))
      await loadActivities()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to associate visitor with company.'))
    } finally {
      setAssociating(false)
    }
  }

  const pagePoints = activities.reduce((sum, a) => sum + Number(a.pointsAwarded ?? 0), 0)
  const unassociatedOnPage = activities.filter((a) => !a.companyId).length

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink-950">Engagement Activities</h1>
          <p className="mt-1 text-xs text-ink-500">
            Real-time buyer signals, page-view scoring breakdown, and visitor attribution.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setShowAssociate((prev) => !prev)}
              className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3.5 text-xs font-semibold text-ink-700 hover:bg-surface-50"
            >
              {showAssociate ? 'Close Association' : 'Associate Visitor'}
            </button>
          )}
          {canRecord && (
            <button
              type="button"
              onClick={() => setShowRecordForm((prev) => !prev)}
              className="inline-flex h-9 items-center rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white shadow-2xs hover:bg-brand-700"
            >
              {showRecordForm ? 'Close Recorder' : '+ Record Signal'}
            </button>
          )}
        </div>
      </div>

      {/* Scoring Weights Reference Strip */}
      <div className="mp-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <span className="text-xs font-semibold text-ink-700">Intent Scoring Weights (Capped at 100):</span>
        <div className="flex flex-wrap items-center gap-2">
          {EVENT_TYPES.map((et) => (
            <span
              key={et.value}
              className="inline-flex items-center gap-1 rounded-full bg-surface-100 px-2.5 py-1 text-[11px] font-medium text-ink-700"
            >
              <span>{et.value}</span>
              <strong className="text-brand-600">{et.weight}</strong>
            </span>
          ))}
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Total Activities</p>
          <p className="mt-1 text-2xl font-bold text-ink-950">{meta.total}</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">Points on Page</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">+{pagePoints} pts</p>
        </div>
        <div className="mp-card p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
            {isAdmin ? 'Unassociated Visitors (Page)' : 'Scoped Events (Page)'}
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {isAdmin ? unassociatedOnPage : activities.length}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-600/35 bg-rose-100 px-4 py-3 text-xs font-medium text-rose-400">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl border border-emerald-600/35 bg-emerald-100 px-4 py-3 text-xs font-medium text-emerald-400">
          {feedback}
        </div>
      )}

      {/* Admin Visitor Association Form */}
      {isAdmin && showAssociate && (
        <form onSubmit={handleAssociateSubmit} className="mp-card space-y-3 p-5">
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <h2 className="text-sm font-bold text-ink-950">Associate Anonymous Visitor with Account</h2>
            <button type="button" onClick={() => setShowAssociate(false)} className="text-xs text-ink-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs font-medium text-ink-700">
              Visitor ID *
              <input
                type="text"
                required
                value={associateForm.visitorId}
                onChange={(e) => setAssociateForm({ ...associateForm, visitorId: e.target.value })}
                placeholder="e.g., visitor-9412"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Target Company *
              <select
                required
                value={associateForm.companyId}
                onChange={(e) => setAssociateForm({ ...associateForm, companyId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                <option value="">Select company...</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>{c.companyName}</option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={associating}
                className="h-9 w-full rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
              >
                {associating ? 'Associating...' : 'Associate & Recalculate Intent'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Record Signal Form */}
      {canRecord && showRecordForm && (
        <form onSubmit={handleRecordSubmit} className="mp-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-line pb-2.5">
            <h2 className="text-sm font-bold text-ink-950">Record Account Engagement Signal</h2>
            <button type="button" onClick={() => setShowRecordForm(false)} className="text-xs text-ink-500">
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-xs font-medium text-ink-700">
              Company
              <select
                value={recordForm.companyId}
                onChange={(e) => setRecordForm({ ...recordForm, companyId: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                {isAdmin && <option value="">Anonymous Visitor Only</option>}
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>{c.companyName}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Event Type *
              <select
                value={recordForm.eventType}
                onChange={(e) => setRecordForm({ ...recordForm, eventType: e.target.value })}
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                {EVENT_TYPES.map((et) => (
                  <option key={et.value} value={et.value}>
                    {et.value} ({et.weight})
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Visited Page *
              <input
                type="text"
                required
                value={recordForm.visitedPage}
                onChange={(e) => setRecordForm({ ...recordForm, visitedPage: e.target.value })}
                placeholder="/pricing"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
            <label className="block text-xs font-medium text-ink-700">
              Visitor ID (optional if company set)
              <input
                type="text"
                value={recordForm.visitorId}
                onChange={(e) => setRecordForm({ ...recordForm, visitorId: e.target.value })}
                placeholder="visitor-001"
                className="mt-1 h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              />
            </label>
          </div>
          {recordForm.eventType === 'Contact Form Submission' && (
            <label className="inline-flex items-center gap-2 text-xs text-ink-700">
              <input
                type="checkbox"
                checked={recordForm.createLead}
                onChange={(e) => setRecordForm({ ...recordForm, createLead: e.target.checked })}
                className="rounded border-line-strong text-brand-600"
              />
              Automatically create a New Lead for this account
            </label>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingRecord}
              className="h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {savingRecord ? 'Recording...' : 'Record Signal'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar */}
      <div className="mp-card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="search"
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Search page path, visitorId, sessionId..."
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600 lg:col-span-2"
          />
          <select
            value={filters.eventType}
            onChange={(e) => updateFilter('eventType', e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
          >
            <option value="">All Event Types</option>
            {EVENT_TYPES.map((et) => (
              <option key={et.value} value={et.value}>{et.value}</option>
            ))}
          </select>
          <select
            value={filters.companyId}
            onChange={(e) => updateFilter('companyId', e.target.value)}
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950 outline-none focus:border-brand-600"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>{c.companyName}</option>
            ))}
          </select>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => updateFilter('startDate', e.target.value)}
            aria-label="Start date"
            className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
          />
          <div className="flex items-center justify-between gap-2">
            {isAdmin ? (
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-700">
                <input
                  type="checkbox"
                  checked={filters.visitorOnly}
                  onChange={(e) => updateFilter('visitorOnly', e.target.checked)}
                />
                Visitor-only
              </label>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => {
                setPage(1)
                setFilters({ search: '', eventType: '', companyId: '', startDate: '', endDate: '', visitorOnly: false })
                setSearchParams({}, { replace: true })
              }}
              className="h-9 rounded-lg border border-line px-3 text-xs font-medium text-ink-600 hover:bg-surface-50"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Activities Table */}
      <article className="mp-card overflow-hidden">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-xs text-ink-500">
            Loading activities...
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-semibold text-ink-900">No engagement activities recorded</p>
            <p className="mt-1 text-xs text-ink-500">
              Try clearing your filters or browse the Live ERP Demo to generate buyer signals.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Event Type</th>
                  <th className="px-4 py-3 font-semibold">Company / Visitor</th>
                  <th className="px-4 py-3 font-semibold">Visited Page</th>
                  <th className="px-4 py-3 font-semibold">Points</th>
                  <th className="px-4 py-3 font-semibold">Occurred</th>
                  {isAdmin && <th className="px-5 py-3 text-right font-semibold">Attribution</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {activities.map((act) => (
                  <tr key={act._id} className="transition hover:bg-surface-50/80">
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-ink-950">{act.eventType}</span>
                      {act.campaignId?.campaignName && (
                        <p className="mt-0.5 text-[10px] font-medium text-brand-600">
                          {act.campaignId.campaignName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {act.companyId ? (
                        <Link
                          to={`/companies/${act.companyId._id || act.companyId}`}
                          className="font-semibold text-brand-600 hover:underline"
                        >
                          {act.companyId.companyName || 'Linked Company'}
                        </Link>
                      ) : (
                        <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-400">
                          Visitor: {act.visitorId || 'Anonymous'}
                        </span>
                      )}
                      {act.companyId && act.visitorId && (
                        <p className="mt-0.5 text-[10px] text-ink-400">Visitor: {act.visitorId}</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-ink-700">{act.visitedPage}</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-400">
                        +{act.pointsAwarded ?? 0}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-500">{formatDateTime(act.occurredAt)}</td>
                    {isAdmin && (
                      <td className="px-5 py-3.5 text-right">
                        {!act.companyId && act.visitorId ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAssociateForm((prev) => ({ ...prev, visitorId: act.visitorId }))
                              setShowAssociate(true)
                            }}
                            className="rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-400 hover:bg-brand-100"
                          >
                            Associate
                          </button>
                        ) : (
                          <span className="text-[11px] text-ink-400">Attributed</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-5 py-3 text-xs text-ink-500">
          <span>
            Page <strong className="text-ink-900">{meta.page}</strong> of{' '}
            <strong className="text-ink-900">{meta.totalPages}</strong> ({meta.total} activities)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-surface-50 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= (meta.totalPages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-surface-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </footer>
      </article>
    </div>
  )
}
