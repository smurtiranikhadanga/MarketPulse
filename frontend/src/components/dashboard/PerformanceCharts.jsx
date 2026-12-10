import { DashboardStateView } from './DashboardStateView.jsx'
import { isHighIntentScore } from '../companies/intentScore.js'

function AnalyticsPanel({ title, subtitle, accent, state, errorMessage, emptyMessage, children }) {
  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-line bg-surface shadow-2xs">
      <header className="flex items-center gap-2.5 border-b border-line px-5 py-4">
        <span aria-hidden="true" className={`h-4 w-1 rounded-full ${accent}`} />
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-bold tracking-tight text-ink-950">{title}</h3>
          <p className="truncate text-xs text-ink-500">{subtitle}</p>
        </div>
      </header>
      {state === 'loading' || state === 'error' || state === 'empty' || state === 'unavailable' ? (
        <div className="flex min-h-[220px] flex-1 items-center justify-center p-5">
          <DashboardStateView state={state} errorMessage={errorMessage} emptyMessage={emptyMessage} compact />
        </div>
      ) : children}
    </article>
  )
}

function isValidIntentCompany(item) {
  return item
    && typeof item.companyId === 'string'
    && item.companyId.length > 0
    && typeof item.name === 'string'
    && item.name.length > 0
    && isHighIntentScore(item.intentScore)
}

function resolvePanelState(state, hasItems, hasInvalidData) {
  if (state === 'loading' || state === 'error') return state
  if (hasInvalidData) return 'error'
  return hasItems ? 'success' : state
}

/**
 * High intent account contract: items are ordered by the data provider and contain
 * { companyId: string, name: string, intentScore: number } for High (70–100) accounts.
 * `state="empty"` means the source loaded successfully and found no matching accounts;
 * `state="unavailable"` means the source has not been connected.
 */
export function HighIntentCompaniesCard({ items, state = 'unavailable', errorMessage }) {
  const isValid = Array.isArray(items) && items.every(isValidIntentCompany)
  const hasItems = isValid && items.length > 0
  const panelState = resolvePanelState(state, hasItems, items !== undefined && !isValid)
  const panelError = panelState === 'error' && items !== undefined && !isValid
    ? 'High-intent company data does not match the expected format.'
    : errorMessage

  return (
    <AnalyticsPanel
      title="High-Intent Companies"
      subtitle="Buying intent scores (70–100)"
      accent="bg-brand-600"
      state={panelState}
      errorMessage={panelError}
      emptyMessage="No high-intent companies are available."
    >
      {hasItems && (
        <ol className="space-y-4 p-5">
          {items.map((company) => (
            <li key={company.companyId} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="min-w-0 truncate font-semibold text-ink-950">{company.name}</span>
                <span className="inline-flex shrink-0 items-center gap-2">
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-400">High intent</span>
                  <span className="font-semibold tabular-nums text-brand-400">{company.intentScore}<span className="ml-0.5 font-medium text-ink-500">/100</span></span>
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-surface-100"
                role="img"
                aria-label={`${company.name}: intent score ${company.intentScore} out of 100`}
              >
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${company.intentScore}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </AnalyticsPanel>
  )
}

function isValidRepresentative(item) {
  return item
    && typeof item.representativeId === 'string'
    && item.representativeId.length > 0
    && typeof item.name === 'string'
    && item.name.length > 0
    && Number.isFinite(item.assignedLeads)
    && item.assignedLeads >= 0
    && Number.isFinite(item.convertedLeads)
    && item.convertedLeads >= 0
}

/**
 * Representative performance contract: representatives is an ordered array of
 * { representativeId: string, name: string, assignedLeads: number, convertedLeads: number }.
 * Counts are non-negative; zero is displayed as zero. Conversion rates are intentionally
 * not calculated here because attribution and reporting rules are not defined.
 */
export function SalesRepresentativePerformanceChart({ representatives, state = 'unavailable', errorMessage }) {
  const isValid = Array.isArray(representatives) && representatives.every(isValidRepresentative)
  const hasItems = isValid && representatives.length > 0
  const panelState = resolvePanelState(state, hasItems, representatives !== undefined && !isValid)
  const panelError = panelState === 'error' && representatives !== undefined && !isValid
    ? 'Representative performance data does not match the expected format.'
    : errorMessage
  const maximum = hasItems
    ? Math.max(1, ...representatives.flatMap(({ assignedLeads, convertedLeads }) => [assignedLeads, convertedLeads]))
    : 1

  return (
    <AnalyticsPanel
      title="Sales Representative Performance"
      subtitle="Assigned and converted leads"
      accent="bg-emerald-600"
      state={panelState}
      errorMessage={panelError}
      emptyMessage="No representative performance records are available."
    >
      {hasItems && (
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-ink-700" aria-label="Chart legend">
            <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-full bg-azure-600" />Assigned leads</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className="size-2 rounded-full bg-brand-600" />Converted leads</span>
          </div>
          <ol className="space-y-4">
            {representatives.map((representative) => (
              <li key={representative.representativeId} className="space-y-2">
                <h4 className="truncate text-xs font-semibold text-ink-950">{representative.name}</h4>
                <div className="space-y-1.5">
                  <div className="grid grid-cols-[minmax(0,1fr)_2rem] items-center gap-2">
                    <div
                      className="h-2 overflow-hidden rounded-full bg-surface-100"
                      role="img"
                      aria-label={`${representative.name}: ${representative.assignedLeads} assigned leads`}
                    >
                      <div className="h-full rounded-full bg-azure-600" style={{ width: `${(representative.assignedLeads / maximum) * 100}%` }} />
                    </div>
                    <span className="text-right text-[11px] tabular-nums text-ink-700">{representative.assignedLeads}</span>
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_2rem] items-center gap-2">
                    <div
                      className="h-2 overflow-hidden rounded-full bg-surface-100"
                      role="img"
                      aria-label={`${representative.name}: ${representative.convertedLeads} converted leads`}
                    >
                      <div className="h-full rounded-full bg-brand-600" style={{ width: `${(representative.convertedLeads / maximum) * 100}%` }} />
                    </div>
                    <span className="text-right text-[11px] tabular-nums text-ink-700">{representative.convertedLeads}</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </AnalyticsPanel>
  )
}
