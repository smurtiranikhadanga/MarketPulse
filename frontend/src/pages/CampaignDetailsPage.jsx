import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getApiErrorMessage } from '../api/client.js'
import { campaignsApi, companiesApi } from '../api/services.js'
import { roles } from '../config/roles.js'
import { useAuth } from '../context/AuthContext.jsx'

export function CampaignDetailsPage() {
  const { campaignId } = useParams()
  const { user } = useAuth()
  const canManage = user?.role === roles.ADMIN || user?.role === roles.MARKETING_MANAGER

  const [details, setDetails] = useState(null)
  const [allCompanies, setAllCompanies] = useState([])
  const [selectedCompanyId, setSelectedCompanyId] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const loadCampaign = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await campaignsApi.getById(campaignId)
      setDetails(data)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load campaign details.'))
    } finally {
      setLoading(false)
    }
  }, [campaignId])

  useEffect(() => {
    loadCampaign()
  }, [loadCampaign])

  useEffect(() => {
    if (!canManage) return
    let active = true
    companiesApi
      .list({ limit: 100 })
      .then((res) => {
        if (active) {
          const list = res.data?.companies || []
          setAllCompanies(list)
          if (list.length > 0) setSelectedCompanyId((prev) => prev || list[0]._id)
        }
      })
      .catch(() => {
        if (active) setAllCompanies([])
      })
    return () => {
      active = false
    }
  }, [canManage])

  const handleMatchCriteria = async () => {
    setBusy(true)
    setError('')
    setFeedback('')
    try {
      const res = await campaignsApi.addAccounts(campaignId, { matchCriteria: true })
      setFeedback(res.message || 'Matched audience accounts added.')
      await loadCampaign()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to match accounts by criteria.'))
    } finally {
      setBusy(false)
    }
  }

  const handleAddManual = async (e) => {
    e.preventDefault()
    if (!selectedCompanyId) return
    setBusy(true)
    setError('')
    setFeedback('')
    try {
      const res = await campaignsApi.addAccounts(campaignId, { companyIds: [selectedCompanyId] })
      setFeedback(res.message || 'Account added to campaign.')
      await loadCampaign()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to add company to campaign.'))
    } finally {
      setBusy(false)
    }
  }

  const handleRemoveAccount = async (companyId) => {
    setBusy(true)
    setError('')
    setFeedback('')
    try {
      await campaignsApi.removeAccount(campaignId, companyId)
      setFeedback('Company removed from campaign.')
      await loadCampaign()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to remove account from campaign.'))
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="mp-card flex h-48 items-center justify-center text-xs text-ink-500">
        Loading campaign intelligence...
      </div>
    )
  }

  if (error && !details?.campaign) {
    return (
      <div className="space-y-4">
        <Link to="/campaigns" className="text-xs font-semibold text-brand-600 hover:underline">
          ← Back to Campaigns
        </Link>
        <div className="rounded-xl border border-rose-600/35 bg-rose-100 px-4 py-3 text-xs font-medium text-rose-400">
          {error}
        </div>
      </div>
    )
  }

  const { campaign, accounts = [], matchingCompanies = [], metrics = {} } = details || {}
  const attachedIds = new Set(accounts.map((a) => String(a.companyId?._id || a.companyId)))
  const availableToAdd = allCompanies.filter((c) => !attachedIds.has(String(c._id)))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/campaigns" className="text-xs font-semibold text-brand-600 hover:underline">
          ← Back to Campaigns
        </Link>
        <span className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-400">
          {campaign?.status}
        </span>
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

      {/* Overview & Attribution-grounded metrics */}
      <section className="mp-card p-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink-950">{campaign?.campaignName}</h1>
        <p className="mt-1 text-xs text-ink-500">
          {campaign?.description || 'Target company selection and explicit attribution tracking.'}
        </p>

        <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium text-ink-600">
          <span className="rounded-full bg-surface-100 px-3 py-1">
            Industry: {campaign?.targetIndustry || 'Any'}
          </span>
          <span className="rounded-full bg-surface-100 px-3 py-1">
            Location: {campaign?.targetLocation || 'Any'}
          </span>
          <span className="rounded-full bg-surface-100 px-3 py-1">
            Min Intent Score: {campaign?.minimumIntentScore ?? 'None'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4 sm:grid-cols-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Targeted Accounts</p>
            <p className="mt-1 text-2xl font-bold text-ink-950">{metrics.targetedCompanies ?? 0}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Attributed Enquiries</p>
            <p className="mt-1 text-2xl font-bold text-brand-600">{metrics.enquiries ?? 0}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Converted Leads</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">{metrics.convertedLeads ?? 0}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Conversion Rate</p>
            <p className="mt-1 text-2xl font-bold text-ink-950">{metrics.conversionRate ?? 0}%</p>
          </div>
        </div>
      </section>

      {/* Audience Controls */}
      {canManage && (
        <section className="mp-card grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
          <div className="space-y-2 border-b border-line pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-5">
            <h2 className="text-sm font-bold text-ink-950">Criteria-Based Selection</h2>
            <p className="text-xs text-ink-500">
              {matchingCompanies.length} account(s) match this campaign&apos;s industry, location, and intent criteria.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleMatchCriteria}
              className="mt-1 h-9 rounded-lg bg-brand-600 px-4 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy ? 'Applying...' : 'Add All Criteria-Matched Accounts'}
            </button>
          </div>

          <form onSubmit={handleAddManual} className="space-y-2">
            <h2 className="text-sm font-bold text-ink-950">Manual Account Selection</h2>
            <p className="text-xs text-ink-500">
              Add an individual company without duplicating existing campaign associations.
            </p>
            <div className="flex gap-2">
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink-950"
              >
                {availableToAdd.length === 0 ? (
                  <option value="">All visible accounts already targeted</option>
                ) : (
                  availableToAdd.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.companyName} (Intent: {c.intentScore ?? 0})
                    </option>
                  ))
                )}
              </select>
              <button
                type="submit"
                disabled={busy || availableToAdd.length === 0}
                className="h-9 rounded-lg border border-brand-600 px-4 text-xs font-semibold text-brand-600 hover:bg-brand-50 disabled:opacity-50"
              >
                Add Account
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Targeted Accounts Table */}
      <article className="mp-card overflow-hidden">
        <header className="border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink-950">Targeted Accounts ({accounts.length})</h2>
        </header>
        {accounts.length === 0 ? (
          <p className="p-6 text-xs text-ink-500">
            No companies have been attached to this campaign yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-line bg-surface-50 text-[11px] uppercase tracking-wider text-ink-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Company</th>
                  <th className="px-4 py-3 font-semibold">Industry &amp; Location</th>
                  <th className="px-4 py-3 font-semibold">Intent Score</th>
                  <th className="px-4 py-3 font-semibold">Selection Method</th>
                  {canManage && <th className="px-5 py-3 text-right font-semibold">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {accounts.map((item) => {
                  const comp = item.companyId || {}
                  return (
                    <tr key={item._id || comp._id} className="hover:bg-surface-50/70">
                      <td className="px-5 py-3.5 font-semibold text-ink-950">
                        {comp.companyName || 'Company'}
                      </td>
                      <td className="px-4 py-3.5 text-ink-600">
                        {comp.industry || '—'} · {comp.location || '—'}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-brand-600">
                        {comp.intentScore ?? 0} / 100
                      </td>
                      <td className="px-4 py-3.5 capitalize text-ink-600">
                        {item.selectionMethod || 'manual'}
                      </td>
                      {canManage && (
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveAccount(comp._id)}
                            className="rounded-md border border-rose-600/35 px-2.5 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-100 disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </div>
  )
}
