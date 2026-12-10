import { useMemo, useState } from 'react'
import { ContactsSearch, ContactsSummary, ContactsTable } from '../components/contacts/ContactListComponents.jsx'
import { ContactsStateView } from '../components/contacts/ContactsStateView.jsx'
import { countContacts, resolveContactsState, searchContacts } from '../components/contacts/contactData.js'

/**
 * Props: contacts (array of documented contact fields), companies ({ companyId, name }[]),
 * state (loading/success/empty/error/unavailable), and errorMessage. Data retrieval is external.
 */
export function ContactsPage({ contacts, companies, state, errorMessage }) {
  const [query, setQuery] = useState('')
  const pageState = resolveContactsState(contacts, state)
  const visibleContacts = useMemo(
    () => pageState === 'success' ? searchContacts(contacts, query, companies) : [],
    [pageState, contacts, query, companies],
  )
  const total = countContacts(contacts)
  const hasQuery = query.trim().length > 0

  return (
    <section aria-labelledby="contacts-title" className="space-y-6 sm:space-y-7">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-brand-700">Workspace / People</p>
        <h1 id="contacts-title" className="mt-1 text-2xl font-semibold tracking-tight text-ink-950 sm:text-[28px]">Contacts</h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-500">Review people and their associated company context.</p>
      </header>

      {(pageState === 'success' || pageState === 'empty') && total !== null && (
        <ContactsSummary total={total} />
      )}

      {pageState === 'success' ? (
        <>
          <ContactsSearch
            query={query}
            onQueryChange={setQuery}
            onClear={() => setQuery('')}
            hasQuery={hasQuery}
          />
          {visibleContacts.length > 0 ? (
            <ContactsTable contacts={visibleContacts} companies={companies} />
          ) : (
            <div className="flex justify-center rounded-xl border border-dashed border-line-strong bg-white/60 px-5 py-8">
              <ContactsStateView state="noResults" />
            </div>
          )}
        </>
      ) : (
        <div className="flex justify-center rounded-xl border border-dashed border-line-strong bg-white/60 px-5 py-8">
          <ContactsStateView
            state={pageState}
            errorMessage={pageState === 'error' ? errorMessage || 'Contact records do not match the expected data contract.' : errorMessage}
          />
        </div>
      )}
    </section>
  )
}
