import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { companiesApi } from '../api/services.js'
import { classifyIntentScore } from '../components/companies/intentScore.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

function formatCurrency(val) {
  if (val === undefined || val === null || val === '') return '—'
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val)
}

function formatDate(val) {
  if (!val) return '—'
  return new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

export function ConnectedCompanyDetailsPage() {
  const { companyId } = useParams()
  const { user } = useAuth()
  const canEdit = user?.role === roles.ADMIN || user?.role === roles.SALES_MANAGER

  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editingStatus, setEditingStatus] = useState(false)
  const [statusValue, setStatusValue] = useState('Prospect')
  const [saving, setSaving] = useState(false)

  const loadDetails = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await companiesApi.getById(companyId)
      setDetails(data)
      setStatusValue(data?.company?.status || 'Prospect')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load company details.'))
    } finally {
      setLoading(false)
    }
  }, [companyId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const handleStatusUpdate = async () => {
    setSaving(true)
    try {
      await companiesApi.update(companyId, { status: statusValue })
      setEditingStatus(false)
      await loadDetails()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to update company status.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mp-card flex h-48 items-center justify-center text-xs text-ink-500">
        Loading account intelligence...
      </div>
    )
  }

  if (error || !details?.company) {
    return (
      <div className="space-y-4">
        <Link to="/companies" className="inline-flex items-center text-xs font-semibold text-brand-600 hover:underline">
          ← Back to Companies
        </Link>
        <div className="rounded-xl border border-rose-600/35 bg-rose-100 px-4 py-3 text-xs font-medium text-rose-400">
          {error || 'Company record not found.'}
        </div>
      </div>
    )
  }

  const { company, contacts = [], leads = [], activities = [], intentSummary, tasks = [] } = details
  const score = Number(intentSummary?.intentScore ?? company.intentScore ?? 0)
  const rawPoints = Number(intentSummary?.rawPoints ?? score)
  const band = classifyIntentScore(score)
  const breakdown = intentSummary?.breakdown || []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/companies" className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline">
          ← Back to Companies
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/activities?companyId=${company._id}`}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-surface-50"
          >
            View All Activities
          </Link>
          <Link
            to="/tasks"
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
          >
            Manage Tasks
          </Link>
        </div>
      </div>

      {/* Hero Account Profile */}
      <section className="mp-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-ink-950">{company.companyName}</h1>
              <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-400">
                {company.status}
              </span>
              {company.companySize && (
                <span className="inline-flex rounded-full bg-surface-100 px-2.5 py-0.5 text-xs font-medium text-ink-700">
                  {company.companySize}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-ink-500">
              {company.industry || 'Unspecified industry'} · {company.location || 'Location unspecified'}
              {company.website && (
                <>
                  {' '}·{' '}
                  <a
                    href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-brand-600 hover:underline"
                  >
                    {company.website}
                  </a>
                </>
              )}
            </p>
            {company.description && (
              <p className="mt-3 max-w-2xl text-xs leading-relaxed text-ink-700">{company.description}</p>
            )}
          </div>

          {canEdit && (
            <div className="flex items-center gap-2">
              {editingStatus ? (
                <>
                  <select
                    value={statusValue}
                    onChange={(e) => setStatusValue(e.target.value)}
                    className="h-8 rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink-900"
                  >
                    <option value="Prospect">Prospect</option>
                    <option value="Customer">Customer</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleStatusUpdate}
                    className="h-8 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingStatus(false)}
                    className="h-8 rounded-lg border border-line px-2.5 text-xs text-ink-600"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingStatus(true)}
                  className="h-8 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-700 hover:bg-surface-50"
                >
                  Change Status
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Assigned Sales Rep</p>
            <p className="mt-1 text-sm font-semibold text-ink-900">
              {company.assignedSalesRepId?.name || 'Unassigned'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Employees</p>
            <p className="mt-1 text-sm font-semibold text-ink-900">{company.employeeCount ?? '—'}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Annual Revenue</p>
            <p className="mt-1 text-sm font-semibold text-ink-900">{formatCurrency(company.annualRevenue)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Tracked Signals</p>
            <p className="mt-1 text-sm font-semibold text-ink-900">{activities.length} activities</p>
          </div>
        </div>
      </section>

      {/* Explainable Intent Score Card + Contacts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="mp-card p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-950">Buyer Intent Breakdown</h2>
            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              band === 'High'
                ? 'bg-emerald-100 text-emerald-400'
                : band === 'Medium'
                  ? 'bg-amber-100 text-amber-400'
                  : 'bg-surface-100 text-ink-600'
            }`}>
              {intentSummary?.intentClassification || `${band} Intent`}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <div>
              <span className="text-3xl font-bold text-ink-950">{score}</span>
              <span className="text-sm font-medium text-ink-400"> / 100</span>
            </div>
            <p className="text-xs text-ink-500">
              Raw points: <strong className="text-ink-900">{rawPoints}</strong>
              {rawPoints > 100 && ' (normalized to 100)'}
            </p>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-surface-100">
            <div
              className={`h-full rounded-full ${
                band === 'High' ? 'bg-emerald-1000' : band === 'Medium' ? 'bg-amber-1000' : 'bg-brand-600'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
            />
          </div>

          <div className="mt-5 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              Explainable Contributions
            </p>
            {breakdown.length === 0 ? (
              <p className="text-xs text-ink-500">No intent-scoring activities recorded yet.</p>
            ) : (
              breakdown.map((item) => (
                <div
                  key={item.eventType}
                  className="flex items-center justify-between rounded-lg bg-surface-50 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-ink-900">{item.eventType}</span>
                    <span className="ml-2 text-ink-500">× {item.count}</span>
                  </div>
                  <span className="font-bold text-brand-600">+{item.points} pts</span>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="mp-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-950">Stakeholder Contacts ({contacts.length})</h2>
            <Link to="/contacts" className="text-xs font-semibold text-brand-600 hover:underline">
              All Contacts →
            </Link>
          </div>
          {contacts.length === 0 ? (
            <p className="mt-4 text-xs text-ink-500">No contacts recorded for this account yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-line">
              {contacts.map((ct) => (
                <div key={ct._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-ink-950">
                      {ct.firstName} {ct.lastName}
                    </p>
                    <p className="text-ink-500">{ct.designation || 'Role unspecified'}</p>
                  </div>
                  <div className="text-right text-ink-600">
                    <p>{ct.email}</p>
                    {ct.phone && <p className="text-[11px] text-ink-400">{ct.phone}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      {/* Leads, Activities, and Tasks */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <article className="mp-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-950">Leads ({leads.length})</h2>
            <Link to="/leads" className="text-xs font-semibold text-brand-600 hover:underline">Manage</Link>
          </div>
          {leads.length === 0 ? (
            <p className="mt-4 text-xs text-ink-500">No leads linked to this account.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {leads.map((lead) => (
                <div key={lead._id} className="rounded-lg border border-line p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-ink-950">
                      {lead.contactId
                        ? `${lead.contactId.firstName} ${lead.contactId.lastName}`
                        : 'Account Lead'}
                    </p>
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-400">
                      {lead.status}
                    </span>
                  </div>
                  <p className="mt-1 text-ink-500">
                    Owner: {lead.assignedToUserId?.name || 'Unassigned'} · {formatCurrency(lead.estimatedValue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="mp-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-950">Recent Activities ({activities.length})</h2>
            <Link to={`/activities?companyId=${company._id}`} className="text-xs font-semibold text-brand-600 hover:underline">
              Explore
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="mt-4 text-xs text-ink-500">No engagement activities recorded yet.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {activities.slice(0, 6).map((act) => (
                <div key={act._id} className="rounded-lg bg-surface-50 px-3 py-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink-900">{act.eventType}</span>
                    <span className="font-bold text-emerald-600">+{act.pointsAwarded} pts</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-ink-500">
                    {act.visitedPage || '—'} · {formatDate(act.occurredAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="mp-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink-950">Account Tasks ({tasks.length})</h2>
            <Link to="/tasks" className="text-xs font-semibold text-brand-600 hover:underline">All Tasks</Link>
          </div>
          {tasks.length === 0 ? (
            <p className="mt-4 text-xs text-ink-500">No follow-up tasks scheduled.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {tasks.map((t) => {
                const eff = t.effectiveStatus || t.status
                return (
                  <div key={t._id} className="rounded-lg border border-line p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-ink-950">{t.title}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        eff === 'Overdue'
                          ? 'bg-rose-100 text-rose-400'
                          : eff === 'Completed'
                            ? 'bg-emerald-100 text-emerald-400'
                            : 'bg-amber-100 text-amber-400'
                      }`}>
                        {eff}
                      </span>
                    </div>
                    <p className="mt-1 text-ink-500">
                      Due {formatDate(t.dueAt)} · {t.assignedToUserId?.name || 'Unassigned'}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </article>
      </div>
    </div>
  )
}
