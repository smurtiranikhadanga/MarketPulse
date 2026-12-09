export function createEmptyCompanyFilters() {
  return {
    search: '',
    industry: '',
    companySize: '',
    location: '',
  }
}

const optionalCompanyFields = ['industry', 'companySize', 'location', 'website', 'description']
const companyFields = new Set(['companyId', 'name', ...optionalCompanyFields])

export function isCompanyRecord(company) {
  if (!company || typeof company !== 'object'
    || typeof company.companyId !== 'string' || company.companyId.trim() === ''
    || typeof company.name !== 'string' || company.name.trim() === '') {
    return false
  }

  if (Object.keys(company).some((field) => !companyFields.has(field))) return false

  return optionalCompanyFields.every((field) => (
    company[field] === undefined || company[field] === null || typeof company[field] === 'string'
  ))
}

export function hasUsableCompanyLocation(companies) {
  return Array.isArray(companies)
    && companies.some((company) => typeof company?.location === 'string' && company.location.trim() !== '')
}

export function matchesCompanyId(company, companyId) {
  return isCompanyRecord(company)
    && typeof companyId === 'string'
    && company.companyId === companyId
}

export function resolveCompanyListState(companies, state) {
  if (state === 'loading' || state === 'error' || state === 'unavailable') return state

  if (state && !['success', 'empty'].includes(state)) return 'error'
  if (!Array.isArray(companies)) return state === 'success' || state === 'empty' ? 'error' : 'unavailable'
  if (!companies.every(isCompanyRecord)) return 'error'
  if (companies.length === 0) return 'empty'
  if (state === 'empty') return 'error'

  return 'success'
}

export function hasActiveCompanyFilters(filters) {
  return Object.values(filters).some((value) => typeof value === 'string' && value.trim() !== '')
}

function includesText(value, query) {
  return typeof value === 'string' && value.toLocaleLowerCase().includes(query.toLocaleLowerCase())
}

export function filterCompanies(companies, filters) {
  if (!Array.isArray(companies)) return []

  const search = (filters.search || '').trim()
  const location = (filters.location || '').trim()
  const locationAvailable = hasUsableCompanyLocation(companies)

  return companies.filter((company) => (
    (!search || includesText(company.name, search))
    && (!(filters.industry || '') || company.industry === filters.industry)
    && (!(filters.companySize || '') || company.companySize === filters.companySize)
    && (!location || !locationAvailable || includesText(company.location, location))
  ))
}
