# Task 09 — Buying Intent Scoring (Intent Intelligence)

## 1. Task objective

Prepare a frontend-only implementation specification for presenting company buying intent in the existing MarketPulse application. The owner-approved high-level scope is to display company-level buying intent scores, visualize the activities/signals contributing to intent, and provide a high-intent accounts view. This document does not authorize implementation; owner review is required first.

## 2. Background and purpose

The assessment describes activity-based company intent scoring and requires a score breakdown on company details, a score in the company listing, and sorting by score. It also requires a dashboard visualization of high-intent companies. Task 09's approved scope directs work toward explainable intent presentation using the established frontend, while the backend scoring engine and persistence remain outside this UI task.

The existing project has company listing and detail routes and a dashboard high-intent card. These are presentation surfaces with caller-supplied data; no connected data provider currently supplies production intent records. This task must continue the existing React application and not create fabricated scores or events.

## 3. Confirmed functional requirements

### Confirmed by the assessment

- Intent is company-level and is based on recorded activities.
- Initial activity weights are:

  | Activity | Points |
  |---|---:|
  | Homepage Visit | +5 |
  | Product Page Visit | +10 |
  | Pricing Page Visit | +20 |
  | Brochure Download | +15 |
  | Contact Form Submission | +30 |
  | Repeated Website Visits | +10 |

- The final intent score has a maximum of 100.
- Classification bands are Low Intent 0–39, Medium Intent 40–69, and High Intent 70–100.
- The assessment requires the score in the Companies listing, its breakdown in company details, and the ability to sort by score.
- The assessment dashboard scope includes high-intent companies.

### Approved for Task 09 by the project owner

- Display company-level buying intent scores.
- Visualize contributing buying signals and activities.
- Provide a high-intent accounts view.
- Keep this task frontend-only: no backend connection, API calls, database/schema changes, sample records, or new dependencies.

## 4. UI requirements

- Continue the current MarketPulse hybrid UI direction and shared application shell. Do not redesign the shell or unrelated pages.
- Use the existing Companies listing/detail and dashboard surfaces where appropriate. Do not add a route or decide a new placement without approval.
- Present the numeric score and classification with text as well as color. Do not imply a score is known when it is unavailable.
- Make the contributing activities legible as an explanation of supplied score data. Do not calculate or normalize a score in the browser.
- Reuse the existing dashboard `HighIntentCompaniesCard` where its supplied data and state contract fit. Do not show the same view twice without a confirmed need.
- Any list ordering must follow supplied data unless the existing approved contract explicitly says otherwise. Do not add filters, sorting controls, pagination, or actions as part of this task without approval.
- Responsive presentation must retain score, classification, and signal context at desktop, tablet, and mobile widths; meet existing keyboard and focus conventions.

## 5. Existing data contracts and status

These are current presentation contracts, not approved backend/API schemas:

- **Companies list/detail:** Task 06 currently accepts company `{ companyId, name, industry?, companySize?, location?, website?, description? }`. It does not include an intent score. The list currently has no intent score column or score sorting control. Adding optional score data requires a reviewed contract before implementation.
- **Company details:** `CompanyDetailsPage` accepts a company record plus separately supplied, company-scoped `activities`, `contacts`, and `leads`; related activity entries are presented as `{ id?, eventType, visitedPage, occurredAt }`. This contract does not currently carry awarded points, score contribution, or an explicit scoring association.
- **Dashboard high-intent view:** `HighIntentCompaniesCard` accepts `items` containing `{ companyId, name, intentScore }`, validates scores in the 70–100 band, and expects provider ordering. It supports loading, empty, error, and unavailable states. It is a UI prop contract, not an approved API response. The dashboard defaults to unavailable because no provider is connected.
- **Activity event names:** the existing company activity section recognizes Homepage Visit, Product Page Visit, Pricing Page Visit, Brochure Download, Contact Form Submission, and Repeated Visit. The assessment labels the last scoring input “Repeated Website Visits”; equivalence and event representation should be confirmed before connecting scoring details.

No current presentation contract establishes raw accumulated points, per-event score contribution, activity-to-company scoring provenance, score timestamp, or score calculation version.

## 6. Proposals (not requirements)

- **Proposal:** place the score and its activity breakdown on Company Details, and reuse the existing high-intent card on Dashboard. This aligns with the assessment's named surfaces, but the exact component layout and whether a separate accounts view is needed remain for owner review.
- **Proposal:** represent score and breakdown as optional caller-supplied props and preserve the existing view's state pattern. Exact property names, types, validation, and whether the final score/classification are both supplied must be approved before implementation.
- **Proposal:** allow the Companies list to display and sort by supplied final score, as the assessment requires, once a compatible data contract is approved. Task 06's existing company contract must not be silently changed.

## 7. Unresolved decisions and dependencies

The frontend must not resolve these business/data decisions by inference:

1. **Normalization:** raw activity points can exceed 100; the rule translating raw points into the final score is undefined. Capping at 100 is only a proposal. Do not compute a final score client-side.
2. **Score source:** whether the frontend receives a persisted final score/classification, computed values, or both is unresolved. Score and classification consistency ownership must be explicit.
3. **Repeated visits:** the definition of a qualifying repeat, time window, session/user scope, and distinction from request retries is unresolved.
4. **Activity association/history:** existing activity props are already company-scoped, but source rules for company identity, visitor-only activities, history completeness, ordering, corrections, and deletion are not approved for this UI contract.
5. **Breakdown semantics:** whether a breakdown shows weighted contributions, raw points, counts, or activity rows (especially after the score reaches 100) is unresolved.
6. **High-intent view:** threshold 70–100 follows the assessment classification and current card. The separate campaign audience example uses minimum score 60; it is a targeting criterion and must not be confused with High Intent classification. Placement, ordering, count limits, and whether any filtering is needed are unresolved.
7. **Task 06 integration:** score display and score sorting are assessment requirements but absent from the completed Task 06 contract. Approve the data contract and scope adjustment before modifying Companies UI.
8. **Dependencies:** this frontend-only task requires an owner-approved source/prop contract and actual supplied data to display populated states. No API or backend work is in scope.

## 8. Technical constraints

- Preserve React, JavaScript, Vite, Tailwind CSS, React Router, existing architecture, routes, and installed dependencies.
- Keep retrieval outside presentation components; do not connect to a backend or invent an API contract.
- Do not modify database/backend code, authentication/authorization, or unrelated modules.
- Do not fabricate company records, metrics, scores, activities, or outcomes.
- Distinguish a valid score of zero from missing/unavailable score data.
- Keep loading, empty, error, and unavailable states distinct. Empty means a source successfully returned no matching records; unavailable means no data source is connected. Malformed data should not be rendered as a valid score.
- Do not implement scoring formulas, weights beyond those explicitly confirmed, repeat detection, score updates, or business workflows in the frontend.
- Do not add dependencies without separate approval.

## 9. Expected files to create or modify (after approval)

Likely affected files, subject to repository reinspection before implementation:

- `frontend/src/pages/CompanyDetailsPage.jsx` and/or a reusable intent presentation component under `frontend/src/components/companies/` for score and signal breakdown.
- `frontend/src/pages/CompaniesPage.jsx` and its list components only if the owner confirms Task 06 integration and its score contract.
- `frontend/src/components/dashboard/PerformanceCharts.jsx` and/or `frontend/src/pages/DashboardPage.jsx` only if changes are needed to reuse/complete the existing high-intent view.
- Relevant component tests under `frontend/tests/` following existing `node:test` conventions.
- `description.md` and this specification's implementation record after the approved implementation and verification.

This was a likely-files guide during specification preparation. The implementation record below identifies the exact files changed after the owner-directed implementation request.

## 10. Acceptance criteria for a future implementation

- The company-level score and classification are displayed only when valid supplied data exists; zero is not treated as unavailable.
- The user can understand which supplied activities/signals contribute to the displayed score without the UI inventing point totals or a score formula.
- High-intent accounts use the confirmed High Intent band of 70–100 and the existing or owner-approved view contract.
- Companies list score display/sorting is implemented only under an approved extension to the Task 06 data contract; sorting uses supplied score data and no fabricated values.
- Loading, empty, error, unavailable, malformed-data, and zero-score states are represented accurately.
- Responsive and accessible presentation follows existing project conventions.
- Existing routes, shell, and unrelated pages remain intact; no backend, database, API, sample data, dependency, or authentication change is introduced.

## 11. Testing and verification requirements

For implementation after approval:

- Add/update focused tests for score validation, score band boundaries (0, 39, 40, 69, 70, 100), zero versus unavailable, malformed values, and distinct state rendering. Tests must not leak fixture records into production data.
- Run the frontend production build and relevant tests.
- Start the development server and inspect company list/detail and dashboard at desktop and mobile sizes; verify existing navigation and interactions.
- Check browser console output and horizontal overflow where browser tooling is available. If browser automation is unavailable, state that visual behavior was not browser-verified.
- Do not claim a test or interaction check that was not run.

The preparation turn did not run application checks. Implementation checks are recorded below.

## 12. Documentation updates

- During preparation, update only the Task 09 tracker entry and active-task text in `description.md`; preserve all prior task records and Task 08's owner-review-pending status.
- After future implementation, record exact changes, the approved data contract, state behavior, tests/build/visual verification, and unresolved items in this file and update the tracker truthfully.
- Do not edit the original assessment, database design, or UI/UX specification as part of this task.

## 13. Explicit out-of-scope items

- Backend scoring engine, activity tracking/ingestion, persistence, duplicate-event prevention, APIs, database/schema changes, or live data connection.
- Client-side score calculation, normalization, repeat detection, score decay, manual overrides, recalculation, or mutation workflows.
- Fake/sample production records or fabricated score breakdowns.
- Campaign targeting at the 60-point example threshold, campaign management, notifications, or lead-level intent scoring.
- New routes, unrelated page redesign, authentication/authorization, dependencies, commit, push, or deployment.

## 14. Preparation record

- **Task identity:** Task 09 — Buying Intent Scoring (Intent Intelligence), explicitly named by the project owner.
- **Scope status:** High-level frontend presentation scope explicitly approved; detailed data and presentation decisions above remain unresolved or proposed.
- **Task 08:** IMPLEMENTED — OWNER REVIEW PENDING; preserved without inferring owner approval.
- **Implementation status:** Superseded by the project owner's implementation request recorded on 2026-12-09; see the implementation record below.

## 15. Implementation record — 2026-12-09

- **Status:** IMPLEMENTED — OWNER REVIEW PENDING. Task 08 remains IMPLEMENTED — OWNER REVIEW PENDING.
- **Implemented:** Added a pure helper that classifies supplied final scores using the assessment bands (0–39 Low, 40–69 Medium, 70–100 High) and recognizes High scores. The existing dashboard high-intent card now uses that helper for validation and labels each supplied account “High intent”. Its existing `{ companyId, name, intentScore }` contract and loading/empty/error/unavailable states remain unchanged.
- **Existing presentation reused:** The Company Details activity timeline already presents the documented event names, page, and timestamp from its existing company-scoped activity prop. It was left unchanged; it does not state that those rows contributed points to the current score.
- **Company list/detail score blocker:** The current Task 06 company contract has no intent score or classification field. The Task 09 preparation specification explicitly identifies an optional score prop as a proposal requiring approval. No score field was added to the company record contract or list/detail routes. As a result, displaying all companies' scores/classifications in Companies and showing a selected company's score remains blocked pending owner approval of that contract.
- **Activity contribution blocker:** The activity contract has `eventType`, `visitedPage`, and `occurredAt`, but no accepted/contributing status or point contribution. The repeated-visit label also differs between the assessment and existing UI. No contribution values were reconstructed or shown; the existing activity timeline remains raw activity context only.
- **Normalization:** No formula, cap, repeated-visit semantics, or time window was added. The frontend only labels the already supplied final score and does not calculate it.
- **High-intent view:** Reused the existing dashboard card, validating entries against the exact 70–100 High band. No filters, sorting, pagination, or actions were added. The data provider still supplies ordering and list membership.
- **Files created:** `frontend/src/components/companies/intentScore.js`; `frontend/tests/intentScore.test.js`.
- **Files modified:** `frontend/src/components/dashboard/PerformanceCharts.jsx`; `description.md`; `tasks/task-09-buying-intent-scoring.md`.
- **Tests:** `node --test tests/*.test.js` from `frontend/` — 28 passed, 0 failed, including score boundaries, invalid/missing scores, and High band recognition.
- **Build:** `npm.cmd run build` from `frontend/` — passed with Vite 8.4.1.
- **Route check:** Starting another dev server was blocked because a Vite process already held the project lock on port 5173. The existing server returned HTTP 200 and `text/html` for `/`, `/companies`, and `/companies/demo`; this confirms SPA fallback responses only, not rendered component behavior.
- **Browser verification:** No browser automation tool was available. Responsive rendering, console output, and interactive behavior were not browser-verified.
- **Scope assurance:** No backend, API, database, sample data, dependency, route, or unrelated page changes. No commit, push, or deployment.
- **Owner review:** Required before Task 09 is marked COMPLETED or Task 10 begins.
- **Subsequent owner decision (2026-12-10):** Owner-Approved Decision 3 (see [`ARCHITECTURE.md`](../ARCHITECTURE.md) and [`task-11-backend-audit-and-approved-decisions.md`](task-11-backend-audit-and-approved-decisions.md)) confirmed the backend normalization formula `Math.min(rawPoints, 100)` using the six assessment weights while preserving raw activity contributions. Task 09 remains `IMPLEMENTED — OWNER REVIEW PENDING` for frontend review and Task 06 contract alignment; repeated-visit window semantics remain unresolved.
