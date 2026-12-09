import { useEffect, useState } from 'react'
import { CompanyFilters, CompaniesTable, CompanySummary } from '../components/companies/CompanyListComponents.jsx'
import { CompanyStateView } from '../components/companies/CompanyStateView.jsx'
import {
  createEmptyCompanyFilters,
  filterCompanies,
  hasActiveCompanyFilters,
  hasUsableCompanyLocation,
  resolveCompanyListState,
} from '../components/companies/companyFilters.js'

/**
 * Prop contract: companies is an array of
 * { companyId, name, industry?, companySize?, location?, website?, description? }.
 * The route owns no data retrieval; its caller supplies the records and state.
 */
export function CompaniesPage({ companies, state, errorMessage }) {
  const [filters, setFilters] = useState(createEmptyCompanyFilters)
  const pageState = resolveCompanyListState(companies, state)
  const locationAvailable = hasUsableCompanyLocation(companies)

  useEffect(() => {
    if (!locationAvailable) {
      setFilters((current) => current.location ? { ...current, location: '' } : current)
    }
  }, [locationAvailable])

  const visibleCompanies = pageState === 'success'
    ? filterCompanies(companies, filters)
    : []
  const hasFilters = hasActiveCompanyFilters(filters)

  return (
    <section aria-labelledby="companies-title" className="space-y-6 sm:space-y-7">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Workspace / Accounts</p>
          <h1 id="companies-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink-950 sm:text-[28px]">Companies</h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-500">Review target-company accounts and their current intent.</p>
        </div>
      </header>

      {(pageState === 'success' || pageState === 'empty') && Array.isArray(companies) && (
        <CompanySummary total={companies.length} />
      )}

      {pageState === 'success' ? (
        <>
          <CompanyFilters
            companies={companies}
            filters={filters}
            onFilterChange={setFilters}
            onClear={() => setFilters(createEmptyCompanyFilters())}
            hasFilters={hasFilters}
          />
          {visibleCompanies.length > 0 ? (
            <CompaniesTable companies={visibleCompanies} />
          ) : (
            <div className="flex justify-center rounded-xl border border-dashed border-line-strong bg-white/60 px-5 py-8">
              <CompanyStateView
                state="empty"
                message={hasFilters ? 'No companies match these filters.' : 'No companies are available yet.'}
              />
            </div>
          )}
        </>
      ) : (
        <div className="flex justify-center rounded-xl border border-dashed border-line-strong bg-white/60 px-5 py-8">
          <CompanyStateView
            state={pageState}
            errorMessage={pageState === 'error' ? errorMessage || 'Company records do not match the expected data contract.' : errorMessage}
          />
        </div>
      )}
    </section>
  )
}
