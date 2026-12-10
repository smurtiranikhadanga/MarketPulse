import test from 'node:test'
import assert from 'node:assert/strict'
import {
  contactRenderKey,
  countContacts,
  getContactCompanyName,
  isContactRecord,
  resolveContactsState,
  searchContacts,
} from '../src/components/contacts/contactData.js'

const contacts = [
  { firstName: 'Mira', lastName: 'Kapoor', email: 'mira@example.test', designation: 'Director', companyId: 'company-a' },
  { firstName: 'Omar', lastName: 'Rao', phone: '+91 555 0101', companyId: 'company-b' },
  { lastName: 'Fern', designation: 'Buyer' },
]

const companies = [
  { companyId: 'company-a', name: 'Northstar Jewellery' },
  { companyId: 'company-b', name: 'Harbor Retail' },
]

test('accepts documented contact fields and missing values without imposing requiredness', () => {
  assert.equal(isContactRecord({}), true)
  assert.equal(isContactRecord(contacts[0]), true)
  assert.equal(isContactRecord({ firstName: 10 }), false)
  assert.equal(isContactRecord(null), false)
})

test('search is case-insensitive across documented contact fields', () => {
  assert.deepEqual(searchContacts(contacts, 'MIRA', companies), [contacts[0]])
  assert.deepEqual(searchContacts(contacts, '555 0101', companies), [contacts[1]])
  assert.deepEqual(searchContacts(contacts, 'buyer', companies), [contacts[2]])
})

test('search can match a company name when supplied company data resolves the association', () => {
  assert.deepEqual(searchContacts(contacts, 'northstar', companies), [contacts[0]])
  assert.deepEqual(searchContacts(contacts, 'northstar', undefined), [])
})

test('company association resolves only from supplied company records', () => {
  assert.equal(getContactCompanyName(contacts[0], companies), 'Northstar Jewellery')
  assert.equal(getContactCompanyName(contacts[2], companies), null)
  assert.equal(getContactCompanyName(contacts[0], undefined), null)
})

test('count is based on supplied records and distinguishes unavailable from zero', () => {
  assert.equal(countContacts(contacts), 3)
  assert.equal(countContacts([]), 0)
  assert.equal(countContacts(undefined), null)
})

test('list states distinguish loading, empty, error, and unavailable', () => {
  assert.equal(resolveContactsState(undefined, 'loading'), 'loading')
  assert.equal(resolveContactsState([], undefined), 'empty')
  assert.equal(resolveContactsState(undefined, undefined), 'unavailable')
  assert.equal(resolveContactsState([{ email: 42 }], undefined), 'error')
  assert.equal(resolveContactsState(undefined, 'success'), 'error')
})

test('search with no matches is represented by an empty result list', () => {
  assert.deepEqual(searchContacts(contacts, 'no match', companies), [])
  assert.equal(resolveContactsState(contacts, undefined), 'success')
})

test('render-only key does not depend on an undocumented contact identifier', () => {
  assert.equal(contactRenderKey(contacts[0], 0), contactRenderKey(contacts[0], 0))
  assert.notEqual(contactRenderKey(contacts[0], 0), contactRenderKey(contacts[0], 1))
})
