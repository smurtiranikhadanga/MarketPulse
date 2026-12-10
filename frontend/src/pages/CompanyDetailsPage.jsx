import { Link, useParams } from 'react-router-dom'
import { CompanyActivitySection, CompanyContactsSection, CompanyLeadsSection } from '../components/companies/CompanyRelatedRecords.jsx'
import { CompanyStateView } from '../components/companies/CompanyStateView.jsx'
import { CompanyProfile } from '../components/companies/CompanyListComponents.jsx'
import { isCompanyRecord, matchesCompanyId } from '../components/companies/companyFilters.js'

function getCollectionState(items, explicitState) {
  if (explicitState === 'success') {
    if (!Array.isArray(items)) return 'error'
    return items.length > 0 ? 'success' : 'empty'
  }
  if (explicitState) return explicitState
  if (items === undefined) return 'unavailable'
  if (!Array.isArray(items)) return 'error'
  return items.length > 0 ? 'success' : 'empty'
}

/**
 * Data is supplied by the caller, not retrieved here. `company.companyId` must match the route's
 * `companyId` parameter. Company fields: { companyId, name, industry?, companySize?, location?,
 * website?, description? }.
 * Related props are already company-scoped: contacts [{ id?, firstName, lastName, email?,
 * phone?, designation? }], leads [{ id?, status }], activities
 * [{ id?, eventType, visitedPage, occurredAt }]. Page `state` and independent
 * `sectionStates`/`sectionErrors` support loading, empty, error, unavailable, and notFound.
 */
export function CompanyDetailsPage({
  company,
  contacts,
  leads,
  activities,
  state,
  errorMessage,
  sectionStates = {},
  sectionErrors = {},
}) {
  const { companyId } = useParams()
  const requestedState = state ?? (company ? 'success' : 'unavailable')
  const wrongCompany = isCompanyRecord(company) && !matchesCompanyId(company, companyId)
  const profileState = requestedState === 'loading' || requestedState === 'error'
    ? requestedState
    : requestedState === 'empty' || (requestedState === 'success' && (!company || wrongCompany)) || wrongCompany
      ? 'notFound'
      : requestedState
  const invalidCompany = company !== undefined && !isCompanyRecord(company)
  const resolvedProfileState = invalidCompany && profileState !== 'loading' && profileState !== 'error' ? 'error' : profileState

  return (
    <section aria-labelledby="company-details-title" className="space-y-6 sm:space-y-7">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/app/companies" className="inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-600 focus-visible:rounded-sm">
            <span aria-hidden="true">←</span> Companies
          </Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Account details</p>
          <h1 id="company-details-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink-950 sm:text-[28px]">
            {resolvedProfileState === 'success' && isCompanyRecord(company) && !wrongCompany ? company.name : 'Company details'}
          </h1>
        </div>
        <span className="w-fit rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink-500">
          Company reference: <span className="font-mono text-ink-700">{companyId}</span>
        </span>
      </header>

      {resolvedProfileState === 'success' && isCompanyRecord(company) && !wrongCompany ? (
        <>
          <CompanyProfile company={company} />
          <section aria-label="Related company information" className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <CompanyContactsSection
              contacts={contacts}
              state={getCollectionState(contacts, sectionStates.contacts)}
              errorMessage={sectionErrors.contacts}
            />
            <CompanyLeadsSection
              leads={leads}
              state={getCollectionState(leads, sectionStates.leads)}
              errorMessage={sectionErrors.leads}
            />
            <CompanyActivitySection
              activities={activities}
              state={getCollectionState(activities, sectionStates.activities)}
              errorMessage={sectionErrors.activities}
            />
          </section>
        </>
      ) : (
        <div className="flex justify-center rounded-xl border border-dashed border-line-strong bg-white/60 px-5 py-8">
          <CompanyStateView
            state={resolvedProfileState}
            errorMessage={invalidCompany && profileState !== 'error' ? 'Company data must include a company id and name.' : errorMessage}
            message={resolvedProfileState === 'notFound' ? 'This company could not be found.' : undefined}
          />
        </div>
      )}
    </section>
  )
}
