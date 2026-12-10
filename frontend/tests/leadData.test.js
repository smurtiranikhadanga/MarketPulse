import test from 'node:test'
import assert from 'node:assert/strict'
import {
  countLeads,
  getLeadCompanyName,
  isLeadRecord,
  leadRenderKey,
  leadStatuses,
  resolveLeadsState,
} from '../src/components/leads/leadData.js'

const companies = [
  { companyId: 'company-a', name: 'Northstar Jewellery' },
]

test('uses exactly the seven assessment lead statuses', () => {
  assert.deepEqual(leadStatuses, ['New', 'Contacted', 'Qualified', 'Proposal', 'Negotiation', 'Converted', 'Lost'])
  assert.equal(isLeadRecord({ status: 'Qualified' }), true)
  assert.equal(isLeadRecord({ status: 'Active' }), false)
})

test('does not impose a lead ID or field requiredness on the display record', () => {
  assert.equal(isLeadRecord({}), true)
  assert.equal(isLeadRecord({ status: 'New', companyId: 'company-a' }), true)
  assert.equal(isLeadRecord({ companyId: 42 }), false)
  assert.equal(isLeadRecord(null), false)
})

test('resolves a company name from supplied company data and never exposes an unresolved ID', () => {
  assert.equal(getLeadCompanyName({ companyId: 'company-a' }, companies), 'Northstar Jewellery')
  assert.equal(getLeadCompanyName({ companyId: 'unmapped-company' }, companies), null)
  assert.equal(getLeadCompanyName({ companyId: 'company-a' }, undefined), null)
  assert.equal(getLeadCompanyName({}, companies), null)
})

test('lead count comes from supplied source records and distinguishes unavailable from zero', () => {
  assert.equal(countLeads([{ status: 'New' }, { status: 'Lost' }]), 2)
  assert.equal(countLeads([]), 0)
  assert.equal(countLeads(undefined), null)
})

test('loading, empty, unavailable, error, and success are distinct', () => {
  assert.equal(resolveLeadsState(undefined, 'loading'), 'loading')
  assert.equal(resolveLeadsState([], undefined), 'empty')
  assert.equal(resolveLeadsState(undefined, undefined), 'unavailable')
  assert.equal(resolveLeadsState([{ status: 'Active' }], undefined), 'error')
  assert.equal(resolveLeadsState(undefined, 'success'), 'error')
  assert.equal(resolveLeadsState([{ status: 'New' }], undefined), 'success')
})

test('render-only keys do not claim to be lead identifiers', () => {
  const lead = { status: 'New', companyId: 'company-a' }
  assert.equal(leadRenderKey(lead, 0), leadRenderKey(lead, 0))
  assert.notEqual(leadRenderKey(lead, 0), leadRenderKey(lead, 1))
})
