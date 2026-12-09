import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createEmptyCompanyFilters,
  filterCompanies,
  hasActiveCompanyFilters,
  hasUsableCompanyLocation,
  isCompanyRecord,
  matchesCompanyId,
  resolveCompanyListState,
} from '../src/components/companies/companyFilters.js'

const companies = [
  { companyId: 'company-1', name: 'Northstar Systems', industry: 'Technology', location: 'Pune, India', companySize: 'Medium' },
  { companyId: 'company-2', name: 'Harbor Foods', industry: 'Food', location: 'Mumbai, India', companySize: 'Small' },
  { companyId: 'company-3', name: 'Northstar Retail', industry: 'Retail', companySize: 'Large' },
]

test('accepts companyId/name with optional fields omitted', () => {
  assert.equal(isCompanyRecord({ companyId: 'company-1', name: 'Northstar' }), true)
  assert.equal(isCompanyRecord(companies[0]), true)
})

test('accepts each documented optional profile field and rejects unsupported company fields', () => {
  assert.equal(isCompanyRecord({
    companyId: 'company-optional',
    name: 'Optional Fields Ltd',
    industry: 'Services',
    companySize: '11–50',
    location: 'Pune',
    website: 'https://example.test',
    description: 'A supplied company description.',
  }), true)
  assert.equal(isCompanyRecord({ companyId: 'company-extra', name: 'Extra Field Ltd', status: 'Active' }), false)
})

test('rejects the old id/companyName aliases and missing required contract fields', () => {
  assert.equal(isCompanyRecord({ id: 'company-1', companyName: 'Northstar' }), false)
  assert.equal(isCompanyRecord({ companyId: 'company-1' }), false)
  assert.equal(isCompanyRecord({ name: 'Northstar' }), false)
})

test('detail route matching uses companyId', () => {
  assert.equal(matchesCompanyId(companies[0], 'company-1'), true)
  assert.equal(matchesCompanyId(companies[0], 'company-2'), false)
  assert.equal(matchesCompanyId({ id: 'company-1', companyName: 'Northstar' }, 'company-1'), false)
})

test('search matches company names without case sensitivity', () => {
  const results = filterCompanies(companies, { ...createEmptyCompanyFilters(), search: 'NORTHSTAR' })
  assert.deepEqual(results.map(({ companyId }) => companyId), ['company-1', 'company-3'])
})

test('industry, size, location, and name filters combine with AND logic', () => {
  const filters = {
    ...createEmptyCompanyFilters(),
    search: 'northstar',
    industry: 'Technology',
    companySize: 'Medium',
    location: 'pune',
  }
  assert.deepEqual(filterCompanies(companies, filters).map(({ companyId }) => companyId), ['company-1'])
})

test('location is available only when at least one company has a nonblank location', () => {
  assert.equal(hasUsableCompanyLocation([]), false)
  assert.equal(hasUsableCompanyLocation([{ companyId: '1', name: 'A', location: '  ' }]), false)
  assert.equal(hasUsableCompanyLocation(companies), true)
})

test('location filter does not exclude all records when location data is unsupported', () => {
  const withoutLocations = [
    { companyId: 'a', name: 'A' },
    { companyId: 'b', name: 'B' },
  ]
  const filters = { ...createEmptyCompanyFilters(), location: 'Pune' }
  assert.deepEqual(filterCompanies(withoutLocations, filters), withoutLocations)
})

test('clear filters restores the full supplied list', () => {
  const activeFilters = { ...createEmptyCompanyFilters(), search: 'North', industry: 'Technology' }
  assert.equal(hasActiveCompanyFilters(activeFilters), true)

  const clearedFilters = createEmptyCompanyFilters()
  assert.equal(hasActiveCompanyFilters(clearedFilters), false)
  assert.deepEqual(filterCompanies(companies, clearedFilters), companies)
})

test('empty company list and no matching results remain distinct', () => {
  assert.equal(resolveCompanyListState([], undefined), 'empty')
  assert.equal(resolveCompanyListState(undefined, undefined), 'unavailable')

  const noMatches = filterCompanies(companies, { ...createEmptyCompanyFilters(), industry: 'Healthcare' })
  assert.deepEqual(noMatches, [])
  assert.equal(resolveCompanyListState(companies, undefined), 'success')
})

test('malformed company collection is an error rather than an empty state', () => {
  assert.equal(resolveCompanyListState([{ companyId: 'bad' }], undefined), 'error')
  assert.equal(resolveCompanyListState(null, undefined), 'unavailable')
  assert.equal(resolveCompanyListState(undefined, 'success'), 'error')
})
