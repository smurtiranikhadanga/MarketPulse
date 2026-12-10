import { createCompanyNameLookup, getLeadCompanyName, leadRenderKey } from './leadData.js'

const statusStyles = {
  New: 'bg-brand-50 text-brand-700',
  Contacted: 'bg-sky-50 text-azure-700',
  Qualified: 'bg-emerald-50 text-emerald-700',
  Proposal: 'bg-amber-50 text-amber-700',
  Negotiation: 'bg-indigo-50 text-indigo-700',
  Converted: 'bg-emerald-50 text-emerald-700',
  Lost: 'bg-slate-100 text-ink-600',
}

function UnavailableValue({ message }) {
  return <span className="text-ink-400" aria-label={message}>Unavailable</span>
}

function LeadStatus({ status }) {
  if (!status) return <UnavailableValue message="Lead status unavailable" />

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[status]}`}>
      {status}
    </span>
  )
}

function LeadCompany({ lead, companyLookup }) {
  const name = getLeadCompanyName(lead, companyLookup)
  if (name) return <span>{name}</span>
  return <UnavailableValue message={lead.companyId ? 'Company name unavailable' : 'Company association unavailable'} />
}

export function LeadsTable({ leads, companies }) {
  const companyLookup = createCompanyNameLookup(companies)

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
      <div role="region" className="overflow-x-auto" tabIndex={0} aria-label="Leads table; scroll horizontally to view all columns">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <caption className="sr-only">Lead status and related company and contact context</caption>
          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
            <tr>
              <th scope="col" className="px-5 py-3.5">Status</th>
              <th scope="col" className="px-4 py-3.5">Company</th>
              <th scope="col" className="px-4 py-3.5">Contact</th>
              <th scope="col" className="px-4 py-3.5">Assigned representative</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.map((lead, index) => (
              <tr key={leadRenderKey(lead, index)} className="transition-colors hover:bg-slate-50/80">
                <td className="px-5 py-4"><LeadStatus status={lead.status} /></td>
                <td className="px-4 py-4 text-ink-700"><LeadCompany lead={lead} companyLookup={companyLookup} /></td>
                <td className="px-4 py-4"><UnavailableValue message="Contact association cannot be resolved without an approved contact identifier" /></td>
                <td className="px-4 py-4"><UnavailableValue message="Representative assignment cannot be resolved with the current approved data contract" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-5 py-3 text-xs text-ink-500">
        Contact and representative details are unavailable until approved relationship identifiers and display mappings are supplied.
      </p>
    </div>
  )
}

export function LeadsSummary({ total }) {
  return (
    <section aria-label="Lead summary" className="rounded-xl border border-line bg-white px-5 py-4 shadow-2xs">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">Total leads</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-950">{total}</p>
    </section>
  )
}
