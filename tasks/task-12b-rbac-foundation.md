# MarketPulse — Task 12B: Backend RBAC Foundation (Inspection & Implementation Plan)

## 1. Status, Objective, and Scope

**Status:** **INSPECTION COMPLETE — AWAITING PROJECT-OWNER APPROVAL.**
No backend or frontend application code was modified in this task.

### Objective
Inspect the existing backend authorization implementation across middleware, models, routes, controllers, services, validators, and tests, and produce a complete, conflict-free implementation plan for Role-Based Access Control (RBAC) aligned with the five Owner-Approved baseline decisions in [`ARCHITECTURE.md`](../ARCHITECTURE.md) and [`task-11-backend-audit-and-approved-decisions.md`](task-11-backend-audit-and-approved-decisions.md).

### Approved RBAC Baseline (Owner-Approved Decision 2)

| Role | Approved responsibility |
|---|---|
| `Admin` | Application-wide access |
| `Sales Manager` | Their team's records (`User.managerId === req.user._id`) and management responsibilities |
| `Sales Representative` | Records assigned to them |
| `Marketing Manager` | Campaign management responsibilities |

Frontend navigation visibility is presentation only and is never a security boundary.

---

## 2. Files Inspected and Current Implementation Findings

### Inspected files
- **Docs:** `AGENTS.md`, `ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `PROJECT_DOCUMENTATION.md`, `description.md`, `tasks/task-11-backend-audit-and-approved-decisions.md`, `tasks/task-12a-authentication-and-admin-bootstrap.md`
- **App & Middleware:** `backend/src/app.js`, `backend/src/middleware/auth.js`, `backend/src/middleware/csrf.js`, `backend/src/middleware/errorHandler.js`, `backend/src/validators/common.js`, `backend/src/constants/enums.js`
- **Models:** `backend/src/models/User.js`, `Company.js`, `Contact.js`, `Lead.js`, `Activity.js`, `Campaign.js`, `CampaignAccount.js`, `Task.js`, `Notification.js`
- **Routes:** `authRoutes.js`, `userRoutes.js`, `companyRoutes.js`, `contactRoutes.js`, `leadRoutes.js`, `activityRoutes.js`, `campaignRoutes.js`, `taskRoutes.js`, `notificationRoutes.js`, `analyticsRoutes.js`
- **Controllers & Services:** `authController.js`, `userController.js`, `companyController.js`, `contactController.js`, `leadController.js`, `activityController.js`, `campaignController.js`, `taskController.js`, `notificationController.js`, `analyticsController.js`, `analyticsService.js`, `intentService.js`, `campaignMetricsService.js`, `taskService.js`
- **Tests:** `backend/tests/auth.test.js`, `backend/tests/marketpulse.test.js`

### Summary of current authorization posture
1. **Authentication & route mounting (`app.js`, `auth.js`):** All business routers (`/api/users`, `/api/companies`, `/api/contacts`, `/api/leads`, `/api/campaigns`, `/api/tasks`, `/api/notifications`, `/api/analytics`) mount `authenticate` (401 on missing/invalid/revoked token), and `/api/activities` splits `POST /track` & `POST /` (`authenticateOrDemoKey`) from authenticated `GET /` & `POST /associate-visitor`.
2. **Coarse `authorize(...roles)` middleware exists (`backend/src/middleware/auth.js`),** returning `403` on role mismatch, but **team isolation (`managerId`), Marketing Manager boundaries, and several Sales Representative ownership checks are missing or inconsistent** inside controllers and `analyticsService.js`.
3. **Existing `marketpulse.test.js` assumes global Sales Manager access and Marketing Manager company access:** Current tests in `backend/tests/marketpulse.test.js` allow a `Sales Manager` to create/view companies and assign reps without `managerId` set, and allow `Marketing Manager` to rely on `matchCriteria: true` against global companies. Those assumptions conflict with strict Decision 2 baseline isolation and must be reconciled with owner approval.

---

## 3. Endpoint Permission Matrix

Legend: **Auth** = Authentication required (`JWT` via cookie or Bearer); **Compliant?** reflects strict compliance with Decision 2 baseline (`Sales Manager` scoped via `managerId`, `Sales Representative` scoped to assigned records, `Marketing Manager` restricted to campaign management).

### 3.1 Users (`/api/users`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/users` | Yes | `Admin`, `Sales Manager` | `Admin` (all); `Sales Manager` (team reps only) | `Admin`: all. `Sales Manager`: currently returns **all** `Sales Representative` users regardless of `managerId`. | **No** | Whether `Sales Manager` may view unassigned reps (`managerId: null`) to recruit/claim onto team. |
| `POST /api/users` | Yes | `Admin` | `Admin` only | Global | **Yes** | — |
| `PUT/PATCH /api/users/:id` | Yes | `Admin`, `Sales Manager` | `Admin` (all); `Sales Manager` (own team reps only) | `Sales Manager`: currently can edit **any** Sales Rep and reassign `managerId` to another manager. | **No** | Whether `Sales Manager` can edit rep `isActive` or only team assignment, and whether `managerId` changes require `Admin`. |
| `DELETE /api/users/:id` | Yes | `Admin` | `Admin` only | Self-deactivation blocked; global otherwise | **Yes** | — |

### 3.2 Companies (`/api/companies`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/companies` | Yes | All 4 roles | `Admin` (all); `Sales Manager` (team); `Sales Representative` (assigned); `Marketing Manager` (**restricted**) | `Sales Representative` scoped to `assignedSalesRepId: req.user._id`. `Sales Manager` and `Marketing Manager` currently get **global** access. | **No** | `Sales Manager` visibility of unassigned companies; exact `Marketing Manager` company read scope for campaign targeting. |
| `POST /api/companies` | Yes | `Admin`, `Sales Manager` | `Admin`, `Sales Manager` (if permitted for team) | `Sales Manager` can currently assign `assignedSalesRepId` to **any** rep outside their team (or leave unassigned). | **No** | Whether `Sales Manager` may create companies and whether `assignedSalesRepId` must belong to their team (`managerId === req.user._id`). |
| `GET /api/companies/:id` | Yes | All 4 roles | `Admin` (all); `Sales Manager` (team); `Sales Representative` (assigned); `Marketing Manager` (**restricted**) | `Sales Representative` blocked if not `assignedSalesRepId`, **but** returned `leads`/`tasks` on assigned company are not rep-filtered. `Sales Manager` & `Marketing Manager` get **global** access including contacts, leads, activities, and tasks! | **No** | Whether `Sales Rep` on an assigned company sees all company leads/tasks or only their own; `Marketing Manager` access to company details. |
| `PUT/PATCH /api/companies/:id` | Yes | `Admin`, `Sales Manager` | `Admin`; `Sales Manager` (team companies only) | `Sales Manager` currently updates **any** company globally and can assign to non-team reps. | **No** | `Sales Manager` permission to edit/reassign unassigned companies or companies assigned to other teams. |
| `DELETE /api/companies/:id` | Yes | `Admin` | `Admin` only | Global (blocks if linked contacts/leads/campaign accounts) | **Yes** | Archival (`archivedAt`) vs hard delete of `Activity`/`Task` records (`deleteCompany` deletes Activities/Tasks). |

### 3.3 Contacts (`/api/contacts`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/contacts` | Yes | All 4 roles | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned companies); `Marketing Manager` (**restricted**) | `Sales Rep` scoped to assigned companies. `Sales Manager` and `Marketing Manager` currently get **global** read access. | **No** | Role-to-contact matrix (`UI_UX_SPECIFICATION.md` §3 marks Contacts access for Manager/Rep/Marketing unresolved). |
| `POST /api/contacts` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team companies); `Sales Representative` (assigned companies) | `Sales Rep` checked against `company.assignedSalesRepId`. `Sales Manager` has **no** team check on `companyId`. | **No** | Whether `Sales Rep` may create contacts or only Managers/Admins. |
| `GET /api/contacts/:id` | Yes | All 4 roles | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned company); `Marketing Manager` (**restricted**) | `Sales Manager` & `Marketing Manager` have **global** access. | **No** | Same Contacts role matrix as above. |
| `PUT/PATCH /api/contacts/:id` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned company) | `Sales Manager` has **no** team check; `Sales Rep` can move contact between two assigned companies. | **No** | Contact company-reassignment permission. |
| `DELETE /api/contacts/:id` | Yes | `Admin`, `Sales Manager` | `Admin` (and `Sales Manager` for team only if approved) | `Sales Manager` currently deletes contacts across **all** companies globally. | **No** | Whether `Sales Manager` may delete contacts or `Admin` only. |

### 3.4 Leads (`/api/leads`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/leads` | Yes | `Admin`, `Sales Manager`, `Sales Representative` (`Marketing Manager` 403) | `Admin` (all); `Sales Manager` (team); `Sales Representative` (assigned) | `Sales Rep` scoped to `assignedToUserId: req.user._id`. `Sales Manager` currently gets **global** access. | **No** | `Sales Manager` visibility of unassigned leads (`assignedToUserId: null`) or leads on team companies assigned to another rep. |
| `POST /api/leads` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned company & self) | `Sales Rep` checked on `company.assignedSalesRepId` and forced `assignedToUserId = req.user._id`. `Sales Manager` has **no** team restriction on `companyId` or `assignedToUserId`. | **No** | Whether `Sales Rep` may create leads on assigned companies; `Sales Manager` assignment to unassigned vs team companies. |
| `GET /api/leads/:id` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team); `Sales Representative` (`assignedToUserId`) | `Sales Manager` currently gets **global** access by ID. | **No** | Team scope boundary (by `assignedToUserId` in team reps vs `company.assignedSalesRepId` in team reps). |
| `PUT/PATCH /api/leads/:id` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned lead; cannot reassign) | `Sales Manager` has **no** team check on target lead or new `assignedToUserId`; `Sales Rep` can modify `campaignId` attribution. | **No** | Whether `Sales Rep` may set/change `campaignId` or `estimatedValue`; lead status transition/reopen rules. |
| `POST /api/leads/:id/notes` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned lead) | `Sales Manager` has **no** team check on target lead. | **No** | — |

### 3.5 Activities (`/api/activities`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `POST /api/activities/track` & `POST /api/activities` | Demo Key or Auth | Public with `X-Demo-Tracking-Key` OR any authenticated user | Demo tracking site (key) or authorized user | Validates `companyId` / `campaignId` existence; creates `Lead` if `createLead: true` | **Partial** | Whether authenticated `Marketing Manager` / `Sales Rep` may post arbitrary `createLead: true` or events for unassigned companies. |
| `GET /api/activities` | Yes | All 4 roles | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned companies); `Marketing Manager` (**restricted**) | `Sales Rep` scoped to assigned companies (when `companyId` omitted, `filter.companyId = { $in: assigned }` excludes visitor-only events; if `visitorId` queried, still safe because `companyId` `$in` is retained). `Sales Manager` & `Marketing Manager` get **global** access (including visitor-only events). | **No** | Who may browse unassociated `visitorId` activities (`companyId: null`); `Marketing Manager` access to activity feeds. |
| `POST /api/activities/associate-visitor` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team companies); `Sales Representative` (assigned company) | `Sales Manager` currently can associate visitors with **any** company globally. | **No** | Whether `Sales Representative` may perform visitor-to-company association. |

### 3.6 Campaigns (`/api/campaigns`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/campaigns` | Yes | `Admin`, `Marketing Manager`, `Sales Manager` | `Admin`, `Marketing Manager` | Global campaigns (Wait: `Sales Manager` currently granted read access; `Marketing Manager` reads all campaigns) | **Partial** | Whether `Sales Manager` should have read access to campaigns (`UI_UX_SPECIFICATION.md` §3 does not assign Campaigns to Sales Manager) and whether `Marketing Manager` owns only their campaigns or all campaigns. |
| `GET /api/campaigns/:id` | Yes | `Admin`, `Marketing Manager`, `Sales Manager` | `Admin`, `Marketing Manager` | Returns `matchingCompanies` from **all** companies globally | **No** | Whether `Sales Manager` should access campaign details; whether `matchingCompanies` leaks unrestricted company data to `Marketing Manager`. |
| `POST /api/campaigns`, `PUT/PATCH /:id`, `DELETE /:id`, `POST /:id/accounts`, `DELETE /:id/accounts/:companyId` | Yes | `Admin`, `Marketing Manager` | `Admin`, `Marketing Manager` | Campaign-level (note: `addCampaignAccounts` with `matchCriteria: true` reads all `Company` records) | **Partial** | Whether `Admin` should manage campaigns or `Marketing Manager` only (`DATABASE_DESIGN.md` §3.6); whether `Marketing Manager` may edit/delete campaigns created by another Marketing Manager. |

### 3.7 Tasks (`/api/tasks`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/tasks` | Yes | `Admin`, `Sales Manager`, `Sales Representative` (`Marketing Manager` 403) | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned to self) | `Sales Rep` scoped to `assignedToUserId: req.user._id`. `Sales Manager` currently gets **global** access across all users/teams. | **No** | Whether `Sales Manager` sees tasks created by them for others or strictly tasks where `assignedToUserId` is in their team (or self). |
| `POST /api/tasks` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team assignees & team companies/leads); `Sales Representative` (self & assigned company/lead only) | `Sales Manager` can assign tasks to **any** active user (even Admins/Marketing/other teams) and link any company/lead. `Sales Rep` can attach a task to **any** `companyId` or `leadId` without ownership check! | **No** | Allowed task assignee roles (e.g., Sales Reps only vs Managers); whether `Sales Rep` may assign tasks to teammates. |
| `PUT/PATCH /api/tasks/:id` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team); `Sales Representative` (assigned task) | `Sales Manager` can update **any** task globally and reassign to non-team users. | **No** | Same assignee/team scope as `POST`. |
| `DELETE /api/tasks/:id` | Yes | `Admin`, `Sales Manager`, `Sales Representative` | `Admin`; `Sales Manager` (team); `Sales Representative` (creator check) | `Sales Manager` deletes **any** task globally; `Sales Rep` can delete a manager-created task merely because it is assigned to them (`createdByUserId !== user && assignedToUserId !== user`). | **No** | Whether `Sales Rep` may delete tasks assigned by a Manager or only tasks they created. |

### 3.8 Notifications (`/api/notifications`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/notifications` | Yes | Any authenticated user | Authenticated user (`userId: req.user._id`) | Strictly `userId: req.user._id` | **Yes** | Recipient rules for trigger events (e.g. `HighIntentCompany` currently notifies all Admins & all Sales Managers globally in `notificationService.js`). |
| `PATCH /api/notifications/read-all` | Yes | Any authenticated user | Authenticated user (`userId: req.user._id`) | Strictly `userId: req.user._id` | **Yes** | — |
| `PATCH /api/notifications/:id/read` | Yes | Any authenticated user | Notification owner (`notification.userId === req.user._id`) | Rejects other users with `403` | **Yes** | — |

### 3.9 Analytics (`/api/analytics`)

| Method & Route | Auth | Currently Allowed | Required Role Permissions | Record / Team Scope | Compliant? | Unresolved Rule |
|---|---|---|---|---|---|---|
| `GET /api/analytics/dashboard` | Yes | All 4 roles | `Admin` (global); `Sales Manager` (team sales analytics); `Sales Representative` (assigned scope); `Marketing Manager` (marketing/campaign analytics only) | `Sales Manager` currently falls through to **global `{}`** filters (sees all companies, leads, contacts, activities, campaigns). `Marketing Manager` currently receives **global** sales leads, revenue pipeline, contacts, and companies! | **No** | Exact dashboard metrics/charts visible to `Sales Representative` and `Marketing Manager` (`UI_UX_SPECIFICATION.md` §3 & §11). |

---

## 4. Exact Authorization Gaps (Consolidated)

1. **No `Sales Manager` team scoping (`managerId`):** Across `userController`, `companyController`, `contactController`, `leadController`, `activityController`, `taskController`, `analyticsService`, and `notificationService`, `Sales Manager` has unrestricted global access rather than being scoped to representatives where `User.managerId === req.user._id` and records assigned to those representatives.
2. **Unrestricted `Marketing Manager` access to sales/CRM modules:** `Marketing Manager` can read all companies (plus linked contacts, leads, activities, and tasks via `GET /api/companies/:id`), all contacts (`GET /api/contacts`), all activities (`GET /api/activities`), and global sales pipeline analytics (`GET /api/analytics/dashboard`).
3. **Unrestricted `Sales Manager` campaign access:** `campaignRoutes.js` permits `Sales Manager` on `GET /api/campaigns` and `GET /api/campaigns/:id`, which falls outside the approved Sales Manager baseline unless explicitly approved.
4. **Missing `Sales Representative` association guards on writes & company details:**
   - `taskController.createTask` does not check that `companyId` or `leadId` belongs to the `Sales Representative`.
   - `taskController.deleteTask` allows a `Sales Representative` to delete manager-created tasks assigned to them.
   - `companyController.getCompanyDetails` returns all `leads` and `tasks` on an assigned company without filtering to the rep's assigned leads/tasks.
   - `leadController.updateLead` lets a `Sales Representative` modify `campaignId`.
   - `activityController.recordActivityHandler` lets any caller with `createLead: true` create a lead on any `companyId` without rep ownership verification when authenticated as a rep.
5. **No shared RBAC / scoping layer:** Authorization checks are duplicated ad-hoc across controllers and `analyticsService.js`, increasing drift risk.

---

## 5. Proposed Reusable Middleware and Helpers

Create a centralized, unit-testable authorization layer without altering `authenticate` or `authorize` semantics:

1. **`backend/src/services/scopeService.js` (Reusable team & ownership resolvers):**
   - `getTeamRepIds(managerId)` — returns active/all `User._id` values where `{ role: ROLES.SALES_REPRESENTATIVE, managerId }`.
   - `getCompanyScopeFilter(user, { allowMarketingAudience = false } = {})` — returns MongoDB query filter (`{}` for `Admin`, `{ assignedSalesRepId: { $in: teamRepIds } }` for `Sales Manager`, `{ assignedSalesRepId: user._id }` for `Sales Representative`, or throws `403` / returns restricted projection for `Marketing Manager` per owner decision).
   - `getLeadScopeFilter(user)` — `{}` for `Admin`, `{ assignedToUserId: { $in: teamRepIds } }` for `Sales Manager`, `{ assignedToUserId: user._id }` for `Sales Representative`, `403` for `Marketing Manager`.
   - `getTaskScopeFilter(user)` — `{}` for `Admin`, `{ assignedToUserId: { $in: [...teamRepIds, user._id] } }` for `Sales Manager`, `{ assignedToUserId: user._id }` for `Sales Representative`, `403` for `Marketing Manager`.
   - `assertUserInManagerTeam(targetUserId, managerUser)` — verifies `target.role === SALES_REPRESENTATIVE` and `String(target.managerId) === String(managerUser._id)` (throws `403` on ID tampering).
   - `assertCompanyAccess(company, user)` / `assertLeadAccess(lead, user)` / `assertTaskAccess(task, user)` — uniform `403` enforcement for single-record reads, updates, deletes, and cross-reference checks (`companyId` on Contact/Lead/Task/Activity creation).
2. **`backend/src/middleware/rbac.js` (Reusable route guards):**
   - Re-export `authorize(...roles)` from `auth.js` (preserving `401` when `!req.user` and `403` when role not permitted).
   - Optional `requireSelfOrRoles(paramKey, ...roles)` helper if needed for user-scoped endpoints.

---

## 6. Exact Files Expected to Change During Implementation (Future Task 12B Implementation)

- **New:**
  - `backend/src/services/scopeService.js`
  - `backend/tests/rbac.test.js`
- **Modified (after owner approval of unresolved decisions below):**
  - `backend/src/routes/campaignRoutes.js` (restrict `GET /` and `GET /:id` if Sales Manager campaign access is not approved)
  - `backend/src/routes/companyRoutes.js`, `contactRoutes.js`, `activityRoutes.js` (tighten `Marketing Manager` route permissions per owner decision)
  - `backend/src/controllers/userController.js`
  - `backend/src/controllers/companyController.js`
  - `backend/src/controllers/contactController.js`
  - `backend/src/controllers/leadController.js`
  - `backend/src/controllers/activityController.js`
  - `backend/src/controllers/campaignController.js`
  - `backend/src/controllers/taskController.js`
  - `backend/src/services/analyticsService.js`
  - `backend/src/services/notificationService.js` (team-scoped `HighIntentCompany` recipients instead of notifying all managers globally)
  - `backend/tests/marketpulse.test.js` (update fixtures so Manager/Rep relationships explicitly set `managerId` and reflect approved RBAC)

---

## 7. Integration Test Plan and Acceptance Criteria

Add `backend/tests/rbac.test.js` using `node:test`, `supertest`, and `mongodb-memory-server` (isolated in-memory DB):

1. **Unauthenticated (`401`):** Every protected endpoint across all 9 modules returns `401` without cookie/Bearer auth.
2. **Forbidden Role (`403`):**
   - `Sales Representative` blocked from `/api/users`, `POST/PUT/DELETE /api/companies`, `DELETE /api/contacts/:id`, `POST/PUT/DELETE /api/campaigns`, and reassigning leads/tasks.
   - `Marketing Manager` blocked from `/api/leads`, `/api/tasks`, `/api/users`, company/contact mutations, and non-campaign sales data.
   - `Sales Manager` blocked from `POST/DELETE /api/users` (`Admin`-only) and `DELETE /api/companies/:id` (`Admin`-only), plus campaign mutations.
3. **Admin Access (`200`/`201`):** Full visibility and management across all teams, unassigned records, campaigns, users, and global analytics.
4. **Sales Manager Team Isolation (`managerId`):**
   - Manager A with Rep A1 (`managerId = Manager A`) and Manager B with Rep B1 (`managerId = Manager B`):
   - Manager A `GET /api/users`, `/companies`, `/contacts`, `/leads`, `/tasks`, `/activities`, `/analytics/dashboard` returns **only** Rep A1's team records (never Rep B1's).
   - Manager A attempting `GET/PUT/PATCH/DELETE` by Rep B1's user/company/contact/lead/task ID returns `403`.
   - Manager A attempting to assign a company, lead, or task to Rep B1 returns `403`.
5. **Sales Representative Assigned Isolation:**
   - Rep A1 cannot read/update/delete Rep A2's companies, contacts, leads, tasks, or activities by guessing their MongoDB `_id` (`403`).
   - Rep A1 cannot create a task or contact attached to an unassigned or Rep A2 company/lead (`403`).
   - Rep A1 cannot delete a task created by Manager A (if owner confirms creator-only delete).
6. **Marketing Manager Isolation:**
   - Can create/list/view/update/delete campaigns and manage `CampaignAccounts`, while blocked (`403`) from sales leads, tasks, users, and unauthorized CRM records.

### Acceptance criteria
- Zero cross-team data leakage for `Sales Manager` or cross-rep leakage for `Sales Representative`.
- Zero `401`/`403` regressions on Task 12A (`auth.test.js` remains passing).
- All `backend/tests/*.test.js` and `frontend` build/tests pass after implementation.

---

## 8. Unresolved Owner Decisions Required Before Task 12B Implementation

Please confirm these 6 policy decisions before RBAC implementation begins:

1. **Sales Manager & Unassigned Records:** May a `Sales Manager` view, create, or assign **unassigned** companies (`assignedSalesRepId: null`) and **unassigned** leads (`assignedToUserId: null`), or only records already assigned to reps with `managerId === req.user._id`? *(Note: if `Sales Manager` cannot view/create unassigned records, only `Admin` can assign initial ownership to a team.)*
2. **Marketing Manager Company/Dashboard Read Scope:** To select target companies for campaigns (`CampaignAccounts`) and view marketing analytics, should `Marketing Manager` have read-only access to basic company account attributes (`companyName`, `industry`, `location`, `companySize`, `intentScore`, `intentClassification`) via campaign criteria matching only, or full `GET /api/companies` (excluding `leads`/`tasks`/`contacts`)? And on `GET /api/analytics/dashboard`, should `Marketing Manager` receive campaign metrics + industry/high-intent counts only (omitting `totalLeads`, `revenuePipeline`, `leadsByStatus`, `salesRepresentativePerformance`)?
3. **Sales Manager Campaign Visibility:** Should `Sales Manager` have read-only access to `GET /api/campaigns` and `GET /api/campaigns/:id`, or be blocked (`403`)?
4. **Sales Representative Company Details & Task Deletion:**
   - On `GET /api/companies/:id` for an assigned company, should the Sales Rep see only leads/tasks assigned to them, or all leads/tasks under that company?
   - On `DELETE /api/tasks/:id`, may a Sales Rep delete only tasks they created (`createdByUserId === req.user._id`), or also tasks assigned to them by a Manager?
5. **Contact Deletion & Sales Rep Contact Creation:** Who may `DELETE /api/contacts/:id` (`Admin` only vs `Admin` + team `Sales Manager`)? May a `Sales Representative` create/edit contacts on assigned companies?
6. **Visitor-Only (`companyId: null`) Activities:** Which roles (`Admin` only vs `Admin` + `Sales Manager`) may view unassociated `visitorId` activities and link them via `POST /api/activities/associate-visitor`?

---

## 9. Recommended Implementation Order (Post-Approval)

1. Confirm the 6 unresolved owner decisions above and update `ARCHITECTURE.md` / `task-12b-rbac-foundation.md`.
2. Implement `backend/src/services/scopeService.js` with reusable team/ownership query builders and ID-level assertion helpers.
3. Update `userController.js`, `companyController.js`, `contactController.js`, `leadController.js`, `taskController.js`, `activityController.js`, and `campaignController.js` + route guards (`campaignRoutes.js`, `companyRoutes.js`, `contactRoutes.js`, `activityRoutes.js`).
4. Update `analyticsService.js` and `notificationService.js` so dashboard metrics and high-intent alerts honor exact team/role scope.
5. Add `backend/tests/rbac.test.js` and align `backend/tests/marketpulse.test.js` team fixtures; run the full backend and frontend test suites.

---

## 10. Owner-Approved RBAC Decisions (2026-12-10)

The project owner approved all six RBAC decisions (**OWNER APPROVED**):

1. **Sales Manager (OWNER APPROVED):** Access only records belonging to their team (`User.managerId === req.user._id`). Unassigned companies (`assignedSalesRepId: null`) and unassigned leads (`assignedToUserId: null`) are `Admin`-only.
2. **Marketing Manager (OWNER APPROVED):** Only minimum company metadata needed for campaign audience selection (`CampaignAccounts`). No unrestricted CRM, contact, lead, task, or sales-data access.
3. **Sales Manager campaigns (OWNER APPROVED):** Campaign endpoints must return `403` for `Sales Manager`.
4. **Sales Representative (OWNER APPROVED):** Company details must expose only their assigned leads and tasks. Task deletion must be limited to tasks they created (`createdByUserId === req.user._id`) and are authorized to access.
5. **Contacts (OWNER APPROVED):** Sales Representatives can create and edit contacts belonging to their assigned companies. Contact deletion is `Admin`-only.
6. **Visitor-only activities (OWNER APPROVED):** Only `Admin` can view and associate activities that are not linked to a company (`companyId: null`).

---

## 11. Task 12B.1 — Authorization Foundation Implementation Record (2026-12-10)

- **Status:** **IMPLEMENTED — OWNER REVIEW PENDING.**
- **Scope:** Created the reusable role-authorization middleware and record-scope service with isolated tests, without altering existing controllers, routes, authentication, frontend code, or schemas.

### Files Created and Modified
- **Created:**
  - `backend/src/middleware/authorizeRoles.js` — Reusable role authorization middleware (`authorizeRoles`).
  - `backend/src/services/scopeService.js` — Reusable database query scope builders and single-record ID-level access assertion helpers.
  - `backend/tests/authorizationFoundation.test.js` — Isolated unit & `mongodb-memory-server` tests for `authorizeRoles` and `scopeService`.
- **Modified:**
  - `tasks/task-12b-rbac-foundation.md` — Recorded the 6 owner-approved decisions and Task 12B.1 implementation details while preserving Sections 1–9 inspection history.
  - `description.md` — Updated Task 12B status and Active Task to Task 12B.1 (`IMPLEMENTED — OWNER REVIEW PENDING`).

### Middleware and Scope Helper Behavior
- **`authorizeRoles(...roles)` (`backend/src/middleware/authorizeRoles.js`):**
  - Accepts variadic roles or an array of roles; throws at startup if empty or if any role is not in `ROLE_VALUES`.
  - Returns `401` (`AppError('Authentication required.', 401)`) when `req.user` is missing.
  - Returns `403` (`AppError('You do not have permission to perform this action.', 403)`) when `req.user.role` is missing, unknown, or outside the explicit allowed list (never implicitly grants `Admin` unless `ROLES.ADMIN` is listed, and ignores `req.body.role` / `req.query.role`).
- **`scopeService` (`backend/src/services/scopeService.js`):**
  - `DENY_ALL_FILTER = { _id: { $in: [] } }` ensures missing/invalid user contexts or zero-rep managers never fall back to `{}`.
  - `getSalesManagerTeamRepIds(managerUser)` queries `{ role: ROLES.SALES_REPRESENTATIVE, managerId: managerUser._id }`.
  - `getUserScopeFilter(user)` returns `{}` (`Admin`), `{ role: 'Sales Representative', managerId: user._id }` (`Sales Manager`), or `DENY_ALL_FILTER`.
  - `getCompanyScopeFilter(user)`, `getLeadScopeFilter(user)`, `getTaskScopeFilter(user)`, and `getActivityScopeFilter(user)` enforce role/team/assignment filters directly at the MongoDB query level (`assignedSalesRepId`, `assignedToUserId`, and `companyId`) while excluding unassigned companies/leads for `Sales Manager` and excluding `companyId: null` visitor-only activities for all non-`Admin` roles.
  - `assertManagedRepresentative`, `assertCompanyAccess`, `assertLeadAccess`, and `assertTaskAccess(..., { requireCreatorForRepDelete })` distinguish `400` (invalid ObjectId), `404` (missing record), and `403` (unauthorized/unassigned/cross-team record or rep task delete without creator ownership).

### Verification Results (Task 12B.1)
- `cd backend; node --check src/middleware/authorizeRoles.js; node --check src/services/scopeService.js` — passed (`exit 0`).
- `cd backend; node --test tests/authorizationFoundation.test.js` — **7 passed, 0 failed**.
- `cd backend; npm test` — **34 passed, 0 failed** (`auth.test.js` 22/22, `authorizationFoundation.test.js` 7/7, `marketpulse.test.js` 5/5).
- `cd frontend; npm test` — **28 passed, 0 failed**.
- `cd frontend; npm run build` — **Passed** (`162 modules transformed`, built in `714ms`).
- `git diff --check` — passed (`exit 0`).

### Remaining Limitations and Next Task
- Existing business controllers and routes have not yet been wired to `authorizeRoles` and `scopeService` (intentionally deferred per Task 12B.1 boundaries).
- **Next planned stage:** **Task 12B.2 — User, Company and Contact Authorization** (applying `authorizeRoles` and `scopeService` across `userController`, `companyController`, `contactController`, and their routes, plus updating/adding integration tests).

---

## 12. Task 12B — Centralized RBAC & Record-Level Authorization Implementation Record (2026-12-10)

- **Status:** **IMPLEMENTED — OWNER REVIEW PENDING.**
- **Objective:** Enforce centralized role permissions and record-level access across all backend modules (Users, Companies, Contacts, Leads, Activities, Campaigns, Tasks, Notifications, and Dashboard Analytics) in alignment with Owner-Approved Decision 2 and the six Owner-Approved RBAC decisions in Section 10.

### Files Created and Modified
- **Created:**
  - `backend/src/services/authorizationService.js` — Centralized `PERMISSIONS`, `ROLE_PERMISSIONS`, `hasPermission`, `assertPermission`, `requirePermission`, team/rep context resolvers (`getSalesManagerTeamContext`, `getSalesRepCompanyContext`), and record-level access assertions (`assertCompanyAccess`, `assertLeadAccess`, `assertTaskAccess`, `assertNotificationOwner`).
  - `backend/tests/rbac.test.js` — 9 integration test cases covering unauthenticated (`401`) denial, Admin/Sales Manager/Sales Rep/Marketing Manager permissions, multi-manager team isolation (`managerId`), unassigned record exclusion, mass-assignment protection, cross-company contact transfer prevention, task creator deletion restriction, campaign denial for Sales Manager/Rep, visitor-only activity Admin isolation, notification owner isolation, and scoped analytics.
- **Modified:**
  - **Routes:** `backend/src/routes/userRoutes.js`, `companyRoutes.js`, `contactRoutes.js`, `leadRoutes.js`, `activityRoutes.js`, `campaignRoutes.js`, `taskRoutes.js`, `analyticsRoutes.js` — Wired centralized `requirePermission(PERMISSIONS.*)` middleware (denying `Marketing Manager` on `/api/companies/:id`, `/api/contacts`, `/api/leads`, `/api/activities`, `/api/tasks`, `/api/users`; denying `Sales Manager` on `/api/campaigns`, `DELETE /api/companies/:id`, `DELETE /api/contacts/:id`, `POST /api/activities/associate-visitor`, `POST/DELETE /api/users`).
  - **Controllers:** `backend/src/controllers/userController.js`, `companyController.js`, `contactController.js`, `leadController.js`, `activityController.js`, `campaignController.js`, `taskController.js`, `notificationController.js`, `analyticsController.js` — Enforced controller-level `assertPermission`, `Sales Manager` team scoping (`managerId === req.user._id`), `Sales Representative` assigned-record scoping (including assigned-only leads/tasks on `GET /api/companies/:id` and creator-only task deletion), minimal `Marketing Manager` company metadata projection on `GET /api/companies`, assignment/ownership checks on create/update, and mass-assignment/privilege-escalation protection.
  - **Services:** `backend/src/services/analyticsService.js` (team-scoped `Sales Manager`, assigned `Sales Representative`, campaign-only `Marketing Manager` with `revenuePipeline: 0` and `contactFilter: { _id: null }`), `backend/src/services/notificationService.js` (scoped `HighIntentCompany` notifications to `Admin`, assigned rep, and that rep's `Sales Manager` only).
  - **Tests:** `backend/tests/marketpulse.test.js` — Added `managerId` support in `createSeededUser` and linked seeded reps to their `Sales Manager` in two tests to match strict team isolation.
  - **Docs:** `tasks/task-12b-rbac-foundation.md`, `description.md`.

### Verification Results (Task 12B)
- `cd backend; npm test` — **43 passed, 0 failed** (`auth.test.js` 22/22, `authorizationFoundation.test.js` 7/7, `marketpulse.test.js` 5/5, `rbac.test.js` 9/9).
- `node --check` across all `backend/src/**/*.js` files — **all passed**.

### Remaining Limitations and Open Decisions
- **Unassigned company/lead workflow:** Because `Sales Manager` is strictly restricted to `User.managerId === req.user._id` teams per Section 10, `Admin` must assign `managerId` on representatives and initial `assignedSalesRepId` / `assignedToUserId` on unassigned companies/leads.
- **Unresolved pre-existing non-RBAC items:** Campaign attribution rules (Owner-Approved Decision 4, `campaignMetricsService.js` and `campaignId` references on `Activity`/`Lead`), the 24-hour repeated-visit suppression window in `activityService.js`, and company hard-deletion of `Activity`/`Task` records in `companyController.deleteCompany` remain unchanged and require separate owner review/tasking.
- **Authorization helper consolidation:** `scopeService.js` and `authorizeRoles.js` from Task 12B.1 remain intact and tested alongside `authorizationService.js`; consolidating or keeping both can be decided during review.

---

## 13. Task 12B.2 — User, Company and Contact Authorization Implementation Record (2026-12-10)

- **Status:** **IMPLEMENTED — OWNER REVIEW PENDING.**
- **Scope:** Migrated User, Company, and Contact routes and controllers away from the conflicting `authorizationService.js` draft onto the Task 12B.1 authorization foundation (`authorizeRoles.js` and `scopeService.js`), enforced Marketing Manager's strict audience-only field allowlist on `GET /api/companies` and `403` on `GET /api/companies/:id`, enforced team/ownership isolation and mass-assignment guards, and added dedicated 7-persona RBAC integration tests.

### Files Created and Modified
- **Created:**
  - `backend/tests/userCompanyContactRbac.test.js` — Focused 7-persona integration tests (`Admin`, `Sales Manager A`, `Sales Manager B`, `Rep A` & `Rep B` under Manager A, `Rep C` under Manager B, `Marketing Manager`) with assigned and unassigned companies covering Users, Companies, Contacts, and `scopeService` contact helpers.
- **Modified:**
  - `backend/src/services/scopeService.js` — Added `getContactScopeFilter(user)` and `assertContactAccess(contactOrId, actorUser)` reusing `getCompanyScopeFilter` and `assertCompanyAccess` (plus shared internal `getScopedCompanyIds` helper).
  - `backend/src/routes/userRoutes.js`, `backend/src/controllers/userController.js` — Replaced `authorizationService` with `authorizeRoles`, `getUserScopeFilter`, and `assertManagedRepresentative`; prevented `req.query.role` from bypassing manager scope; enforced `403` defense-in-depth and mass-assignment rejection for `role`, `managerId`, `email`, `password`, `passwordHash`, `tokenVersion`, `authProvider`, and `googleSub` on Sales Manager updates.
  - `backend/src/routes/companyRoutes.js`, `backend/src/controllers/companyController.js` — Replaced `authorizationService` with `authorizeRoles`, `getCompanyScopeFilter`, `getLeadScopeFilter`, `getTaskScopeFilter`, `assertCompanyAccess`, and `assertManagedRepresentative`; blocked `Marketing Manager` with `403` on `GET /api/companies/:id` and restricted `GET /api/companies` for `Marketing Manager` to explicit projection allowlist `_id companyName industry location companySize intentScore intentClassification` (disallowing `status` filtering and `annualRevenue` sorting); scoped nested `leads` and `tasks` on `GET /api/companies/:id` via `getLeadScopeFilter` and `getTaskScopeFilter`.
  - `backend/src/routes/contactRoutes.js`, `backend/src/controllers/contactController.js` — Replaced `authorizationService` with `authorizeRoles`, `getContactScopeFilter`, `assertContactAccess`, and `assertCompanyAccess`; restricted `DELETE /api/contacts/:id` to `Admin` only and blocked `Marketing Manager` (`403`) on all contact endpoints.
  - `tasks/task-12b-rbac-foundation.md`, `description.md` — Recorded Task 12B.2 implementation, endpoint changes, and verification results while preserving prior inspection and task records.

### Endpoint Authorization Summary (Task 12B.2)
- **`/api/users`:**
  - `GET /api/users`: `Admin` (all users, optional filters), `Sales Manager` (strictly `role: Sales Representative` & `managerId: req.user._id`; ignores `req.query.role`), `Sales Rep` / `Marketing Manager` (`403`).
  - `POST /api/users`, `DELETE /api/users/:id`: `Admin` only (`403` for all others).
  - `PUT / PATCH /api/users/:id`: `Admin` (allowed fields `name`, `role`, `isActive`, `managerId`; cannot demote/deactivate self; system credential fields rejected `400`); `Sales Manager` (only team reps via `assertManagedRepresentative`, only `name` and `isActive`; sending `role`, `managerId`, `email`, `password`, `passwordHash`, `tokenVersion`, `authProvider`, `googleSub` returns `403`, and self/other-team targets return `403`).
- **`/api/companies`:**
  - `GET /api/companies`: `Admin` (all), `Sales Manager` (team-assigned reps only via `getCompanyScopeFilter`; unassigned excluded), `Sales Representative` (own assigned companies only), `Marketing Manager` (allowlisted audience projection `_id companyName industry location companySize intentScore intentClassification` only; `status` filter and `annualRevenue` sort ignored).
  - `GET /api/companies/:id`: `Admin` (full details), `Sales Manager` (team companies + team-scoped nested `leads` and `tasks`), `Sales Representative` (own assigned companies + rep-assigned nested `leads` and `tasks` only), `Marketing Manager` (`403`).
  - `POST / PUT / PATCH /api/companies`: `Admin` (all + optional rep), `Sales Manager` (must assign/reassign to active team rep via `assertManagedRepresentative`; unassigned or cross-team returns `403`; updates restricted to accessible team companies), `Sales Rep` / `Marketing Manager` (`403`).
  - `DELETE /api/companies/:id`: `Admin` only (`403` for all others).
- **`/api/contacts`:**
  - `GET / POST / GET /:id / PUT /:id / PATCH /:id`: `Admin` (all), `Sales Manager` (contacts belonging to team-assigned companies only; cannot filter, create, read, edit, or move to unassigned/other-team companies), `Sales Representative` (contacts belonging to own assigned companies only; cannot move `companyId` outside assigned companies), `Marketing Manager` (`403`).
  - `DELETE /api/contacts/:id`: `Admin` only (`403` for `Sales Manager`, `Sales Representative`, and `Marketing Manager`).

### Verification Results (Task 12B.2)
- Syntax checks (`node --check` on `scopeService.js`, `userRoutes.js`, `userController.js`, `companyRoutes.js`, `companyController.js`, `contactRoutes.js`, `contactController.js`) — **passed (`exit 0`)**.
- `cd backend; node --test tests/userCompanyContactRbac.test.js` — **3 passed, 0 failed**.
- `cd backend; node --test tests/auth.test.js` — **22 passed, 0 failed** (Task 12A auth behavior unchanged).
- `cd backend; npm test` — **46 passed, 0 failed** across 6 suites (`auth.test.js`, `authorizationFoundation.test.js`, `marketpulse.test.js`, `rbac.test.js`, `userCompanyContactRbac.test.js`).
- `cd frontend; npm test` — **28 passed, 0 failed**.
- `cd frontend; npm run build` — **Passed** (`162 modules transformed`, built in `321ms`).

### Remaining Work for Task 12B.3+
- Remaining modules (`leadRoutes`/`leadController`, `taskRoutes`/`taskController`, `activityRoutes`/`activityController`, `campaignRoutes`/`campaignController`, `analyticsController`/`analyticsService`, `notificationService`) still reference the pre-existing `authorizationService.js` draft and should be migrated cleanly onto `authorizeRoles` and `scopeService` in **Task 12B.3 — Lead, Task and Activity Authorization** (and subsequent stages).
