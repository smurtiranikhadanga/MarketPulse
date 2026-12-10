import { LeadsSummary, LeadsTable } from '../components/leads/LeadListComponents.jsx'
import { LeadStateView } from '../components/leads/LeadStateView.jsx'
import { countLeads, resolveLeadsState } from '../components/leads/leadData.js'

/**
 * Frontend display boundary only: leads (candidate status/companyId values), companies
 * ({ companyId, name }[]), state, and errorMessage. This is not a backend/schema contract.
 */
export function LeadsPage({ leads, companies, state, errorMessage }) {
  const pageState = resolveLeadsState(leads, state)
  const total = countLeads(leads)

  return (
    <section aria-labelledby="leads-title" className="space-y-6 sm:space-y-7">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Workspace / Sales</p>
        <h1 id="leads-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink-950 sm:text-[28px]">Leads</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-500">Review lead progress alongside the company context supplied to this workspace.</p>
      </header>

      {(pageState === 'success' || pageState === 'empty') && total !== null && (
        <LeadsSummary total={total} />
      )}

      {pageState === 'success' ? (
        <LeadsTable leads={leads} companies={companies} />
      ) : (
        <div className="flex justify-center rounded-xl border border-dashed border-line-strong bg-white/60 px-5 py-8">
          <LeadStateView
            state={pageState}
            errorMessage={pageState === 'error' ? errorMessage || 'Lead records do not match the supported display fields and statuses.' : errorMessage}
          />
        </div>
      )}
    </section>
  )
}
