# TASK 07 — Contacts Management UI

## Task status

**COMPLETED — project-owner directed.** The implementation and verification history is recorded below.

## 1. Objective and scope

Implement a responsive, accessible, frontend-only Contacts listing at the existing `/contacts` route. Let users inspect people in company context and search/filter only with supplied data. Keep the page ready for a future authorized data provider without connecting APIs or a database.

This task is a read-only listing. Standalone contact details are not included because no contact-detail route is currently configured or established by the project documents.

## 2. Background and source classification

MarketPulse associates contacts with companies; leads may also reference contacts. Contact fields below are those named by the original assessment. The detailed model in `DATABASE_DESIGN.md` is a proposal, not an approved schema.

- **Confirmed requirement:** the assessment names first name, last name, email, phone, designation, company ID, and creation time as contact information; contacts are associated with companies; users can search contacts and view contacts associated with a company.
- **Unresolved:** requiredness of individual contact fields, role-specific contact access, exact database/API identity key, and contact lifecycle rules. Do not infer these from the database proposal or UI/UX proposal.
- **Proposal, pending Task 07 owner approval:** a company filter is listed in `UI_UX_SPECIFICATION.md`, which `ARCHITECTURE.md` classifies as a proposal. This spec includes a client-side company filter as a candidate behavior for review; it is not an approved assessment requirement. Pagination is also mentioned in the UI/UX proposal but is not included in this proposed Task 07 scope.
- **Approved project context:** Task 06 established a frontend company view shape `{ companyId, name, industry?, companySize?, location?, website?, description? }`. Reuse it only to resolve/display a contact's associated company name.

Sources: [assessment](../PROJECT_DOCUMENTATION.md), [architecture](../ARCHITECTURE.md), [database design proposal](../DATABASE_DESIGN.md), [UI/UX proposal](../UI_UX_SPECIFICATION.md), [README](../README.md), [project context](../project.md), [agent rules](../AGENTS.md).

## 3. Proposed frontend data boundary

The page receives data and state through props; it performs no retrieval:

- `contacts`: array of contact view records using only the documented fields `firstName`, `lastName`, `email`, `phone`, `designation`, `companyId`, and optionally `createdAt`. The assessment does not define field requiredness. The page must handle absent values without asserting that they are invalid; a later approved API contract can define requiredness.
- `companies`: optional company view records `{ companyId, name }` used to resolve `companyId` to a display name. Do not embed or fabricate company records.
- `state` and `errorMessage`: caller-provided loading/success/empty/error/unavailable state and message.

The assessment and approved project decisions do not establish a contact identifier property. Resolve the stable row-key mapping with the project owner or a later approved API/view contract before relying on `_id`, `id`, or `contactId`. Do not derive uniqueness from contact names or add a database field as part of this UI task.

Missing optional contact values should display a neutral unavailable marker. If a company reference cannot be resolved from the supplied company records, show an unavailable company label; do not infer the name from the ID.

When a contacts array is available, any displayed total must be computed from its supplied record count before filters. Do not present the filtered row count as the total contact count or fabricate a metric.

## 4. Functional requirements

### 4.1 Contact listing

- Replace the existing `/contacts` foundation placeholder with a Contacts page.
- Show a page title and short context description.
- Present first and last name, email, phone, designation, and associated company where supplied.
- Handle missing optional values without inventing content.
- Use supplied data only. Do not create sample contacts or derived business metrics.

### 4.2 Search and filtering

- Search supplied contacts client-side by documented contact fields when those values are present: first name, last name, email, phone, and designation. Search may also match the resolved company name because company association is displayed.
- **Proposed, owner approval required:** provide a company filter based on supplied `companyId` associations and the supplied company list. Do not show fabricated company choices. If this proposal is not approved, omit the control and keep company association display.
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

**Inspection findings (2026-12-09):** `/contacts` is configured in `frontend/src/routes/routeConfig.jsx` and currently renders `FoundationPage`. The Contacts navigation item already exists in `frontend/src/config/navigation.js` and is currently visible to the Admin role; other role access is unresolved. There is no Contacts-specific page, list/filter component, detail route/page, or Contacts test. `CompanyContactsSection` in `frontend/src/components/companies/CompanyRelatedRecords.jsx` displays company-scoped contact names and optional contact details, but is not a general contacts listing. `CompanyStateView` in `frontend/src/components/companies/CompanyStateView.jsx` has company-specific copy; reuse its visual pattern or carefully generalize only if that does not alter Companies behavior. Existing company list components demonstrate the project's table, filter, summary, responsive overflow, and focus styling patterns. Tests use Node's built-in `node:test`; `frontend/package.json` has no test script or component-testing dependency.

Likely files for this task:

- `frontend/src/pages/ContactsPage.jsx` — new listing page.
- `frontend/src/components/contacts/ContactListComponents.jsx` — searchable contacts table/list; add a company filter only if the owner approves that proposal.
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
- Search works case-insensitively on supplied documented fields. If the proposed company filter is approved, it works from supplied company associations; approved active filters combine with AND, and clear filters resets them.
- Empty collection, no-results, loading, error, and unavailable states are distinct.
- No unsupported contact fields, requiredness, role permissions, or identifiers are invented.
- No standalone contact detail route, CRUD workflow, backend/API integration, or authentication behavior is added.
- Responsive layout and keyboard/screen-reader semantics follow existing patterns.
- Existing Companies, dashboard, shell, and unrelated uncommitted changes remain unaffected.

**Company-filter qualification:** those filter-specific acceptance points apply only if the project owner approves the proposed company filter described in §2 and §4.2. Without that approval, company association display remains in scope and the filter acceptance points are omitted.

## 9. Testing and verification

- Add focused pure-logic tests for the documented contact fields, case-insensitive search, combined filters, clear-filter reset, and empty/no-results distinction. Test company filtering only if approved. Use fixtures in tests only.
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

## 12. Open decisions for project-owner review

1. Approve or remove the proposed company filter; it appears in the UI/UX proposal but is not a confirmed assessment requirement.
2. Confirm an approved contact identifier/view key before implementation needs stable row identity. Neither `_id`, `id`, nor `contactId` is selected by the assessment or approved architecture.
3. Confirm whether an individual contact detail route is desired in a separately scoped task. The assessment names a Contacts management page but no standalone Contact Details page or route.
4. Confirm role access to the Contacts listing. Current navigation exposes it to Admin only; other role permissions are unresolved. This task must not change role navigation or imply authorization.
5. Confirm contact field requiredness only as part of an approved schema/API contract. The assessment lists contact fields but does not state which are mandatory; the database design's requiredness is a proposal.

## 13. Preparation history

- **Prepared:** 2026-12-09, based on inspection of the current repository and project documentation.
- **Preparation status:** The specification was prepared for review before implementation; this preparation status is superseded by the implementation record below.
- **Earlier preparation brief:** `tasks/task-7-prepare-contacts-management-ui` is preserved. This file is the canonical, self-contained Task 07 implementation specification.
- **Task history references:** Task 05 dashboard record: `tasks/task-05-dashboard-redesign.md`; Task 06 specification, implementation, approval, and audit record: `tasks/task-06-companies-management-ui.md`.
- **Preparation verification:** At specification-preparation time this was documentation-only; no application tests or build were run in that phase. The implementation checks are recorded below.

## 14. Implementation record — 2026-12-09

- **Status:** IMPLEMENTED — OWNER REVIEW PENDING. The project owner explicitly requested implementation. Task 07 is not marked COMPLETED pending project-owner review.
- **Implemented:** Replaced the `/contacts` foundation placeholder with a prop-driven listing, wired the existing route, added case-insensitive local search over documented contact fields and a supplied company name when resolvable, added a total count from the supplied unfiltered records, and displayed company association only from supplied company records. Missing values display neutral unavailable markers. No sample contacts or backend/API calls were added.
- **Company filter:** Not implemented. It remains a proposal in the UI/UX specification and was not approved as a required control. The page retains company association display.
- **Contact identifier:** No approved ID exists. Row keys use documented field values plus the supplied record position for rendering only; this is not a stable business identifier and should be revisited if an API contract provides one.
- **States:** Loading, empty, no-results, error, and unavailable are represented separately. With no data provider connected, the existing route displays the unavailable state.
- **Files created:** `frontend/src/pages/ContactsPage.jsx`; `frontend/src/components/contacts/ContactListComponents.jsx`; `frontend/src/components/contacts/ContactsStateView.jsx`; `frontend/src/components/contacts/contactData.js`; `frontend/tests/contactData.test.js`.
- **Files modified:** `frontend/src/routes/routeConfig.jsx`; `description.md`; this task record.
- **Verification:** `node --test tests/contactData.test.js` passed (8/8). `npm.cmd run build` passed. The existing Vite server returned HTTP 200 for `/contacts` and the Contacts page/component modules. A second Vite process could not start because the existing server holds the project lock. HTTP responses confirm SPA/module serving only; no browser rendering, responsive interaction, keyboard, screen-reader, or console checks were performed.
- **Remaining decisions/limitations:** No contact data provider is connected. Stable contact identity and non-Admin role access remain unresolved. Company filtering remains a proposal requiring explicit owner approval. The existing test setup supports pure Node tests only; component behavior was not browser-tested.
- **Git/deployment:** No commit, push, or deployment was performed. Existing unrelated work was preserved.

## 15. Project-owner completion decision — 2026-12-09

- **Decision:** The project owner explicitly directed that Task 07 be marked COMPLETED in the Task 08 specification-preparation request.
- **Status:** COMPLETED. This decision supersedes the implementation record's earlier OWNER REVIEW PENDING status. The unresolved company-filter proposal, contact identifier, and role-access questions remain documented; they were not implemented as requirements.
