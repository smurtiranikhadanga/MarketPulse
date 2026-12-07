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

For Task 04, the project owner selected React with JavaScript, Vite, Tailwind CSS, and React Router. The frontend uses a centralized route definition, a shared responsive application layout, and role-aware navigation configuration for the four assessment roles. Navigation visibility is presentation only and does not establish or replace backend authorization. The API client remains undecided; no API contract or authentication behavior is defined here. Axios and Recharts remain deferred.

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

The assessment specifies activity-based intent weights and a score normalized to 100, with Low (0–39), Medium (40–69), and High (70–100) classifications; backend scoring and duplicate-event prevention are required. Detailed implementation choices remain to be designed against those rules.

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

- Detailed schemas, field definitions, indexes, validation, and relationship cardinalities.
- Exact module boundaries and backend folder organization.
- HTTP client, chart library, and MongoDB hosting option.
- Authentication/session handling details beyond the assessment's JWT and bcrypt requirements.
- How visitor identities are simulated or associated in the demonstration.
- Activity event metadata, duplicate detection mechanism, and scoring recalculation strategy.
- Campaign engagement simulation details and notification delivery/event design.
- Deployment platform, environment configuration, and operational architecture.

## Approval policy

Do not convert a proposal into a confirmed requirement by repetition. Validate decisions against `PROJECT_DOCUMENTATION.md`, record owner approvals explicitly, and keep unresolved items visible until decided. Detailed schema/ER work and implementation belong to separately approved tasks.
