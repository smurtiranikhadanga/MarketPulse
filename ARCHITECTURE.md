# MarketPulse — Architecture and Decisions

## Status and source

This document records assessment-confirmed technical requirements, architectural proposals, and unresolved decisions. The original assessment in `PROJECT_DOCUMENTATION.md` is authoritative for confirmed project requirements. A proposal in this file is not approval to implement it. No detailed architecture, schema, ER diagram, or API contract is approved by this document unless explicitly identified as an owner-approved decision.

## Database design proposal

[`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) contains the TASK 02 database schema and ER diagram proposal. It is pending project-owner review and is not an approved schema or authorization to implement database models.

## Confirmed technology requirements

The assessment requires the MERN application stack:

| Area | Confirmed requirement |
|---|---|
| Frontend | React.js, JavaScript, HTML5, CSS3; React Router; reusable, responsive UI |
| Backend | Node.js and Express.js; REST API architecture |
| Database | MongoDB; Mongoose |
| Authentication | JWT-based authentication and bcrypt password hashing |
| Charts | Recharts or Chart.js |
| Notifications | Socket.IO real-time notifications, with notification records in MongoDB |

The assessment also names Tailwind CSS or Bootstrap, Axios or Fetch, MongoDB Atlas or local MongoDB, and Multer where applicable. These are alternatives or conditional options, not selections. Additional libraries are allowed where required, while the primary architecture remains MERN. Versions and specific alternatives are not selected here.

### Approved frontend foundation decisions

For Task 04, the project owner selected React with JavaScript, Vite, Tailwind CSS, and React Router. The frontend uses a centralized route definition, a shared responsive application layout, and role-aware navigation configuration for the four assessment roles. Navigation visibility is presentation only and does not establish or replace backend authorization. The initial foundation left the API client and authentication behavior undecided; Task 10 records the later authentication decisions below. Axios and Recharts remain deferred.

### Approved authentication and public entry decisions

For Task 10 (and updated in Task 12A/12A.2), the project owner selected a public landing page with public sign-in and registration screens, and approved an `HttpOnly` JWT cookie session. The frontend must not keep the JWT in JavaScript-accessible browser storage. The session cookie (`mp_session`, configured via `env.sessionCookieName`) uses `HttpOnly`, `SameSite=Lax`, `path: '/'`, and `Secure` in production (`NODE_ENV=production`), paired with a double-submit CSRF cookie (`mp_csrf`, `httpOnly: false`, `SameSite=Lax`, `path: '/'`, `Secure` in production, verified against `X-CSRF-Token` on state-changing requests). The session cookie uses `path: '/'` rather than `/api` because Socket.IO connects at `/socket.io/` and authenticates its WebSocket/polling handshake using `mp_session` from `socket.handshake.headers.cookie`, allowing both REST (`/api/*`) and real-time (`/socket.io/`) requests to authenticate without exposing the JWT to JavaScript. Authentication responses omit the JWT from JSON. The backend accepts the session cookie and retains Bearer header support for non-browser clients. This decision supplies a session transport only; backend authorization continues to determine access to protected resources. The frontend retains the existing purple and navy theme tokens.

### Owner-Approved Baseline Backend Decisions

The project owner explicitly approved these five baseline backend decisions (**Owner Approved**):

1. **Account creation (Owner Approved):** Public registration must not allow users to select privileged roles. Use admin-controlled account creation and never allow public users to register themselves as `Admin`, `Sales Manager`, or `Marketing Manager`. Preserve the four assessment-defined roles (`Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager`). (Public self-registration, where enabled under Task 10, is restricted strictly to `Sales Representative`, while privileged role creation belongs exclusively to Admin-controlled user management.)
2. **Backend role-based authorization (Owner Approved):** Enforce permissions on the backend, not merely through frontend navigation. Baseline access:
   - `Admin`: application-wide access.
   - `Sales Manager`: access to their team's records and management responsibilities.
   - `Sales Representative`: access to records assigned to them.
   - `Marketing Manager`: campaign management responsibilities.
   Frontend role visibility is presentation only and never a security boundary.
3. **Intent score normalization (Owner Approved):** Calculate raw points from accepted activities using the six approved assessment weights (`Homepage Visit` +5, `Product Page Visit` +10, `Pricing Page Visit` +20, `Brochure Download` +15, `Contact Form Submission` +30, `Repeated Website Visits` / `Repeated Visit` +10). Final company intent score = `Math.min(rawPoints, 100)`. Preserve raw activity contributions so the score breakdown remains explainable. Classification: `Low Intent` (0–39), `Medium Intent` (40–69), `High Intent` (70–100). Do not invent additional weights or scoring multipliers.
4. **Campaign attribution (Owner Approved):** Selecting a company for a campaign does not mean its contacts were contacted. Company selection alone must not count as contacted contacts, enquiries, or converted leads. These performance metrics require explicit attribution. Do not invent an attribution mechanism; remaining attribution design choices require explicit owner approval before implementing attribution-dependent functionality.
5. **Task overdue status (Owner Approved):** Store workflow statuses `Pending`, `In Progress`, and `Completed`. Derive the effective displayed status as `Overdue` when the due date has passed and the task is not completed. Completed tasks must always remain `Completed`. Do not store `Overdue` as an ordinary workflow status.

## Confirmed product scope

The assessment mandates these eight modules:

1. Authentication and user management
2. Company and account management
3. Contact and lead management
4. Website activity and visitor tracking
5. Buying intent scoring
6. Marketing campaign management
7. Analytics dashboard
8. Task management and notifications

It defines four roles: Admin, Sales Manager, Sales Representative, and Marketing Manager. The assessment describes responsibilities for each and requires access restrictions by role.

The required MongoDB collections are Users, Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks, and Notifications. This list is an assessment requirement, not a schema: field definitions, references, indexes, and validation still require database design.

The assessment specifies activity-based intent weights and a score normalized to 100, with Low (0–39), Medium (40–69), and High (70–100) classifications; backend scoring and duplicate-event prevention are required. **Owner Approved (Decision 3):** raw points use only the six assessment weights, final company intent score = `Math.min(rawPoints, 100)`, and raw activity contributions are preserved for an explainable breakdown. Duplicate-detection details, repeated-visit window semantics, and score correction rules remain unresolved.

AI account summaries, an AI sales assistant, natural-language search, advanced scoring, and an AI campaign generator are optional extensions. They are not part of the mandatory initial functionality.

## Proposed conceptual architecture

The following is a high-level proposal only; module boundaries, deployment shape, and internal interfaces are not approved:

```text
Users → React application → Express REST API → MongoDB
                                  ├─ authentication and authorization
                                  ├─ business modules
                                  └─ activity and intent processing
```

The assessment requires backend APIs and a structured backend that separates business logic from route definitions, with centralized error handling and appropriate HTTP status codes. Its suggested backend folders are config, models, controllers, routes, middleware, services, and utils, with app.js and server.js. The exact folder structure is guidance, not a finalized architecture.

## Confirmed business context

The assessment explicitly associates contacts with companies, leads with companies and contacts, activities with a company or visitor identity, and tasks with companies or leads. Website activity informs company intent; campaigns target companies; dashboard metrics summarize stored business records. Exact cardinalities and additional relationships are not defined here. The assessment allows simulated company identities or a demonstration form for visitor association and does not require commercial-grade anonymous identification or IP-based enrichment.

The demonstration ERP website, API endpoint examples, pages, dashboard metrics, lead stages, campaign fields, and activity events are specified in `PROJECT_DOCUMENTATION.md`; consult that source for their full details rather than duplicating them here.

## Proposals and unresolved decisions

Resolve the following only through assessment interpretation or an explicit owner decision:

- Remaining detailed schema field policies, indexes, validation, and relationship cardinalities in [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) (only the five baseline backend decisions above and Task 04/10 decisions are owner-approved; the overall schema remains a proposal).
- Exact module boundaries, HTTP method alignment (`PUT` vs `PATCH`), and production Socket.IO scaling/reconnect behavior beyond single-instance cookie-authenticated handshakes (`path: '/'` already covers `/socket.io/` and `/api/*`).
- Remaining RBAC details: `Sales Manager` visibility of unassigned companies/leads, `Marketing Manager` read/write scope on Companies/Contacts/Leads/Dashboard, and initial `Admin` account bootstrap/seeding.
- Remaining client library selections (`axios` / `recharts` / `socket.io-client` usage) and MongoDB hosting option.
- How visitor identities are simulated or associated in the demonstration ERP site.
- Activity event `sourceEventId` generation/requiredness, repeated-visit qualification/window rules (do not enforce an unapproved time-window suppression), score replay/correction/deletion, and transaction vs recompute consistency strategy.
- Explicit campaign attribution mechanism for `contactedContacts`, `enquiries`, `convertedLeads`, conversion rate, and campaign target-reached notifications (unresolved per Owner-Approved Decision 4).
- Task `TaskDueSoon` notification threshold/scheduling, time zone handling, and `Leads.followUpAt` vs `Tasks` interaction.
- Deployment platform, environment configuration, and operational architecture.

## Approval policy

Do not convert a proposal into a confirmed requirement by repetition. Validate decisions against `PROJECT_DOCUMENTATION.md`, record owner approvals explicitly, and keep unresolved items visible until decided. Detailed schema/ER work and implementation belong to separately approved tasks.
