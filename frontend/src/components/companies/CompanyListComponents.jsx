import { Link } from 'react-router-dom'
import { CompanyStateView } from './CompanyStateView.jsx'
import { hasUsableCompanyLocation } from './companyFilters.js'

/** Search and filters operate on the supplied company view data. */
export function CompanyFilters({ companies, filters, onFilterChange, onClear, hasFilters }) {
  const industries = [...new Set(
    companies.map((company) => company.industry).filter((industry) => typeof industry === 'string' && industry.trim()),
  )].sort((left, right) => left.localeCompare(right))
  const companySizes = [...new Set(
    companies.map((company) => company.companySize).filter((size) => typeof size === 'string' && size.trim()),
  )].sort((left, right) => left.localeCompare(right))
  const locationAvailable = hasUsableCompanyLocation(companies)

  function update(field, value) {
    onFilterChange((current) => ({ ...current, [field]: value }))
  }

  const inputClass = 'h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm text-ink-950 shadow-2xs transition-colors placeholder:text-ink-400 hover:border-brand-500/50 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15'
  const columns = locationAvailable ? 'xl:grid-cols-4' : 'xl:grid-cols-3'

  return (
    <section aria-label="Company filters" className="rounded-xl border border-line bg-white p-4 shadow-2xs sm:p-5">
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${columns}`}>
        <div className="sm:col-span-2 xl:col-span-1">
          <label htmlFor="company-search" className="mb-1.5 block text-xs font-semibold text-ink-700">Company name</label>
          <input
            id="company-search"
            type="search"
            autoComplete="off"
            value={filters.search}
            onChange={(event) => update('search', event.target.value)}
            placeholder="Search companies"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="company-industry" className="mb-1.5 block text-xs font-semibold text-ink-700">Industry</label>
          <select id="company-industry" value={filters.industry} onChange={(event) => update('industry', event.target.value)} className={inputClass}>
            <option value="">All industries</option>
            {industries.map((industry) => <option key={industry} value={industry}>{industry}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="company-size" className="mb-1.5 block text-xs font-semibold text-ink-700">Company size</label>
          <select id="company-size" value={filters.companySize} onChange={(event) => update('companySize', event.target.value)} className={inputClass}>
            <option value="">All sizes</option>
            {companySizes.map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </div>

        {locationAvailable && (
          <div>
            <label htmlFor="company-location" className="mb-1.5 block text-xs font-semibold text-ink-700">Location</label>
            <input
              id="company-location"
              type="search"
              autoComplete="off"
              value={filters.location}
              onChange={(event) => update('location', event.target.value)}
              placeholder="City or country"
              className={inputClass}
            />
          </div>
        )}
      </div>

      <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={onClear}
          disabled={!hasFilters}
          className="min-h-9 rounded-lg px-3 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:text-ink-400 disabled:hover:bg-transparent"
        >
          Clear filters
        </button>
      </div>
    </section>
  )
}

function OptionalText({ value }) {
  return value ? <span>{value}</span> : <span className="text-ink-400">—</span>
}

/** Companies follow { companyId, name, industry?, companySize?, location?, website?, description? }. */
export function CompaniesTable({ companies }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
      <div role="region" className="overflow-x-auto" tabIndex={0} aria-label="Companies table; scroll horizontally to view all columns">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <caption className="sr-only">Companies and their account details</caption>
          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
            <tr>
              <th scope="col" className="px-5 py-3.5">Company</th>
              <th scope="col" className="px-4 py-3.5">Industry</th>
              <th scope="col" className="px-4 py-3.5">Location</th>
              <th scope="col" className="px-4 py-3.5">Size</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {companies.map((company) => (
              <tr key={company.companyId} className="transition-colors hover:bg-slate-50/80">
                <th scope="row" className="px-5 py-4 font-medium">
                  <Link to={`/app/companies/${encodeURIComponent(company.companyId)}`} className="font-semibold text-ink-950 decoration-brand-600/40 underline-offset-4 hover:text-brand-700 hover:underline focus-visible:rounded-sm">
                    {company.name}
                  </Link>
                  {company.website && <span className="mt-1 block max-w-[230px] truncate text-xs font-normal text-ink-500">{company.website}</span>}
                </th>
                <td className="px-4 py-4 text-ink-700"><OptionalText value={company.industry} /></td>
                <td className="px-4 py-4 text-ink-700"><OptionalText value={company.location} /></td>
                <td className="px-4 py-4 text-ink-700"><OptionalText value={company.companySize} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function CompanySummary({ total }) {
  return (
    <section aria-label="Company summary" className="rounded-xl border border-line bg-white px-5 py-4 shadow-2xs">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">Total companies</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-950">{total}</p>
    </section>
  )
}

export function CompanyProfile({ company }) {
  const fields = [
    { label: 'Website', value: company.website },
    { label: 'Industry', value: company.industry },
    { label: 'Location', value: company.location },
    { label: 'Company size', value: company.companySize },
  ]

  return (
    <section aria-labelledby="company-profile-heading" className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
      <div className="border-b border-line px-5 py-5 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-brand-700">Company profile</p>
        <h2 id="company-profile-heading" className="mt-1 truncate text-xl font-semibold tracking-tight text-ink-950">{company.name}</h2>
      </div>
      <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 xl:grid-cols-4">
        {fields.map(({ label, value }) => (
          <div key={label} className="min-w-0 border-b border-slate-100 px-5 py-4 sm:px-6">
            <dt className="text-xs font-medium text-ink-500">{label}</dt>
            <dd className="mt-1 break-words text-sm font-medium text-ink-950">{value || <span className="font-normal text-ink-400">Not provided</span>}</dd>
          </div>
        ))}
      </dl>
      {company.description && (
        <div className="border-t border-line px-5 py-4 sm:px-6">
          <h3 className="text-xs font-medium text-ink-500">Description</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-ink-700">{company.description}</p>
        </div>
      )}
    </section>
  )
}

export function CompanyRelatedSection({ title, description, state, errorMessage, emptyMessage, children }) {
  const hasContent = state === 'success'
  return (
    <section aria-label={title} className="flex min-w-0 flex-col rounded-xl border border-line bg-white shadow-2xs">
      <header className="border-b border-line px-5 py-4">
        <h2 className="text-sm font-semibold text-ink-950">{title}</h2>
        {description && <p className="mt-1 text-xs text-ink-500">{description}</p>}
      </header>
      {hasContent
        ? <div className="flex-1 p-5">{children}</div>
        : <div className="flex min-h-[180px] flex-1 items-center justify-center p-5">
          <CompanyStateView state={state} errorMessage={errorMessage} message={state === 'empty' ? emptyMessage : undefined} compact />
        </div>}
    </section>
  )
}
