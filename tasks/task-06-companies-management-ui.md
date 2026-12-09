# TASK 06 — Companies Management UI

## 1. Objective

Implement a professional, responsive Companies Management module for MarketPulse using the existing React frontend architecture and approved design system.

The module should allow users to view, search, filter, and inspect company information through a structured interface.

This task is frontend-only. Backend APIs, database operations, and actual company records are not included.

## 2. Project context

MarketPulse is a B2B sales and marketing intelligence platform focused on jewellery businesses.

The Companies module is intended to support account management for jewellery manufacturers, wholesalers, and retailers.

Follow the existing:
- React + JavaScript architecture.
- Vite setup.
- Tailwind CSS styling.
- React Router configuration.
- Shared application layout.
- Dashboard visual language.

Read the existing project documentation before implementation.

## 3. Required functionality

### A. Companies listing page

Implement the existing Companies route.

The page should include:

- Page title and concise description.
- Total companies summary, only when supported by supplied data.
- Search field for company name.
- Industry filter.
- Company-size filter.
- Location filter, if supported by the existing data contract.
- Clear filters action.
- Companies data table.
- Appropriate empty, loading, error, and unavailable states.

### B. Companies table

Display the following fields where supported:

- Company name.
- Industry.
- Company size.
- Location.
- Website.
- Status, only if an approved status field exists.
- Available row actions.

Requirements:
- Clear column headings.
- Readable typography and spacing.
- Responsive behavior on smaller screens.
- Appropriate handling of missing values.
- Keyboard-accessible interactions.
- Avoid unnecessary table columns.

Do not invent additional database fields.

### C. Company details page

Implement the existing company detail route.

The page should provide a structured company profile with sections for:

- Company overview.
- Industry and company size.
- Website and location.
- Company description, if supplied.
- Related contacts section.
- Related leads section.
- Recent activity section, if supported.

Related sections should have clear empty or unavailable states.

Use the existing route parameter and do not hardcode a company record.

### D. Search and filtering

Implement client-side search and filtering using supplied data props.

- Search should filter company names.
- Industry and company-size filters should work.
- Location filtering should work only if location is present in the supplied data.
- Multiple active filters should combine correctly.
- Clear filters should reset all filter values.
- Show a useful empty state when no results match.

Do not pretend these controls search a backend.

### E. Reusable components

Create or reuse components where justified:

- CompaniesTable
- CompanyFilters
- CompanySummary
- CompanyProfile
- EmptyState or existing shared state components

Avoid creating components solely to increase file count.

Keep presentation separate from future API retrieval.

## 4. Data contract

Use a documented, frontend-only data contract.

A company may contain:

- `companyId`
- `name`
- `industry`
- `companySize`
- `location`
- `website`
- `description`

Treat optional fields as optional.

Do not invent or assume database fields beyond the documented contract.

The module must accept supplied data through props or a clear component boundary.

No fabricated company records should be introduced.

## 5. States

Support:

- Loading.
- Empty: no companies exist.
- No search/filter results.
- Error.
- Unavailable: no data source is connected.

Keep these states visually consistent with the dashboard.

Distinguish an empty result from unavailable data.

## 6. Design requirements

- Follow the existing MarketPulse dashboard design.
- Maintain the dark navy sidebar and light workspace.
- Use the established purple primary accent.
- Use consistent card borders, spacing, typography, and focus states.
- Keep the page professional and information-dense without overcrowding.
- Ensure desktop, tablet, and mobile responsiveness.
- Avoid generic dashboard templates and unnecessary decorative elements.

## 7. Technical constraints

- Follow `AGENTS.md`.
- Use React, JavaScript, Tailwind CSS, and existing dependencies.
- Use existing React Router routes.
- Do not introduce TypeScript.
- Do not add dependencies without identifying a genuine need and requesting approval.
- Do not modify backend code.
- Do not implement authentication or authorization.
- Do not fabricate company data.
- Do not implement CRUD operations or API calls.
- Do not redesign unrelated modules.
- Do not commit, push, or deploy.

## 8. Acceptance criteria

- Companies listing page is implemented.
- Search and supported filters work with supplied data.
- Clear filters works.
- Company details route displays a structured profile.
- Related sections have appropriate states.
- Components are reusable and suitable for future API integration.
- Missing optional fields are handled gracefully.
- All required states are supported.
- Layout works across desktop, tablet, and mobile.
- Existing dashboard and application shell remain unaffected.
- Production build succeeds.
- Documentation is updated only where necessary.

## 9. Testing requirements

- Run production build.
- Start development server.
- Verify Companies listing route.
- Verify company detail route with a route parameter.
- Test search and combined filters using temporary test data only in tests, not production UI.
- Test clearing filters.
- Test empty, no-results, unavailable, and error states.
- Check responsive behavior where browser testing is available.
- Report unverified browser behavior honestly.

## 10. Out of scope

- MongoDB integration.
- Backend APIs.
- Company creation, editing, and deletion.
- Authentication and role enforcement.
- Contact and lead CRUD functionality.
- Campaign management.
- Real-time notifications.
- Import/export.
- Pagination backed by an API.

## 11. Completion report

Provide:
1. Files created and modified.
2. Pages and components implemented.
3. Search/filter functionality.
4. Company data contract.
5. State handling.
6. Responsive and accessibility checks.
7. Build and test results.
8. Remaining limitations.
9. Confirmation that no commit, push, or deployment occurred.

Stop after Task 06 and wait for project-owner review.
## Tracker record — active task

- **Task number and title:** TASK 06 — Companies Management UI
- **Status:** NOT STARTED, per project-owner direction.
- **Original scope:** The specification above is the complete approved scope for preparation; implement only its listed frontend behavior and constraints.
- **Implementation summary:** None recorded; this task is not started.
- **Files created or modified for this task:** None recorded.
- **Verification/testing:** Not run; implementation has not started.
- **Review decision:** Awaiting project-owner review after implementation.
- **Remaining limitations / reconciliation note:** At tracker reconciliation time, uncommitted Companies UI source and test files already exist in the workspace. No Task 06 implementation report or approval record was found. Those files were left untouched. This workspace evidence conflicts with NOT STARTED; project-owner confirmation is needed before implementation work continues.

## Implementation record — 2026-12-09

- **Status:** IMPLEMENTED — OWNER REVIEW PENDING. This supersedes the earlier NOT STARTED tracker snapshot above; the original specification and prior note are retained as history.
- **Implementation summary:** Standardized the frontend view contract on `companyId` and `name`, made optional fields non-required, conditionally exposed location filtering, added supplied-data company totals, rendered optional descriptions, and removed unrelated company fields from the table/profile. Preserved the existing routes, related-record sections, states, styling, and accessible table behavior.
- **Files modified:** `frontend/src/components/companies/companyFilters.js`; `frontend/src/components/companies/CompanyListComponents.jsx`; `frontend/src/pages/CompaniesPage.jsx`; `frontend/src/pages/CompanyDetailsPage.jsx`; `frontend/tests/companyFilters.test.js`.
- **Verification:** `node --test tests/companyFilters.test.js` passed (10/10). `npm.cmd run build` passed. Existing Vite server returned HTTP 200 for `/companies`, `/companies/test-company`, and transformed page modules. Browser rendering, responsive interactions, and screen-reader behavior were not tested.
- **Remaining limitations:** The route has no data provider by design, so the UI displays unavailable until records and state are supplied. No component-level test tooling is configured; no dependency or test framework was added. Project-owner review is pending.

## Project-owner approval — 2026-12-09

- **Review decision:** APPROVED by the project owner after the final owner review audit.
- **Final status:** COMPLETED.
- **History:** The prior implementation report and owner-review-pending status above are retained as historical entries; this approval supersedes the pending status.

## Final consistency audit correction — 2026-12-09

- **Status:** The project-owner-approved Task 06 remains COMPLETED. This audit corrected the implementation and refreshes the verification record; it does not begin Task 07.
- **Issues found:** The company view validator accepted unsupported company fields, and the size filter used a fixed option list instead of supplied values. The existing UI otherwise used `companyId`/`name`, supported optional description, conditionally showed location filtering, counted supplied records, matched detail routes by `companyId`, and retained the requested states and related sections.
- **Corrections:** The view contract now rejects fields beyond `companyId`, `name`, and optional `industry`, `companySize`, `location`, `website`, `description`. Company-size choices are derived from supplied records. No fabricated company data was added.
- **Files modified by this audit:** `frontend/src/components/companies/companyFilters.js`; `frontend/src/components/companies/CompanyListComponents.jsx`; `frontend/tests/companyFilters.test.js`; `description.md`.
- **Verification:** `node --test tests/companyFilters.test.js` passed (11/11); `npm.cmd run build` passed. An existing Vite development server returned HTTP 200 for `/companies`, `/companies/audit-check-id`, and both company page modules. Starting a second Vite process was refused because the existing project server held the lock; the running server was used for route smoke checks. These HTTP responses verify SPA serving/module access, not browser rendering or React interactions.
- **Scope conflict / limitation:** The original assessment asks for company sorting and pagination and lists additional company fields, while the approved Task 06 frontend view contract is limited to the fields above and does not include sorting or pagination. The broader `DATABASE_DESIGN.md` and `UI_UX_SPECIFICATION.md` details are proposals. This correction did not silently expand scope; the assessment-versus-approved-Task-06 scope conflict remains for owner direction.
- **Task tracking:** `description.md` continues to mark Task 06 COMPLETED and Task 07 Contacts Management UI NOT STARTED. Task 07 specification was not changed.
- **Git/deployment:** No commit, push, or deployment was performed. Existing worktree and staging state were preserved.
