import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { apiClient, getApiErrorMessage } from '../api/client.js'
import { CompanyDetailsPage } from './CompanyDetailsPage.jsx'

export function ConnectedCompanyDetailsPage() {
  const { companyId } = useParams()
  const [payload, setPayload] = useState(null)
  const [state, setState] = useState('loading')
  const [errorMessage, setErrorMessage] = useState('')

  const loadDetails = useCallback(async () => {
    setState('loading')
    setErrorMessage('')
    try {
      const res = await apiClient.get(`/companies/${companyId}`)
      setPayload(res.data?.data ?? null)
      setState('success')
    } catch (err) {
      setState('error')
      setErrorMessage(getApiErrorMessage(err, 'Failed to load company details.'))
    }
  }, [companyId])

  useEffect(() => {
    loadDetails()
  }, [loadDetails])

  const companyView = payload?.company
    ? {
      companyId: payload.company._id,
      name: payload.company.companyName,
      ...(payload.company.industry ? { industry: payload.company.industry } : {}),
      ...(payload.company.companySize ? { companySize: payload.company.companySize } : {}),
      ...(payload.company.location ? { location: payload.company.location } : {}),
      ...(payload.company.website ? { website: payload.company.website } : {}),
      ...(payload.company.description ? { description: payload.company.description } : {}),
    }
    : undefined

  const contactsView = (payload?.contacts ?? []).map((c) => ({
    id: c._id,
    name: `${c.firstName} ${c.lastName}`.trim(),
    designation: c.designation,
    email: c.email,
    phone: c.phone,
  }))

  const leadsView = (payload?.leads ?? []).map((l) => ({
    id: l._id,
    title: l.contactId ? `${l.contactId.firstName} ${l.contactId.lastName}` : payload.company?.companyName,
    status: l.status,
    owner: l.assignedToUserId?.name || 'Unassigned',
  }))

  const activitiesView = (payload?.activities ?? []).map((a) => ({
    id: a._id,
    eventType: a.eventType,
    visitedPage: a.visitedPage,
    occurredAt: new Date(a.occurredAt).toLocaleString(),
  }))

  const intentSummary = payload?.intentSummary

  return (
    <div className="space-y-6">
      {intentSummary && state === 'success' && (
        <article className="rounded-xl border border-line bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Buying Intent Summary</p>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="text-3xl font-bold text-ink-950">{intentSummary.intentScore}/100</span>
                <span className="rounded-full bg-brand-100 px-3 py-0.5 text-xs font-semibold text-brand-700">
                  {intentSummary.intentClassification}
                </span>
              </div>
            </div>
            <div className="text-right text-xs text-ink-500">
              <p>Raw accumulated points: <strong className="text-ink-950">{intentSummary.rawPoints}</strong></p>
              <p>Normalized maximum: <strong>{intentSummary.cappedAt}</strong></p>
            </div>
          </div>

          {intentSummary.breakdown?.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {intentSummary.breakdown.map((row) => (
                <div key={row.eventType} className="flex items-center justify-between rounded-lg border border-line bg-slate-50 px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-ink-950">{row.eventType} ({row.count}x)</span>
                  <span className="font-bold text-brand-700">+{row.points} pts</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-xs text-ink-500">No scored website activities recorded for this company yet.</p>
          )}
        </article>
      )}

      <CompanyDetailsPage
        companies={companyView ? [companyView] : undefined}
        company={companyView}
        state={state}
        errorMessage={errorMessage}
        contacts={contactsView}
        contactsState={state === 'success' ? (contactsView.length ? 'success' : 'empty') : state}
        leads={leadsView}
        leadsState={state === 'success' ? (leadsView.length ? 'success' : 'empty') : state}
        activities={activitiesView}
        activitiesState={state === 'success' ? (activitiesView.length ? 'success' : 'empty') : state}
      />
    </div>
  )
}
