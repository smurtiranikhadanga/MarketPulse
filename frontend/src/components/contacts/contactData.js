const contactFields = ['firstName', 'lastName', 'email', 'phone', 'designation', 'companyId', 'createdAt']

export function isContactRecord(contact) {
  if (!contact || typeof contact !== 'object' || Array.isArray(contact)) return false

  return contactFields.every((field) => (
    contact[field] === undefined || contact[field] === null || typeof contact[field] === 'string'
  ))
}

export function resolveContactsState(contacts, state) {
  const validStates = ['loading', 'success', 'empty', 'error', 'unavailable']
  if (state !== undefined && !validStates.includes(state)) return 'error'
  if (state === 'loading' || state === 'error' || state === 'unavailable') return state
  if (!Array.isArray(contacts)) return state === 'success' || state === 'empty' ? 'error' : 'unavailable'
  if (!contacts.every(isContactRecord)) return 'error'
  if (state === 'empty' && contacts.length > 0) return 'error'
  return contacts.length === 0 ? 'empty' : 'success'
}

export function countContacts(contacts) {
  return Array.isArray(contacts) ? contacts.length : null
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

export function getContactCompanyName(contact, companies) {
  if (typeof contact?.companyId !== 'string' || !contact.companyId.trim()) return null
  const lookup = companies instanceof Map ? companies : createCompanyNameLookup(companies)
  return lookup.get(contact.companyId) ?? null
}

export function searchContacts(contacts, query, companies) {
  if (!Array.isArray(contacts)) return []
  const normalizedQuery = typeof query === 'string' ? query.trim().toLocaleLowerCase() : ''
  if (!normalizedQuery) return contacts
  const companyLookup = createCompanyNameLookup(companies)

  return contacts.filter((contact) => {
    const values = [
      contact.firstName,
      contact.lastName,
      contact.email,
      contact.phone,
      contact.designation,
      getContactCompanyName(contact, companyLookup),
    ]
    return values.some((value) => (
      typeof value === 'string' && value.toLocaleLowerCase().includes(normalizedQuery)
    ))
  })
}

/** No contact ID is approved, so use documented record values plus position for a render-only key. */
export function contactRenderKey(contact, index) {
  const identityFields = ['firstName', 'lastName', 'email', 'phone', 'designation', 'companyId', 'createdAt']
  const identity = identityFields.map((field) => contact?.[field] ?? '').join('\u001f')
  return `${identity}\u001f${index}`
}
