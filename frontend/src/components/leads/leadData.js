export const leadStatuses = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
]

export function isLeadRecord(lead) {
  if (!lead || typeof lead !== 'object' || Array.isArray(lead)) return false
  if (lead.status !== undefined && lead.status !== null
    && (typeof lead.status !== 'string' || !leadStatuses.includes(lead.status))) return false
  if (lead.companyId !== undefined && lead.companyId !== null && typeof lead.companyId !== 'string') return false
  return true
}

export function resolveLeadsState(leads, state) {
  const validStates = ['loading', 'success', 'empty', 'error', 'unavailable']
  if (state !== undefined && !validStates.includes(state)) return 'error'
  if (state === 'loading' || state === 'error' || state === 'unavailable') return state
  if (!Array.isArray(leads)) return state === 'success' || state === 'empty' ? 'error' : 'unavailable'
  if (!leads.every(isLeadRecord)) return 'error'
  if (state === 'empty' && leads.length > 0) return 'error'
  return leads.length === 0 ? 'empty' : 'success'
}

export function countLeads(leads) {
  return Array.isArray(leads) ? leads.length : null
}

export function createCompanyNameLookup(companies) {
  if (!Array.isArray(companies)) return new Map()

  return new Map(companies
    .filter((company) => company
      && typeof company.companyId === 'string'
      && company.companyId.trim() !== ''
      && typeof company.name === 'string'
      && company.name.trim() !== '')
    .map((company) => [company.companyId, company.name]))
}

export function getLeadCompanyName(lead, companies) {
  if (typeof lead?.companyId !== 'string' || !lead.companyId.trim()) return null
  const lookup = companies instanceof Map ? companies : createCompanyNameLookup(companies)
  return lookup.get(lead.companyId) ?? null
}

/** Lead identity is unresolved; this key is for rendering only and does not identify a record. */
export function leadRenderKey(lead, index) {
  return `${lead?.status ?? ''}\u001f${lead?.companyId ?? ''}\u001f${index}`
}
