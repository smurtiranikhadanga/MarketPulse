# TASK 08 — Leads Management UI

## Task status

**IMPLEMENTED — OWNER REVIEW PENDING.** The approved display scope and required checks are complete. Unresolved schema and workflow decisions remain open; await owner review before Task 09.

## 1. Objective and scope

Prepare a frontend-only Leads management screen at the existing `/leads` route. The future screen should help sales users review opportunities in company/contact context and support documented lead work when supplied data and approved action boundaries are available. It must use the existing MarketPulse shell and visual patterns. It must not connect to backend APIs or MongoDB in this task.

This file is the self-contained implementation specification. The requirements below separate assessment-confirmed behavior from proposals in `DATABASE_DESIGN.md` and `UI_UX_SPECIFICATION.md`.

## 2. Project context and source classification

MarketPulse tracks potential sales opportunities that connect target companies, contacts, sales representatives, follow-up work, and conversion progress. Lead status is part of the assessment workflow. Company intent is a separate company-level concept; do not invent a lead intent score.

### Confirmed by the original assessment

- The application has a Leads management page/module.
- Users create leads, associate a lead with a company and a contact, assign leads to sales representatives, update status, add notes, schedule follow-ups, and track lead conversion.
- The exact lead statuses are `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, and `Lost`.
- Sales representatives view assigned leads and update progress. Sales managers view leads across their teams.
- Lead totals and converted-lead analytics are dashboard metrics. This does not define a lead-list response contract or conversion formula.

### Proposal, not an approved schema or UI contract

- `DATABASE_DESIGN.md` proposes `_id`, `companyId`, optional `contactId`, `assignedToUserId`, `status`, note subdocuments, `followUpAt`, `convertedAt`, `estimatedValue`, and timestamps. It explicitly leaves requiredness or behavior unresolved for several items.
- `UI_UX_SPECIFICATION.md` proposes a list/table with status, company, optional contact, assigned representative, follow-up date, conversion information, and estimated value only if approved. It also proposes search, filters, and status sorting.
- The dashboard implementation defines aggregate lead chart props. These contracts are for analytics only and do not define individual lead records or authorize list fields/actions.

### Unresolved

- There is no approved frontend/API lead identifier or schema. The database proposal's `_id` is not an approved frontend view key.
- Assessment wording says to associate a lead with a contact but does not settle whether every lead must have one. The database proposal makes `contactId` optional.
- Joint versus single-representative assignment, team boundaries, and who may create or reassign a lead need a precise UI permission contract.
- Status transition rules, reopening a converted/lost lead, and conversion timestamp/definition are unspecified.
- Notes format/history and the relationship between `followUpAt` and Tasks are unresolved.
- The assessment does not specify a lead source field, lead-specific intent score, or list-specific search/filter requirements. Do not add those as requirements.
- The assessment dashboard mentions estimated value for open opportunities, but currency, precision, source, and a per-lead field are unresolved. Do not display or aggregate value without an approved definition.
- Lead creation timestamps are not identified as a Lead field in the assessment. `createdAt`/`updatedAt` appear in the database proposal only.

Sources: [assessment](../PROJECT_DOCUMENTATION.md), [architecture](../ARCHITECTURE.md), [database design proposal](../DATABASE_DESIGN.md), [UI/UX proposal](../UI_UX_SPECIFICATION.md), [project context](../project.md), [README](../README.md), [Task 05](task-05-dashboard-redesign.md), [Task 06](task-06-companies-management-ui.md), [Task 07](task-07-contacts-management-ui.md), [agent rules](../AGENTS.md).

## 3. Existing implementation inspection

Inspection on 2026-12-09 found:

- `/leads` is defined in `frontend/src/routes/routeConfig.jsx` and currently renders `FoundationPage`. There is no `/leads/:leadId` route.
- The Leads navigation item already exists in `frontend/src/config/navigation.js` for Admin, Sales Manager, and Sales Representative. Preserve it; do not alter role navigation or implement authorization in this task.
- No Leads page, lead listing/form component, lead-specific state component, or lead tests exist under `frontend/src` or `frontend/tests`.
- `frontend/src/components/dashboard/LeadDistributionChart.jsx` accepts an aggregate `distribution` of `{ status, count }` for the seven assessment statuses. It is not an individual lead source.
- `frontend/src/components/dashboard/LeadTrendChart.jsx` accepts monthly aggregate rows `{ label, leads, converted }`.
- `frontend/src/components/dashboard/PerformanceCharts.jsx` accepts representative aggregates `{ representativeId, name, assignedLeads, convertedLeads }`; its component does not calculate conversion rates. These visualization props do not establish lead record identity or assignment mappings.
- `frontend/src/pages/DashboardPage.jsx` documents dashboard metrics such as `totalLeads` and chart data props. No real provider is connected.
- Company and Contact pages establish visual/data-presentation patterns, but Contacts currently has no approved stable contact ID. A lead-contact link or join must not assume a contact identifier.
- Existing tests use Node's built-in `node:test`; `frontend/package.json` has no test script or component-testing dependency.

Task-file naming note: the requested `tasks/task-05-dashboard-ui.md` was not present. The actual Task 05 record is `tasks/task-05-dashboard-redesign.md`; that file and the actual Task 06/07 records were inspected. No task history file was overwritten.

## 4. Proposed frontend data boundary

The eventual page must receive data and state through props or another explicitly approved frontend boundary. It must not fetch data itself or embed production/test records.

Candidate page inputs for project-owner review:

- `leads`: supplied lead view records.
- `companies`: supplied company display records to resolve company references; the approved Task 06 view shape is `{ companyId, name }`.
- `contacts`: supplied contact display records. The Task 07 view fields include `firstName`, `lastName`, `email`, `phone`, `designation`, `companyId`, and optional `createdAt`, but no approved contact ID exists to resolve a lead contact reference.
- `representatives`: supplied sales-representative display data, if its identity and name mapping are approved.
- `state`, `errorMessage`: caller-provided `loading`, `success`, `empty`, `error`, or `unavailable` list state.

Potential record fields such as `companyId`, `contactId`, `assignedToUserId`, `notes`, `followUpAt`, `convertedAt`, `createdAt`, and `updatedAt` use names from the database design proposal. They are candidate view keys only, not approved schema/API requirements. Their exact types, requiredness, identifier mapping, note shape, and timestamp representation need owner approval before implementation depends on them. The confirmed statuses must use the seven exact labels above.

Do not invent `source`, `leadScore`, `intentScore`, `leadName`, conversion-rate, or estimated-value fields. If a related company/contact/representative cannot be resolved from supplied data, show an honest unavailable value instead of exposing a raw ID or fabricating a name.

If the list displays a total, calculate it from the supplied lead array before any approved filtering. Do not treat filtered count as total or show a total when data is unavailable.

No stable lead ID is selected. Until an approved identifier is available, implementation must not build edit/status/assignment actions that target a lead by a guessed key. A render-only React key may be used for a read-only list, with its stability limitation documented; it is not a business identifier.

## 5. Listing and behavior

### Confirmed business behavior to represent

- Provide a Leads destination/list view for supplied records.
- Preserve company association and contact association where the corresponding supplied references can be resolved.
- Represent status using only the seven confirmed assessment values.
- Support documented lead work—creation, company/contact association, representative assignment, status update, notes, follow-up scheduling, and conversion tracking—only after the owner approves a data/action contract that makes each action functional. Do not render controls that have no supplied callback or real operation.
- Show representative assignment only when supplied data resolves the representative. Do not infer assignment from dashboard totals.

### Proposed list layout for owner review

The UI/UX proposal suggests a responsive table or list with status, company, optional contact, assigned representative, follow-up date, and conversion information. Use only fields supplied by the approved view contract. Estimated value can appear only after its field and currency definition are approved. Creation time may be included only if an approved lead view contract supplies it.

### Search, filters, sorting, and pagination

- The primary assessment does not specify search or filter behavior for the Leads list. UI/UX proposal §6.7 suggests search, filters, and status sorting.
- Candidate search/filter controls (status, company, assigned representative) and status sorting require project-owner approval. Do not implement a lead-source filter because no lead source field is documented.
- Do not invent date, intent, conversion-rate, or revenue filters/sorts. Pagination is mentioned generally in UI/UX patterns but is not an assessment-specific Leads requirement; include it only if owner-approved and supported by supplied paging data.
- Any approved client-side search/filter must operate only on supplied records, combine approved criteria predictably, and provide a clear action to reset those criteria. Do not imply it queries a server.
- No filters may change which records a user is authorized to access. The list receives only records already scoped by its future authorized data provider.

### Details and related entities

- No standalone Lead Details route is currently configured, and the assessment page inventory names a Leads page but not Lead Details. Do not invent `/leads/:leadId` or a detail workflow in this task without separate approval.
- Company and contact association labels may be displayed only when supplied data resolves them. If both references are supplied, same-company validation appears in the database proposal, not the approved schema; do not silently invent client-side enforcement.
- A follow-up date is not automatically a Task. The relationship and intended UI between lead follow-up reminders and distinct assigned Tasks remain unresolved.
- Do not add activity timeline, campaign attribution, or intent details to Leads without an approved source and scope.

## 6. State handling

The listing must distinguish:

- **Loading:** records are being supplied.
- **Empty:** source is available and supplies zero leads.
- **No results:** records exist, but approved search/filter criteria match none.
- **Error:** source reports an error or records fail the approved view contract.
- **Unavailable:** no lead data source is connected or no records were supplied.

Do not treat unavailable data as a successful empty list. Show zero distinctly from unavailable. Related company, contact, or representative lookups may independently be unavailable while lead records remain available.

For any create/update action later approved, show success or failure only in response to a real operation result; do not simulate persistence.

## 7. Design, responsiveness, and accessibility

- Follow the existing React/JavaScript, Vite, Tailwind CSS, React Router, design tokens, shared layout, and hybrid MarketPulse visual language.
- Do not redesign the dashboard, sidebar, header, or application shell.
- Use semantic table/list structure, clear column headings, labelled inputs, visible keyboard focus, and accessible names for controls and status.
- Keep the page usable on desktop, tablet, and mobile. A wide table may use a labelled, keyboard-focusable horizontal-scroll region; avoid page-level horizontal overflow.
- Reuse existing table, state, spacing, and input patterns where appropriate without changing completed Company or Contact behavior.
- Do not change role navigation or claim that frontend role visibility enforces authorization.

## 8. Expected files and reusable components

Likely files, subject to actual implementation inspection:

- `frontend/src/pages/LeadsPage.jsx` — existing `/leads` listing page.
- `frontend/src/components/leads/LeadListComponents.jsx` — table/list and only owner-approved search/filter controls.
- `frontend/src/components/leads/leadData.js` — pure validation, lookup, and approved filter helpers if separation is useful.
- `frontend/src/components/leads/LeadStateView.jsx` — entity-appropriate state presentation or a small shared-state abstraction if safe.
- `frontend/src/routes/routeConfig.jsx` — wire the existing `/leads` route to the page; do not add an unapproved detail route.
- `frontend/tests/leadData.test.js` — focused unit tests using fixtures only in tests.
- `tasks/task-08-leads-management-ui.md` and `description.md` — implementation record and tracker update after the future approved task.

This list is guidance, not permission to refactor unrelated files. Do not modify database design, dashboard contracts, backend code, or other task specifications during Task 08 implementation.

## 9. Technical constraints

- Frontend-only React and JavaScript, using existing Vite, Tailwind, React Router, and installed dependencies.
- Keep retrieval and persistence outside presentation components; no API calls, MongoDB access, or invented API contract.
- No fabricated leads, companies, contacts, users, or analytics.
- Do not add dependencies or a testing framework without approval.
- No authentication, authorization, or navigation-policy changes.
- The project-owner sequencing instruction is to complete all 10 frontend tasks before moving to the demo-data layer or backend integration. This task remains frontend-only; do not define or begin later tasks here.
- Do not implement a standalone details route unless separately approved.
- Do not alter completed dashboard, Company, or Contact modules beyond a narrowly justified and approved shared-component change.
- Do not commit, push, or deploy.

## 10. Acceptance criteria for the future implementation

- The existing `/leads` route renders a Leads page within the existing shell.
- The page accepts a documented, owner-approved lead view contract and displays only supported/supplied values.
- The seven assessment statuses are used exactly; no additional statuses or transition rules are invented.
- Company/contact/representative labels resolve only from supplied related records.
- Lead total uses the supplied unfiltered record array and is absent when data is unavailable.
- Search, filters, sorting, and pagination are included only after explicit approval; they operate on supplied data and have clear reset behavior where applicable.
- Any create, assignment, status, note, follow-up, or conversion control is functional through an approved operation boundary; no dead or simulated controls are shown.
- Loading, empty, no-results, error, and unavailable states remain distinct.
- No source, lead-level intent score, unapproved value/currency, fake lead, unapproved identifier, or unapproved detail route is introduced.
- The page is responsive and accessible, existing modules and shell are preserved, and production build/relevant tests pass.

## 11. Testing and verification for implementation

- Use existing Node `node:test` for pure logic; do not add a framework just for component tests.
- Test status contract and unknown statuses, supplied relationship resolution, missing optional values, count calculations, search/filter behavior only if approved, clear reset, empty versus no-results, unavailable/error states, and identifier behavior according to the approved contract.
- Use temporary lead/company/contact/representative objects only inside tests. Never place fixtures in production page code.
- Run focused Leads tests and `npm.cmd run build` from `frontend`.
- Start or use the development server and verify the `/leads` route plus relevant module responses. Distinguish HTTP/source smoke checks from actual browser interaction testing.
- Inspect responsive behavior, keyboard accessibility, and console output in a browser if browser tooling is available; report any unverified behavior honestly.

## 12. Documentation after implementation

After Task 08 is approved and implemented, append the actual files, supported data/action contracts, implemented requirements, tests/build/route results, unresolved decisions, and owner-review status here. Update `description.md` with the true Task 08 status. Do not mark it COMPLETED before verification and explicit owner approval. Preserve this specification and prior task history.

## 13. Explicit out of scope

- Backend APIs, MongoDB/Mongoose schemas, persistence, and demo-data seeding.
- Invented API response shapes, business rules, field names, requiredness, or lead identifiers.
- Lead source, lead-level intent scoring, estimated-value calculations, currency, or conversion-rate calculations without owner-approved definitions.
- Fake production records or simulated successful writes.
- Unapproved filters, sorting, pagination, or role-based access behavior.
- Standalone lead-detail route/page unless separately approved.
- Campaign attribution, contact-level campaign engagement, or automatic Task creation from `followUpAt`.
- Changes to the dashboard, Company/Contact workflows, shared shell, or navigation unrelated to this task.
- New dependencies, commits, pushes, or deployment.

## 14. Open decisions for project-owner review

1. Approve the normalized frontend lead view shape and the mapping from any database `_id` to a stable lead identifier.
2. Decide whether a lead must reference a contact. The assessment requires association but does not state optionality; the database proposal allows it to be optional.
3. Decide whether assignment is single or joint, which roles may create/assign/reassign, and how a manager's team is defined. Backend authorization remains authoritative.
4. Define valid status transitions, reopening rules, and what qualifies as conversion before designing transition or conversion controls.
5. Approve note shape/history, follow-up date format, and how `followUpAt` relates to Tasks.
6. Approve whether the Leads list needs search, status/company/representative filters, status sorting, or pagination; these appear in UI/UX proposals, not as specific assessment list requirements.
7. Confirm whether any lead-source field exists. None is specified in the assessment or current lead schema proposal.
8. Decide whether to expose estimated opportunity value on a lead and, if so, approve field, currency, precision, and aggregation semantics. Do not derive it from company revenue.
9. Confirm whether `createdAt`/`updatedAt` should appear in the Leads view; they are proposed timestamps, not lead fields stated by the assessment.
10. Confirm whether a standalone Lead Details screen is needed in a separate scope.

## 15. Preparation record

- **Prepared:** 2026-12-09, from the current repository and specified project documents.
- **Existing code inspected:** `/leads` route, role navigation, Dashboard lead metric/chart contracts, Company and Contact view patterns, test setup, and frontend dependencies.
- **Task 07 status:** The Task 08 preparation request explicitly directed Task 07 to COMPLETED; that status decision is recorded in the Task 07 file and master tracker.
- **Preparation status:** The spec was prepared before the project owner directed implementation; its original review-pending state is superseded by the implementation request.
- **Verification:** Documentation preparation was completed before implementation began. The implementation verification is recorded below.
- **Earlier task file naming:** The current repository uses `tasks/task-05-dashboard-redesign.md`; the requested alternate Task 05 filename was not found.

## 16. Implementation record — 2026-12-09

- **Status:** IMPLEMENTED — OWNER REVIEW PENDING. The project owner explicitly requested implementation. Task 08 is not marked COMPLETED before project-owner review.
- **Implemented:** Replaced the `/leads` foundation placeholder with a prop-driven, read-only Leads list; displayed the exact seven assessment statuses; resolved company names only from supplied Task 06 company view records; calculated total leads from the supplied unfiltered array; and provided loading, empty, error, and unavailable states. A no-results state component is available for future approved search/filter criteria, but no search or filters were added because the current specification marks them as proposals pending approval.
- **Data boundary:** `LeadsPage` accepts `leads`, `companies`, `state`, and `errorMessage`. The component reads optional presentation values `status` and `companyId` from supplied lead records. These remain a minimal frontend display contract using names in the database proposal, not a database schema or API contract; neither field is required. No lead ID is consumed.
- **Relationships and actions:** A company name is shown only when the supplied company map resolves it. Contact and representative labels remain explicitly unavailable because approved contact/user identifier mappings are not established. No create, assignment, status-change, note, follow-up, conversion, sorting, pagination, or detail-route controls were added; their data/action contracts or rules remain unresolved.
- **Identifier:** Read-only row keys use optional displayed status/company values plus the array position. This is rendering-only and not stable lead identity.
- **Files created:** `frontend/src/pages/LeadsPage.jsx`; `frontend/src/components/leads/LeadListComponents.jsx`; `frontend/src/components/leads/LeadStateView.jsx`; `frontend/src/components/leads/leadData.js`; `frontend/tests/leadData.test.js`.
- **Files modified:** `frontend/src/routes/routeConfig.jsx`; `description.md`; this task record.
- **Verification:** `node --test tests/leadData.test.js` passed (6/6). `npm.cmd run build` passed. The existing Vite server returned HTTP 200 for `/leads` and the Leads page/component modules. Browser rendering, interaction, responsive behavior, accessibility, and console output were not verified; HTTP smoke checks confirm SPA/module serving only.
- **Remaining decisions/limitations:** No lead data provider is connected, so the live route shows unavailable state. Search/filter proposals, stable lead and contact IDs, contact optionality, assignment rules, status transitions/conversion definition, notes/follow-up/Task semantics, lead source, estimated value, and role scope remain unresolved as listed above.
- **Git/deployment:** No commit, push, or deployment was performed. Task 09 remains NOT STARTED.
