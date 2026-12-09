# TASK 07 — Contacts Management UI

## Task status

**NOT STARTED — specification prepared for project-owner review.** Implementation must not begin until this task is approved.

## 1. Objective and scope

Implement a responsive, accessible, frontend-only Contacts listing at the existing `/contacts` route. Let users inspect people in company context and search/filter only with supplied data. Keep the page ready for a future authorized data provider without connecting APIs or a database.

This task is a read-only listing. Standalone contact details are not included because no contact-detail route is currently configured or established by the project documents.

## 2. Background and source classification

MarketPulse associates contacts with companies; leads may also reference contacts. Contact fields below are those named by the original assessment. The detailed model in `DATABASE_DESIGN.md` is a proposal, not an approved schema.

- **Confirmed requirement:** contact information includes first name, last name, email, phone, designation, company ID, and creation time; contacts are associated with companies; contact search and company association are part of the assessment.
- **Unresolved:** optionality for several contact fields, role-specific contact access, exact database/API identity key, and contact lifecycle rules. Do not infer these from the database proposal or UI/UX proposal.
- **Approved project context:** Task 06 established a frontend company view shape `{ companyId, name, industry?, companySize?, location?, website?, description? }`. Reuse it only to resolve/display a contact's associated company name.

Sources: [assessment](../PROJECT_DOCUMENTATION.md), [architecture](../ARCHITECTURE.md), [database design proposal](../DATABASE_DESIGN.md), [UI/UX proposal](../UI_UX_SPECIFICATION.md), [README](../README.md), [project context](../project.md), [agent rules](../AGENTS.md).

## 3. Proposed frontend data boundary

The page receives data and state through props; it performs no retrieval:

- `contacts`: array of contact view records containing the assessment's `firstName`, `lastName`, and `companyId`; `email`, `phone`, and `designation` may be supplied when available. `createdAt` is documented but is not required for this listing.
- `companies`: optional company view records `{ companyId, name }` used to resolve `companyId` to a display name. Do not embed or fabricate company records.
- `state` and `errorMessage`: caller-provided loading/success/empty/error/unavailable state and message.

The assessment and approved project decisions do not establish a contact identifier property. Resolve the stable row-key mapping with the project owner or a later approved API/view contract before relying on `_id`, `id`, or `contactId`. Do not derive uniqueness from contact names or add a database field as part of this UI task.

Missing optional contact values should display a neutral unavailable marker. If a company reference cannot be resolved from the supplied company records, show an unavailable company label; do not infer the name from the ID.

## 4. Functional requirements

### 4.1 Contact listing

- Replace the existing `/contacts` foundation placeholder with a Contacts page.
- Show a page title and short context description.
- Present first and last name, email, phone, designation, and associated company where supplied.
- Handle missing optional values without inventing content.
- Use supplied data only. Do not create sample contacts or derived business metrics.

### 4.2 Search and filtering

- Search supplied contacts client-side by the documented contact fields: first name, last name, email, phone, and designation. Search may also match the resolved company name because company association is displayed.
- Provide a company filter based on supplied `companyId` associations and the supplied company list. Do not show fabricated company choices.
- Combine search and company filter with AND logic.
- Provide a clear-filters action that resets the search and company filter.
- Show a distinct no-results message when records exist but current filters match none.
- Do not imply search or filters query a server.
- Do not add industry/location filters: those fields describe companies, not contacts, and no contact filter requirement establishes them.

### 4.3 Company context

- Resolve the contact's `companyId` against the supplied company view records and show the company name when available.
- Keep this association contextual and read-only. Do not change company membership or add lead association actions.
- The assessment confirms contacts and leads are related, but this task does not define lead workflow or a contact detail screen.

### 4.4 Detail routes

No `/contacts/:contactId` route currently exists, and the project documentation does not establish a standalone Contact Details screen. Do not add a detail route or page in this task. If owner review establishes a need for one, scope it separately before implementation.

## 5. States

Support and distinguish:

- **Loading:** contact data is being supplied/loaded.
- **Empty:** an available contact collection contains zero records.
- **No results:** contacts exist, but search/filter criteria match none.
- **Error:** supplied state reports an error or contact data is invalid for the documented view contract.
- **Unavailable:** no contact data source/collection was supplied.

Do not render unavailable as a successful empty list. Related-company names may independently be unavailable while the contact list itself is available.

Reuse or generalize the existing `CompanyStateView` visual/state pattern only if entity-specific text and accessible loading labels remain accurate. Avoid regressions to the approved Companies page and avoid duplicating substantial state UI.

## 6. Design, accessibility, and architecture

- Use the established React/JavaScript, Vite, Tailwind CSS, React Router, shared app layout, design tokens, and current MarketPulse visual language.
- Keep the listing responsive for desktop, tablet, and mobile; prevent page-level horizontal overflow. If a table needs horizontal scrolling, make its region keyboard accessible and label it.
- Use a semantic table or comparably accessible list with clear headings, labels for controls, visible focus styles, and meaningful link text.
- Keep contacts connected to their company context rather than presenting unexplained company IDs.
- Reuse applicable Company page patterns, styles, and state components where appropriate. Do not change Companies behavior or dashboard/shared shell styling for unrelated reasons.
- The current role navigation makes Contacts visible to Admin. Other role permissions are unresolved in project documentation; do not change navigation or claim authorization behavior.

## 7. Existing implementation and expected files

**Inspection found:** `/contacts` is configured but renders `FoundationPage`; no Contacts-specific page, list/filter component, detail page, or contacts test exists. `CompanyContactsSection` in `frontend/src/components/companies/CompanyRelatedRecords.jsx` already displays company-scoped contact names and optional contact details. It may inform reusable presentation, but remains a company-detail section.

Likely files for this task:

- `frontend/src/pages/ContactsPage.jsx` — new listing page.
- `frontend/src/components/contacts/ContactListComponents.jsx` — reusable company filter and contacts table/list, if justified.
- `frontend/src/components/contacts/contactFilters.js` — pure client-side filter logic, if separated for tests.
- `frontend/src/routes/routeConfig.jsx` — wire the existing `/contacts` route to the page.
- `frontend/tests/contactFilters.test.js` — focused tests using test-only fixtures.
- `frontend/src/components/companies/CompanyStateView.jsx` — modify only if a small generic enhancement is needed to reuse its state UI safely.
- `README.md` — update structure/status only if needed to reflect actual implementation.

This is an expected-file guide, not authorization for unrelated refactoring. Do not modify backend files, database design, or other task specifications.

## 8. Acceptance criteria

- `/contacts` renders the Contacts listing inside the existing application layout.
- The page accepts the documented view records through props and has no embedded sample records or API/database calls.
- Contact fields and company names display from supplied records; missing optional values and unresolved company names are handled honestly.
- Search works case-insensitively on supplied documented fields; company filtering works from supplied company associations; combined filters use AND; clear filters resets controls.
- Empty collection, no-results, loading, error, and unavailable states are distinct.
- No unsupported contact fields, requiredness, role permissions, or identifiers are invented.
- No standalone contact detail route, CRUD workflow, backend/API integration, or authentication behavior is added.
- Responsive layout and keyboard/screen-reader semantics follow existing patterns.
- Existing Companies, dashboard, shell, and unrelated uncommitted changes remain unaffected.

## 9. Testing and verification

- Add focused pure-logic tests for the documented contact fields, case-insensitive search, company association filter, combined filters, clear-filter reset, and empty/no-results distinction. Use fixtures in tests only.
- Test data validation and missing optional fields without requiring those values.
- Run the existing frontend production build.
- Verify the `/contacts` route and state/data boundary. Report whether verification was source-level, HTTP smoke, or browser-level.
- Inspect responsive/accessibility behavior in a browser only when available; report unverified visual, keyboard, and screen-reader behavior honestly.
- Do not add dependencies or a test framework. If component-level tests require new tooling, state that limitation and use the existing test setup.

## 10. Out of scope

- Backend APIs, MongoDB/Mongoose, persistence, or data fetching.
- Contact create/edit/delete forms or CRUD operations.
- Contact detail route/page, unless separately approved.
- Lead management, lead creation, or contact-to-lead actions.
- Contact import/export, server-backed pagination, or fabricated records.
- Authentication, role authorization, or changes to role navigation.
- Changes to Companies, dashboard, or unrelated modules beyond a narrowly justified shared-component adjustment.
- New dependencies, commits, pushes, or deployment.

## 11. Documentation and handoff

After Task 07 is approved and implemented, record the actual implementation files, verification results, remaining limitations, and owner-review status in this task file and the master tracker. Do not mark it COMPLETED before explicit project-owner approval.

Stop after Task 07 implementation and wait for project-owner review.
