import { CompanyRelatedSection } from './CompanyListComponents.jsx'

const leadStatuses = ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost']
const activityTypes = ['Homepage Visit', 'Product Page Visit', 'Pricing Page Visit', 'Brochure Download', 'Contact Form Submission', 'Repeated Visit']

function resolveListState(items, state) {
  if (state === 'success') {
    if (!Array.isArray(items)) return 'error'
    return items.length ? 'success' : 'empty'
  }
  if (state) return state
  if (items === undefined) return 'unavailable'
  if (!Array.isArray(items)) return 'error'
  return items.length ? 'success' : 'empty'
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
    : 'Date unavailable'
}

function LeadStatus({ status }) {
  const known = leadStatuses.includes(status)
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${known ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-ink-500'}`}>
      {known ? status : 'Status unavailable'}
    </span>
  )
}

/** Contacts are supplied already scoped to the current company's confirmed association. */
export function CompanyContactsSection({ contacts, state, errorMessage }) {
  const valid = Array.isArray(contacts) && contacts.every((contact) => contact
    && typeof contact.firstName === 'string'
    && typeof contact.lastName === 'string')
  const resolvedState = resolveListState(contacts, state)
  const invalidData = (contacts !== undefined && !valid) || (state === 'success' && !Array.isArray(contacts))
  const sectionState = resolvedState === 'loading' || resolvedState === 'error' || resolvedState === 'unavailable'
    ? resolvedState
    : invalidData ? 'error' : contacts?.length ? 'success' : resolvedState

  return (
    <CompanyRelatedSection
      title="Contacts"
      description="People associated with this company"
      state={sectionState}
      errorMessage={sectionState === 'error' && invalidData ? 'Contact records do not match the expected fields.' : errorMessage}
      emptyMessage="No contacts are associated with this company."
    >
      <ul className="divide-y divide-slate-100">
        {contacts?.map((contact, index) => (
          <li key={contact.id || index} className="py-3 first:pt-0 last:pb-0">
            <p className="text-sm font-semibold text-ink-950">{contact.firstName} {contact.lastName}</p>
            {contact.designation && <p className="mt-0.5 text-xs text-ink-500">{contact.designation}</p>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-700">
              {contact.email && <span>{contact.email}</span>}
              {contact.phone && <span>{contact.phone}</span>}
              {!contact.email && !contact.phone && <span className="text-ink-400">Contact details not provided</span>}
            </div>
          </li>
        ))}
      </ul>
    </CompanyRelatedSection>
  )
}

/** Leads are supplied already scoped by their confirmed company association. */
export function CompanyLeadsSection({ leads, state, errorMessage }) {
  const valid = Array.isArray(leads) && leads.every((lead) => lead && typeof lead.status === 'string' && leadStatuses.includes(lead.status))
  const resolvedState = resolveListState(leads, state)
  const invalidData = (leads !== undefined && !valid) || (state === 'success' && !Array.isArray(leads))
  const sectionState = resolvedState === 'loading' || resolvedState === 'error' || resolvedState === 'unavailable'
    ? resolvedState
    : invalidData ? 'error' : leads?.length ? 'success' : resolvedState

  return (
    <CompanyRelatedSection
      title="Leads"
      description="Sales leads associated with this company"
      state={sectionState}
      errorMessage={sectionState === 'error' && invalidData ? 'Lead records must include an assessment lead status.' : errorMessage}
      emptyMessage="No leads are associated with this company."
    >
      <ul className="divide-y divide-slate-100">
        {leads?.map((lead, index) => (
          <li key={lead.id || index} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <span className="text-sm font-medium text-ink-700">Lead status</span>
            <LeadStatus status={lead.status} />
          </li>
        ))}
      </ul>
    </CompanyRelatedSection>
  )
}

/** Activities are supplied only when they are associated with the current company. */
export function CompanyActivitySection({ activities, state, errorMessage }) {
  const valid = Array.isArray(activities) && activities.every((activity) => activity
    && typeof activity.eventType === 'string'
    && activityTypes.includes(activity.eventType)
    && typeof activity.visitedPage === 'string')
  const resolvedState = resolveListState(activities, state)
  const invalidData = (activities !== undefined && !valid) || (state === 'success' && !Array.isArray(activities))
  const sectionState = resolvedState === 'loading' || resolvedState === 'error' || resolvedState === 'unavailable'
    ? resolvedState
    : invalidData ? 'error' : activities?.length ? 'success' : resolvedState

  return (
    <CompanyRelatedSection
      title="Activity"
      description="Recorded website activity associated with this company"
      state={sectionState}
      errorMessage={sectionState === 'error' && invalidData ? 'Activity records do not match the expected event fields.' : errorMessage}
      emptyMessage="No activity is associated with this company."
    >
      <ol className="space-y-3">
        {activities?.map((activity, index) => (
          <li key={activity.id || index} className="relative border-l border-line-strong pl-4">
            <span aria-hidden="true" className="absolute -left-[5px] top-1 size-2.5 rounded-full border-2 border-white bg-brand-600" />
            <p className="text-sm font-semibold text-ink-950">{activity.eventType}</p>
            <p className="mt-0.5 break-words text-xs text-ink-700">{activity.visitedPage}</p>
            <p className="mt-1 text-[11px] text-ink-500">{formatDate(activity.occurredAt)}</p>
          </li>
        ))}
      </ol>
    </CompanyRelatedSection>
  )
}
