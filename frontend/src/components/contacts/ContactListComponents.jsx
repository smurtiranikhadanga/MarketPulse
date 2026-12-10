import { createCompanyNameLookup, contactRenderKey, getContactCompanyName } from './contactData.js'

function UnavailableValue({ message }) {
  return <span className="text-ink-400" aria-label={message}>—</span>
}

function ContactValue({ value, label }) {
  return typeof value === 'string' && value.trim()
    ? <span>{value}</span>
    : <UnavailableValue message={`${label} not provided`} />
}

function ContactName({ contact }) {
  const name = [contact.firstName, contact.lastName]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(' ')

  return name || <UnavailableValue message="Contact name not provided" />
}

function CompanyName({ contact, companyLookup }) {
  const name = getContactCompanyName(contact, companyLookup)
  if (name) return <span>{name}</span>
  return <UnavailableValue message={contact.companyId ? 'Company name unavailable' : 'Company not provided'} />
}

export function ContactsSearch({ query, onQueryChange, onClear, hasQuery }) {
  const inputClass = 'h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm text-ink-950 shadow-2xs transition-colors placeholder:text-ink-400 hover:border-brand-500/50 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15'

  return (
    <section aria-label="Search contacts" className="rounded-xl border border-line bg-white p-4 shadow-2xs sm:flex sm:items-end sm:gap-4 sm:p-5">
      <div className="min-w-0 flex-1">
        <label htmlFor="contacts-search" className="mb-1.5 block text-xs font-semibold text-ink-700">Search contacts</label>
        <input
          id="contacts-search"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search name, email, phone, designation, or company"
          className={inputClass}
        />
        <p className="mt-1.5 text-xs text-ink-500">Searches the contact records supplied to this page.</p>
      </div>
      <button
        type="button"
        onClick={onClear}
        disabled={!hasQuery}
        className="mt-3 min-h-10 rounded-lg px-3 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:text-ink-400 disabled:hover:bg-transparent sm:mt-0"
      >
        Clear search
      </button>
    </section>
  )
}

export function ContactsTable({ contacts, companies }) {
  const companyLookup = createCompanyNameLookup(companies)

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white shadow-2xs">
      <div role="region" className="overflow-x-auto" tabIndex={0} aria-label="Contacts table; scroll horizontally to view all columns">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption className="sr-only">Contacts and their company associations</caption>
          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-500">
            <tr>
              <th scope="col" className="px-5 py-3.5">Contact</th>
              <th scope="col" className="px-4 py-3.5">Email</th>
              <th scope="col" className="px-4 py-3.5">Phone</th>
              <th scope="col" className="px-4 py-3.5">Designation</th>
              <th scope="col" className="px-4 py-3.5">Company</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {contacts.map((contact, index) => (
              <tr key={contactRenderKey(contact, index)} className="transition-colors hover:bg-slate-50/80">
                <th scope="row" className="px-5 py-4 font-semibold text-ink-950"><ContactName contact={contact} /></th>
                <td className="px-4 py-4 text-ink-700"><ContactValue value={contact.email} label="Email" /></td>
                <td className="px-4 py-4 text-ink-700"><ContactValue value={contact.phone} label="Phone" /></td>
                <td className="px-4 py-4 text-ink-700"><ContactValue value={contact.designation} label="Designation" /></td>
                <td className="px-4 py-4 text-ink-700"><CompanyName contact={contact} companyLookup={companyLookup} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function ContactsSummary({ total }) {
  return (
    <section aria-label="Contact summary" className="rounded-xl border border-line bg-white px-5 py-4 shadow-2xs">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-500">Total contacts</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-950">{total}</p>
    </section>
  )
}
