# Task 11 — Approved Decisions and Backend Audit

## 1. Status

**AUDIT COMPLETE — OWNER REVIEW PENDING.** Documentation has been updated to record the five **Owner Approved** baseline backend decisions and the complete audit of existing backend code against approved decisions, assessment requirements, and existing frontend assumptions. No backend or frontend implementation code was modified during this audit.

## 2. Five Owner-Approved Baseline Backend Decisions

Recorded in [`ARCHITECTURE.md`](../ARCHITECTURE.md) and [`DATABASE_DESIGN.md`](../DATABASE_DESIGN.md):

1. **Decision 1 — Account creation (Owner Approved):** Public registration must not allow users to select privileged roles. Use admin-controlled account creation. Never allow public users to register themselves as `Admin`, `Sales Manager`, or `Marketing Manager`. Preserve the four assessment-defined roles (`Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager`).
2. **Decision 2 — Backend role-based authorization (Owner Approved):** Enforce permissions on the backend, not merely through frontend navigation. Baseline access: `Admin` (application-wide access), `Sales Manager` (access to their team's records and management responsibilities), `Sales Representative` (access to records assigned to them), `Marketing Manager` (campaign management responsibilities).
3. **Decision 3 — Intent score normalization (Owner Approved):** Calculate raw points from accepted activities using the six approved assessment weights (`Homepage Visit` +5, `Product Page Visit` +10, `Pricing Page Visit` +20, `Brochure Download` +15, `Contact Form Submission` +30, `Repeated Website Visits` / `Repeated Visit` +10). Final company intent score = `Math.min(rawPoints, 100)`. Preserve raw activity contributions so the score breakdown remains explainable. Classification: `Low Intent` (0–39), `Medium Intent` (40–69), `High Intent` (70–100). Do not invent additional weights or scoring multipliers.
4. **Decision 4 — Campaign attribution (Owner Approved):** Selecting a company for a campaign does not mean its contacts were contacted. Company selection alone must not count as contacted contacts, enquiries, or converted leads. These performance metrics require explicit attribution. Do not invent an attribution mechanism; request approval on remaining design choices before implementing attribution-dependent functionality.
5. **Decision 5 — Task overdue status (Owner Approved):** Store workflow statuses `Pending`, `In Progress`, `Completed`. Derive the effective displayed status as `Overdue` when the due date has passed and the task is not completed. Completed tasks must always remain `Completed`. Do not store `Overdue` as an ordinary workflow status.

## 3. Existing Backend Files Inspected

- **Config & entry:** `backend/package.json`, `backend/.env.example`, `backend/src/app.js`, `backend/src/server.js`, `backend/src/config/db.js`, `backend/src/config/env.js`, `backend/src/constants/enums.js`
- **Middleware, utils, validators, sockets:** `backend/src/middleware/auth.js`, `backend/src/middleware/errorHandler.js`, `backend/src/utils/apiResponse.js`, `backend/src/utils/errors.js`, `backend/src/validators/common.js`, `backend/src/sockets/socketServer.js`
- **Routes:** `backend/src/routes/authRoutes.js`
- **Models:** `backend/src/models/index.js`, `User.js`, `Company.js`, `Contact.js`, `Lead.js`, `Activity.js`, `Campaign.js`, `CampaignAccount.js`, `Task.js`, `Notification.js`
- **Controllers:** `authController.js`, `userController.js`, `companyController.js`, `contactController.js`, `leadController.js`, `activityController.js`, `campaignController.js`, `taskController.js`, `notificationController.js`, `analyticsController.js`
- **Services:** `activityService.js`, `analyticsService.js`, `campaignMetricsService.js`, `intentService.js`, `notificationService.js`, `taskService.js`
- **Tests:** `backend/tests/` does not exist (despite `"test": "node --test tests/*.test.js"` in `backend/package.json`).

## 4. Reusable Implementation vs Conflicts and Gaps

### Reusable as-is or with targeted fixes

- Express core (`app.js`, `server.js`, `config/db.js`, `config/env.js`), centralized `errorHandler`/`notFoundHandler`, `AppError`/`asyncHandler`, `sendSuccess`, and `validators/common.js` helpers.
- `middleware/auth.js` (`signAuthToken`, `verifyTokenAndLoadUser`, `setAuthCookie`, `clearAuthCookie`, `authenticate`, `authorize`, `authenticateOrDemoKey`) and `routes/authRoutes.js` + `controllers/authController.js` (cookie + Bearer support, `tokenVersion` invalidation, bcrypt rounds 10, `register` restricted to `Sales Representative`).
- Core Mongoose schemas (`User`, `Company`, `Contact`, `Lead`, `Activity`, `Campaign`, `CampaignAccount`, `Task`, `Notification`) — subject to resolving/removing unapproved attribution fields and schema extensions noted below.
- `services/intentService.js` (`classifyIntentScore`, `recalculateCompanyIntent` using `Math.min(100, Math.max(0, rawPoints))`, `getCompanyIntentSummary` preserving raw `pointsAwarded` breakdown).
- `services/taskService.js` (`computeEffectiveTaskStatus`, `serializeTask`) and `taskController.js` stored/effective `Overdue` query & validation logic.
- `services/notificationService.js` and `controllers/notificationController.js` (recipient-scoped notification listing and read-state mutations).
- `services/analyticsService.js` aggregation structure (KPI counts, lead status distribution, top industries, monthly lead generation, high-intent companies, rep performance, recent activity), once role scoping and campaign attribution are fixed.

### Missing backend components

1. **Missing route modules and `app.js` wiring:** No routes exist for `/api/users`, `/api/companies`, `/api/contacts`, `/api/leads`, `/api/activities`, `/api/campaigns`, `/api/tasks`, `/api/notifications`, or `/api/analytics`.
2. **Socket.IO server startup & cookie auth:** `server.js` does not create an HTTP server or call `initSocketServer`. `socketServer.js` only reads `socket.handshake.auth?.token` or `Authorization: Bearer ...` and does not read the `marketpulse_session` httpOnly cookie (whose `path: '/api'` also prevents transmission on default `/socket.io/`).
3. **Backend tests:** `backend/tests/` is missing.
4. **Initial Admin bootstrap/seeding:** Because public registration only creates `Sales Representative`, no script or seed mechanism exists to create an initial `Admin` user.
5. **Scheduled `TaskDueSoon` evaluation:** `notifyIfTaskDueSoon` only runs on task create/update, not when existing tasks enter the due-soon window over time.
6. **CORS `PUT` method support:** `app.js` allows `GET, POST, PATCH, DELETE, OPTIONS` and omits `PUT`, which is listed in `PROJECT_DOCUMENTATION.md` (`/api/companies/:id`, `/api/leads/:id`).

### Conflicts with owner-approved decisions and documentation

1. **Decision 2 (Backend RBAC) conflicts:**
   - `userController.js`: `listUsers` and `updateUser` allow `Sales Manager` to view and modify **all** `Sales Representative` accounts rather than restricting to their team (`managerId: req.user._id`), and allow reassigning `managerId` away. `createUser` and `deactivateUser` have no internal role check and no route `authorize(ROLES.ADMIN)` yet.
   - `companyController.js`, `contactController.js`, `leadController.js`, `activityController.js`, `taskController.js`: only restrict `Sales Representative`; `Sales Manager` gets unrestricted global access instead of team-scoped access, and `Marketing Manager` is not blocked from sales mutations/reads. `updateCompany` and `deleteCompany` contain no controller-level role checks at all.
   - `campaignController.js`: contains no role checks in the controller (relies on missing route middleware).
   - `analyticsService.js` (`buildScopeFilters`): only scopes `Sales Representative`; `Sales Manager` falls through to global `{}` filters, and `Marketing Manager` receives global companies, contacts, leads, revenue pipeline, and activities.
2. **Decision 3 (Intent scoring) conflicts:**
   - `activityService.js` (lines 65–82) implements an unapproved 24-hour suppression window (`REPEAT_VISIT_WINDOW_MS`) labeled `// Owner-approved rule: Repeated Visit counts once per 24-hour window per company or visitor`. Neither `PROJECT_DOCUMENTATION.md` nor Decision 3 approved a 24-hour suppression rule; `DATABASE_DESIGN.md` explicitly lists repeated-visit qualification/window as unresolved.
   - `enums.js` uses `'Repeated Visit'` while `PROJECT_DOCUMENTATION.md` scoring table says `'Repeated Website Visits'`.
3. **Decision 4 (Campaign attribution) conflicts:**
   - `models/Activity.js` and `models/Lead.js` add unapproved `campaignId` references (`DATABASE_DESIGN.md` intentionally omitted them).
   - `services/campaignMetricsService.js` invents unapproved attribution logic: `enquiries` from `Activity.campaignId`, `attributedLeads` and `convertedLeads` from `Lead.campaignId`, `contactedContacts` inferred from `Lead.distinct('contactId', { campaignId, contactId: { $ne: null }, status: { $ne: 'New' } })`, and `conversionRate` computed from `attributedLeads > 0 ? attributedLeads : enquiries`. `checkCampaignTargetReached` triggers notifications from `enquiries` and `convertedLeads`.
   - `analyticsService.js`, `leadController.js`, `campaignController.js`, and `activityService.js` invoke `getCampaignMetrics` / `checkCampaignTargetReached` using those unapproved metrics.
4. **Additional schema/lifecycle conflicts:**
   - `companyController.deleteCompany` hard-deletes `Activity` and `Task` records via `deleteMany({ companyId })` if no contacts/leads/campaigns exist, conflicting with append-only `Activity` audit history in `DATABASE_DESIGN.md`.
   - `taskService.notifyIfTaskDueSoon` uses an unapproved 48-hour `DUE_SOON_WINDOW_MS` with no `dueMs > now` lower bound (so overdue tasks trigger `TaskDueSoon`).
   - `Company.js`, `Campaign.js`, and `Contact.js` add unique indexes (`normalizedCompanyName`, `normalizedCampaignName`, `{ companyId, email }`) not approved in `DATABASE_DESIGN.md`.
5. **Frontend integration assumption mismatches:**
   - `frontend/src/components/companies/companyFilters.js` (`isCompanyRecord`) strictly rejects objects with any key outside `['companyId', 'name', 'industry', 'companySize', 'location', 'website', 'description']`, whereas `companyController` returns `_id`, `companyName`, `intentScore`, `intentClassification`, `status`, etc.
   - `frontend/src/components/contacts/contactData.js` and `leadData.js` expect `companyId` to be a string ID, whereas `contactController` and `leadController` `.populate('companyId', ...)` into an object.
   - `frontend/src/pages/DashboardPage.jsx` expects 4 KPI cards (`analyticsService` provides 8); `revenuePipeline` sums `Lead.estimatedValue` even though currency/pipeline rules are unresolved.

## 5. Remaining Unresolved Decisions Blocking Full Implementation

- **RBAC details:** Whether `Sales Manager` can view/assign unassigned companies and leads; exact `Marketing Manager` read/write boundaries for Companies, Contacts, Leads, Activities, and Dashboard; how initial `Admin` accounts are seeded; allowed Task assignee roles.
- **Campaign attribution (Decision 4):** How `contactedContacts`, `enquiries`, `convertedLeads`, and `conversionRate` are explicitly attributed to campaigns (and whether `campaignId` on `Activity`/`Lead` or a separate attribution model is approved); `targetMetric`/`targetValue` and `CampaignTargetReached` trigger definition; campaign active/status transitions.
- **Activity & Intent details:** Whether a repeated-visit time window (`24h`) or session-based rule should exist; `sourceEventId` generation/requiredness; score consistency mechanism (MongoDB transactions vs idempotent recompute); handling of corrected/deleted activities.
- **Lifecycle & domain rules:** Company/Lead/Contact/Campaign deletion vs archival (`archivedAt` / `Inactive`) and whether `Activity` records may ever be deleted; Lead status transition rules (e.g., reopening `Converted`/`Lost`), mandatory vs optional `contactId`, `estimatedValue` currency/definition, `Leads.followUpAt` vs `Tasks` relationship; `TaskDueSoon` timing/scheduling; Socket.IO cookie/path authentication under Task 10's `/api`-scoped httpOnly cookie.

## 6. Recommended Next Implementation Task

**Recommended Next Task: Task 12 — Backend Auth Tests, Admin Bootstrap, and Team-Scoped User/Company/Contact/Lead/Task API Wiring (Attribution-Free Core)**

- **Exact scope:**
  1. Resolve RBAC details (`Sales Manager` unassigned visibility, `Marketing Manager` read scope, initial `Admin` seed script) before editing, OR start strictly with `Admin`, `Sales Manager` (`managerId`-scoped), and `Sales Representative` (`assignedSalesRepId` / `assignedToUserId`-scoped) routes for Users, Companies, Contacts, Leads, and Tasks.
  2. Do **not** implement campaign attribution metrics (`contactedContacts`, `enquiries`, `convertedLeads`, `conversionRate`, `CampaignTargetReached` for unapproved metrics) or unapproved `REPEAT_VISIT_WINDOW_MS` suppression until explicitly approved.
- **Exact files:**
  - `backend/src/routes/userRoutes.js`, `companyRoutes.js`, `contactRoutes.js`, `leadRoutes.js`, `taskRoutes.js`, `notificationRoutes.js`
  - `backend/src/app.js` (mount new routers; align `PUT`/`PATCH` methods if confirmed)
  - `backend/src/controllers/userController.js`, `companyController.js`, `contactController.js`, `leadController.js`, `taskController.js` (enforce `Sales Manager` team scoping via `managerId` and explicit controller/route `authorize(...)` guards)
  - `backend/src/scripts/seedAdmin.js` (if approved)
  - `backend/tests/auth.test.js`, `backend/tests/rbac.test.js`, `backend/tests/tasks.test.js` (using `mongodb-memory-server` and `supertest`, already in `backend/package.json`)
- **Acceptance criteria:**
  1. `npm test` in `backend/` passes automated integration tests covering public registration (`Sales Representative` only, ignoring any supplied `role`), login/logout/`tokenVersion` invalidation, and `Admin`-only user creation for privileged roles (Decision 1).
  2. Backend RBAC integration tests verify `401`/`403` enforcement across Users, Companies, Contacts, Leads, and Tasks for `Admin` (all records), `Sales Manager` (only their team's reps and records), `Sales Representative` (only their assigned records), and `Marketing Manager` (blocked from sales-rep/user admin endpoints) (Decision 2).
  3. Task creation/update rejects stored `'Overdue'`, stores only `Pending` / `In Progress` / `Completed`, derives `displayStatus: 'Overdue'` when `dueAt < now` and status is not `Completed`, and keeps `Completed` tasks as `Completed` even when past due (Decision 5).
  4. No unapproved campaign attribution or unapproved intent-scoring rules are introduced or exposed as confirmed metrics.
