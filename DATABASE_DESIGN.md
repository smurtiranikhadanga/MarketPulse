# MarketPulse — Database Design Proposal

## 1. Status and source classification

**Status: Design proposal — pending project-owner review and approval.** This document proposes MongoDB collections and a Mongoose-oriented data model. Five specific baseline backend decisions recorded below and in [`ARCHITECTURE.md`](ARCHITECTURE.md) are **Owner Approved**; the overall database schema and all other unresolved rules remain pending project-owner review and are not approved in full.

- **Confirmed requirement:** stated in `PROJECT_DOCUMENTATION.md`.
- **Owner Approved:** explicitly approved by the project owner as a baseline decision.
- **Design proposal / recommendation:** a suggested field, reference, validation, index, or behavior for review.
- **Unresolved:** the assessment does not provide enough information to settle the rule.
- **Owner approval required:** a decision that should be settled before implementation depends on it.

`PROJECT_DOCUMENTATION.md` is authoritative for assessment requirements. This proposal preserves those requirements and identifies choices made to give them a coherent data model. No application code, Mongoose models, or database setup is part of this document.

## 2. Database overview

**Confirmed:** MongoDB is the database, Mongoose is specified, and the assessment requires these nine collections: `Users`, `Companies`, `Contacts`, `Leads`, `Activities`, `Campaigns`, `CampaignAccounts`, `Tasks`, and `Notifications`. The assessment requires timestamps, validation, references where appropriate, and indexes for commonly queried fields.

The intended workflow links a company to its contacts, leads, website activity, intent score, and campaign memberships. Sales users manage assigned companies and leads and schedule tasks. Persisted notifications point back to the business record that caused them. This is a proposed data organization grounded in the assessment's stated workflow; exact cardinalities and lifecycle rules are identified below as proposals or unresolved.

**Common conventions (proposal):** MongoDB `_id` fields use `ObjectId`; references use `ObjectId` values; timestamps use BSON `Date` in UTC; money and scores use `Number` with explicit validation. Enable Mongoose `timestamps` for `createdAt` and `updatedAt` on mutable collections. Activities retain an immutable event time (`occurredAt`) in addition to record timestamps. Avoid storing derived lists or duplicate contact/company details unless an approved reporting requirement justifies a snapshot.

### Roles and responsibilities represented

**Confirmed roles:**

| Role | Assessment responsibilities relevant to stored data |
|---|---|
| Admin | Manage users and roles; view companies, leads, campaigns, and application-wide analytics; manage settings. |
| Sales Manager | View company accounts; manage sales representatives; assign companies and leads; monitor conversion and sales performance. |
| Sales Representative | View assigned companies and their activities; manage assigned leads, update status, add follow-up tasks, and record notes/interactions. |
| Marketing Manager | Create campaigns, define audiences, select target companies, and monitor campaign performance and marketing analytics. |

The assessment requires role-restricted access. **Owner Approved (Decision 2 — Backend role-based authorization):** enforce permissions on the backend, not merely through frontend navigation. Baseline access: `Admin` has application-wide access; `Sales Manager` has access to their team's records and management responsibilities; `Sales Representative` has access to records assigned to them; `Marketing Manager` has campaign management responsibilities. **Unresolved:** whether Sales Managers can view/assign unassigned records, exact Marketing Manager read/write scope across Companies/Contacts/Leads/Dashboard, and exact manager/team hierarchy details.

**Owner Approved (Decision 1 — Account creation):** public registration must not allow users to select privileged roles. Use admin-controlled account creation and never allow public users to register themselves as `Admin`, `Sales Manager`, or `Marketing Manager`, while preserving all four assessment-defined roles.

## 3. Collection designs

Field lists below are **proposals** unless marked **Confirmed**. `required` describes the proposed validation for the field. Assessment fields and enumerations are called out explicitly. `ObjectId → Collection` means a reference.

### 3.1 Users

**Purpose:** authentication identity, required role, account lifecycle, and references for record ownership and assignment.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `name` | String | Required; trim; non-empty | Proposal, needed for profile/record display; assessment does not prescribe a name field. |
| `email` | String | Required; trim; valid email | Proposal for registration/login. Recommend normalized lowercase and unique index; case normalization policy needs approval. |
| `passwordHash` | String | Required; non-empty | Proposal. Store a bcrypt hash only; never plaintext. Assessment confirms password hashing, not the field name. |
| `role` | String enum | Required; one of `Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager` | Confirmed role values; field representation is proposed. |
| `isActive` | Boolean | Required; default `true` | Proposal for disabling access without deleting ownership history. |
| `managerId` | ObjectId → Users | Optional; if set, referenced user should have Sales Manager role | Proposal for team-scoped lead visibility. Assessment says managers oversee teams but does not define hierarchy or whether a representative can have multiple managers. |
| `createdAt`, `updatedAt` | Date | Required, generated | Proposal using Mongoose timestamps; assessment requires timestamps. |

**Validation/constraints:** never return `passwordHash` in normal user/API views. Validate role values; validate that `managerId` is not self and references an active manager at the application/service boundary. **Owner Approved (Decisions 1 & 2):** public self-registration must never assign `Admin`, `Sales Manager`, or `Marketing Manager`; privileged roles require admin-controlled creation, and backend RBAC must scope `Sales Manager` access to their team (`managerId`) and `Sales Representative` access to their assigned records. Proposed unique email index has collation/normalization implications; approve policy before implementation. Do not cascade-delete users that are referenced by business records; prefer account deactivation unless owner decides otherwise.

### 3.2 Companies

**Purpose:** target business accounts and persisted current buying-intent summary.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `companyName` | String | Required; trim; non-empty | Confirmed Company Name. |
| `website` | String | Optional; validate URL if supplied | Confirmed assessment field; exact URL policy unresolved. |
| `industry` | String | Optional unless owner makes it required | Confirmed assessment field; vocabulary is not specified. |
| `location` | String | Optional | Confirmed City or country; whether structured into city/country fields is unresolved. |
| `employeeCount` | Number | Optional; integer ≥ 0 | Confirmed approximate employee count; non-negative validation proposed. |
| `annualRevenue` | Number | Optional; ≥ 0 | Confirmed estimated revenue; currency and numeric precision are unresolved. |
| `companySize` | String enum | Optional; `Small`, `Medium`, `Large` | Confirmed values. Mapping from employee count to size is not specified. |
| `status` | String enum | Required; `Prospect`, `Customer`, `Inactive` | Confirmed values. |
| `intentScore` | Number | Required; default 0; integer or decimal in [0,100] | Confirmed score persisted on company; numeric precision is proposed. |
| `intentClassification` | String enum | Required; `Low Intent`, `Medium Intent`, `High Intent` | Proposal to persist the assessment's classification for filtering/display; must be recomputed from score, not edited independently. |
| `assignedSalesRepId` | ObjectId → Users | Optional | Proposal to support sales-manager assignment and assigned-company views. Must reference an active Sales Representative. |
| `archivedAt` | Date | Optional | Proposal if archive is chosen; separate from the confirmed `Inactive` business status. |
| `createdAt`, `updatedAt` | Date | Required, generated | Assessment requires Created At and timestamps; `updatedAt` proposed. |

**Validation/constraints:** **Owner Approved (Decision 3 — Intent score normalization):** calculate raw points from accepted activities using only the six approved assessment weights, compute the final company score as `Math.min(rawPoints, 100)`, preserve raw activity contributions so the score breakdown remains explainable, and classify as `Low Intent` (0–39), `Medium Intent` (40–69), or `High Intent` (70–100). Do not invent additional weights or scoring multipliers. Keep score/classification consistent when activity is accepted or corrected. Do not infer company size from employee count or currency from revenue. Company search, filters, sorting, and pagination are assessment requirements; see indexes below.

### 3.3 Contacts

**Purpose:** people associated with target companies.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `firstName` | String | Required; trim; non-empty | Confirmed First Name. |
| `lastName` | String | Required; trim; non-empty | Confirmed Last Name. |
| `email` | String | Optional; valid email if present | Confirmed field; assessment does not say required or globally unique. |
| `phone` | String | Optional; normalize/validate format at application boundary | Confirmed field; exact format unspecified. |
| `designation` | String | Optional | Confirmed job title/designation. |
| `companyId` | ObjectId → Companies | Required | Confirmed company association; one contact belongs to one company in this proposal. |
| `createdAt`, `updatedAt` | Date | Required, generated | `createdAt` confirmed; `updatedAt` proposed. |

**Validation/constraints:** require an existing company reference. Do not impose global email uniqueness without an owner decision; shared or changed email addresses and contact migration are possible. Company reassignment and deletion behavior remain unresolved.

### 3.4 Leads

**Purpose:** potential sales opportunities connected to a company, optionally a contact, and an assigned representative.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `companyId` | ObjectId → Companies | Required | Confirmed lead-company association. |
| `contactId` | ObjectId → Contacts | Optional in proposal | Assessment says associate a lead with a contact. Whether every lead must have a contact is unresolved; proposal allows lead creation before contact identification. If set, contact's `companyId` must match. |
| `assignedToUserId` | ObjectId → Users | Optional until assigned | Confirmed assignment to sales representatives; must reference an active Sales Representative when set. |
| `status` | String enum | Required; `New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost` | Confirmed exact statuses. |
| `notes` | Array of subdocuments `{ text: String, createdByUserId: ObjectId, createdAt: Date }` | Optional; text required per note | Proposal to preserve multiple interaction notes and authorship; assessment requires notes but not their history format. |
| `followUpAt` | Date | Optional | Proposal: date when the next follow-up with the lead is expected; it can serve as a scheduled follow-up date or reminder. It is not a complete task record and does not independently represent an assignee, workflow status, or completion. Its interaction with Tasks remains unresolved; see Section 3.8. |
| `convertedAt` | Date | Optional; set when status becomes `Converted` | Proposal for conversion tracking. Exact conversion/reopen behavior is unresolved. |
| `estimatedValue` | Number | Optional; ≥ 0 | Proposal candidate for Revenue Pipeline metric. Assessment says estimated value of open opportunities but does not specify currency, precision, or source. |
| `createdByUserId` | ObjectId → Users | Optional | Proposal for audit/ownership context; not an assessment field. |
| `createdAt`, `updatedAt` | Date | Required, generated | Proposal using timestamps. |

**Validation/constraints:** validate status exactly; enforce company/contact consistency; only set `convertedAt` according to an approved status-transition rule. `estimatedValue` is explicitly a proposal and requires a currency and pipeline definition decision before use in analytics.

`followUpAt` describes expected timing on the lead. It does not automatically create a Task, and the design does not assume that every follow-up date has a corresponding Task.

### 3.5 Activities

**Purpose:** immutable demonstration-site events, company activity timelines, and inputs to intent scoring.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `companyId` | ObjectId → Companies | Optional | Confirmed company ID or visitor ID; set when associated with a known/simulated company. |
| `visitorId` | String | Optional | Confirmed associated visitor ID option; opaque demo identifier, not an IP/company enrichment mechanism. |
| `eventType` | String enum | Required; `Homepage Visit`, `Product Page Visit`, `Pricing Page Visit`, `Brochure Download`, `Contact Form Submission`, `Repeated Visit` | Confirmed event types and scoring categories. |
| `visitedPage` | String | Required | Confirmed activity information field; use a route/page identifier or URL policy approved for the demo. |
| `occurredAt` | Date | Required | Confirmed activity timestamp; proposal names it explicitly. |
| `sessionId` | String | Required | Confirmed session identifier. Assessment does not specify session lifetime/creation. |
| `sourceEventId` | String | Optional proposal; requiredness is unresolved | Stable identifier for a logical incoming event. The demo website's generation policy, requirement for every event, and uniqueness scope need owner approval. A retry must reuse the same ID to be recognized as that same logical event. |
| `metadata` | Mixed/object | Optional | Confirmed additional metadata where required; validate an allowlisted shape when event fields are defined. Avoid secrets or unnecessary personal data. |
| `createdAt`, `updatedAt` | Date | Required, generated | Proposal. `occurredAt` is event time; `createdAt` is record insertion time. |

**Validation/constraints:** require at least one of `companyId` or `visitorId`; allow both when a simulated visitor is linked to a company. If company is present, require it to exist. Keep events append-only by default so score history is explainable; correction/deletion policy requires owner approval. No commercial-grade anonymous identification is proposed.

### 3.6 Campaigns

**Purpose:** marketing campaign definition and its audience criteria.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `campaignName` | String | Required; trim; non-empty | Confirmed Campaign Name. |
| `description` | String | Optional | Confirmed campaign objective/description. |
| `targetIndustry` | String | Optional | Confirmed target industry. |
| `targetLocation` | String | Optional | Confirmed target location; structured matching policy unresolved. |
| `minimumIntentScore` | Number | Optional; [0,100] | Confirmed minimum target intent score; inclusive/exclusive handling is assessment example `>=` but general operator is unresolved. |
| `startDate`, `endDate` | Date | Optional; if both present, start ≤ end | Confirmed campaign dates; whether either is mandatory is unresolved. |
| `status` | String enum | Required; `Draft`, `Active`, `Completed` | Confirmed exact statuses. |
| `createdByUserId` | ObjectId → Users | Required | Confirmed Created By is the Marketing Manager. Whether Admin users may create/manage campaigns under their complete-access role is unresolved. |
| `targetMetric` | String enum | Optional; candidate values `targetedCompanies`, `enquiries`, `convertedLeads` | Proposal needed only if campaign-target notifications use a numeric goal. Assessment says notify when a campaign reaches its target but does not define the metric. |
| `targetValue` | Number | Optional; > 0; required together with `targetMetric` if a numeric goal is adopted | Proposal. Metric and target definition require owner decision; do not assume this means audience size or conversions. |
| `createdAt`, `updatedAt` | Date | Required, generated | Proposal using timestamps. |

**Campaign performance metrics:** derive **targeted contacts** as the count of distinct contacts belonging to companies selected for that campaign through `CampaignAccounts` and `Contacts`. **Owner Approved (Decision 4 — Campaign attribution):** selecting a company for a campaign does not mean its contacts were contacted, and company selection alone must not count as contacted contacts, enquiries, or converted leads. **Contacted contacts**, **enquiries**, and **converted leads** require explicit attribution. Do not invent an attribution mechanism (such as inferring attribution from company membership, dates, or lead status alone); remaining attribution design choices remain **Unresolved** and require owner approval before implementing attribution-dependent functionality.

**Validation/constraints:** campaign target companies belong in `CampaignAccounts`, not a duplicate array of company objects. The derived targeted-contact metric does not require a new campaign-to-contact reference or collection. Do not infer campaign completion from dates or target achievement; lifecycle and target-completion rules are unresolved.

### 3.7 CampaignAccounts

**Purpose:** required association between campaigns and companies selected as targets; supports many-to-many membership without duplicating either record.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `campaignId` | ObjectId → Campaigns | Required | Proposed reference. |
| `companyId` | ObjectId → Companies | Required | Confirmed collection responsibility is companies associated with campaigns. |
| `addedAt` | Date | Required, default now | Proposal for membership history. |
| `selectionMethod` | String enum | Optional; `criteria`, `manual` | Proposal to explain audience selection; exact allowed methods require owner confirmation. |
| `createdAt`, `updatedAt` | Date | Required, generated | Proposal using timestamps. |

**Validation/constraints:** propose a unique compound index on `(campaignId, companyId)` so the same company is not counted twice in a campaign. This assumes membership means one current association per company/campaign; if campaign membership history or re-entry is required, model it with lifecycle fields or revise the key before implementation. Distinct targeted contacts can be derived by joining selected companies to Contacts and counting distinct contact IDs; do not store a separate copy of contacts on this collection. **Owner Approved (Decision 4):** contacted contacts, enquiries, and conversions require explicit approved attribution and cannot be inferred from company selection or membership alone.

### 3.8 Tasks

**Purpose:** assigned follow-up work associated with a user and a company, lead, or both.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `title` | String | Required; trim; non-empty | Proposal: needed to identify a task; no title field defined by assessment. |
| `assignedToUserId` | ObjectId → Users | Required | Confirmed task assignment; must reference an active user with an allowed task role (exact role matrix unresolved). |
| `companyId` | ObjectId → Companies | Optional | Confirmed task may be associated with a company. |
| `leadId` | ObjectId → Leads | Optional | Confirmed task may be associated with a lead. |
| `dueAt` | Date | Required | Confirmed due date; field name proposed. |
| `status` | String enum | Required; stored values `Pending`, `In Progress`, `Completed` | These are confirmed statuses stored directly in this proposal. |
| `completedAt` | Date | Optional | Proposal; set when completed, subject to approved transition rules. |
| `createdByUserId` | ObjectId → Users | Optional | Proposal for task ownership/audit. |
| `createdAt`, `updatedAt` | Date | Required, generated | Proposal using timestamps. |

**Association validation:** require at least one of `companyId` or `leadId`; if both are present, `leadId` must belong to the same company.

Tasks represent actual assigned and trackable work: each has an assignee, due date, workflow status, and completion information. A Task may be associated with a lead, a company, or both, subject to the validation above. `Leads.followUpAt` and Tasks may coexist, but their final usage and interaction require project-owner approval. Do not automatically create a Task when `followUpAt` is set, and do not assume each follow-up date must have a Task.

**Assessment-confirmed user-facing statuses:** `Pending`, `In Progress`, `Completed`, and `Overdue`.

**Owner Approved (Decision 5 — Task overdue status):** store workflow statuses `Pending`, `In Progress`, and `Completed`. Derive the effective displayed status as `Overdue` when the due date has passed and the task is not completed. Completed tasks must always remain `Completed`, never `Overdue`. Do not store `Overdue` as an ordinary workflow status. **Unresolved:** exact due-date time-zone comparison rules and "approaching due" (`TaskDueSoon`) notification timing/scheduling.

### 3.9 Notifications

**Purpose:** durable user-specific notification history, with a separate real-time delivery path through the assessment-required Socket.IO capability.

| Field | Type | Required / validation | Classification / notes |
|---|---|---|---|
| `_id` | ObjectId | Generated | MongoDB identifier. |
| `userId` | ObjectId → Users | Required | Confirmed user-specific notification record. |
| `type` | String enum | Required; `HighIntentCompany`, `LeadAssigned`, `TaskDueSoon`, `LeadStatusChanged`, `CampaignTargetReached` | Proposal labels for the five confirmed trigger categories. |
| `message` | String | Required; non-empty | Proposal for readable notification content. |
| `companyId` | ObjectId → Companies | Optional | Proposal context reference for company-related events. |
| `leadId` | ObjectId → Leads | Optional | Proposal context reference for lead events. |
| `taskId` | ObjectId → Tasks | Optional | Proposal context reference for task reminders. |
| `campaignId` | ObjectId → Campaigns | Optional | Proposal context reference for campaign events. |
| `readAt` | Date | Optional | Proposal for read/unread state; null/absent means unread. |
| `createdAt`, `updatedAt` | Date | Required, generated | `createdAt` supports notification history; `updatedAt` proposed. |

**Validation/constraints:** `userId` identifies the recipient. At least one relevant context reference is recommended, but an exact trigger-to-reference contract is unresolved. Do not treat a Socket.IO emission as the persisted notification or assume delivery guarantees, retries, or exactly-once semantics.

## 4. Relationships and cardinalities

All cardinalities below are **design proposals** based on workflow statements; where the assessment does not define a cardinality, this is not a confirmed business rule.

| Source → target | Proposed cardinality/reference | Mandatory? | Reason and unresolved points |
|---|---|---|---|
| Users → Companies | One Sales Representative may be assigned 0..N companies; each company has 0..1 `assignedSalesRepId`. | Optional company assignment | Supports manager assignment and rep assigned-company views. Whether companies can have multiple reps is unresolved. |
| Companies → Contacts | One company has 0..N contacts; each contact references exactly one `companyId`. | Required on Contact | Assessment says a company may have multiple contacts and provides Company ID. Contact migration/deletion behavior unresolved. |
| Companies → Leads | One company has 0..N leads; each lead references exactly one `companyId`. | Required on Lead | Assessment explicitly associates leads with companies. |
| Contacts → Leads | One contact may have 0..N leads; each lead has 0..1 `contactId` in this proposal. | Optional on Lead | Assessment calls for lead/contact association; whether every lead needs a contact is unresolved. |
| Users → Leads | One representative may have 0..N assigned leads; a lead has 0..1 `assignedToUserId`. | Assignment optional until assigned | Supports lead assignment and representative views. Whether a lead can be jointly assigned is unresolved. |
| Users → Companies | One user may create/own many records; user may manage 0..N representatives through their `managerId`. | Optional manager link | Team visibility is needed by Sales Managers; exact team hierarchy/cardinality unresolved. |
| Companies → Activities | A company has 0..N activities; each activity may reference 0..1 company. | Company optional if visitor ID exists | Supports timelines and scoring; activity may be visitor-associated before company association. |
| Campaigns ↔ Companies via CampaignAccounts | Many-to-many: campaign has 0..N membership rows; company has 0..N membership rows. | Both references required on join row | Required collection represents campaign target companies. Unique pair recommended for current membership; history behavior unresolved. |
| Campaigns → Contacts through CampaignAccounts → Companies → Contacts | A campaign's selected companies may have 0..N distinct contacts; a contact may be counted for each campaign selecting its company. | Derived; no direct campaign-contact reference | Proposed meaning of targeted contacts: count distinct contacts belonging to selected companies. This does not establish actual contact, engagement, or contact-level targeting. Those remain unresolved. |
| Users → Campaigns | One creator may create 0..N campaigns; each campaign references one creator. | Required `createdByUserId` | Assessment identifies Created By as marketing manager. Admin delegation policy unresolved. |
| Users → Tasks | One user may have 0..N tasks assigned; each task has one assignee. | Required assignee | Assessment requires task assignment. Role eligibility and reassignment history unresolved. |
| Companies / Leads → Tasks | A company or lead may have 0..N tasks; each task references at least one of company or lead. | At least one association | Matches assessment. Lead/company consistency required when both supplied. The four user-facing task statuses include `Overdue`; the proposed stored/effective distinction is described in Section 3.8. |
| Users → Notifications | One user has 0..N notifications; each notification has one recipient. | Required recipient | Supports user-specific history. Recipient ownership/access rules depend on authorization design. |
| Companies / Leads / Tasks / Campaigns → Notifications | A source record may relate to 0..N notifications; each notification has optional context refs. | Trigger-specific, unresolved | Enables contextual notification navigation. A typed polymorphic reference is an alternative to separate refs, but loses ordinary MongoDB referential validation. |
| Users → Activities | No direct reference in baseline | Unresolved | Assessment does not require activity actor identity; add an actor reference only if audit needs are approved. |

### Relationship alternatives

- **Company assignment:** one assigned representative is simple and supports current assessment views. Multiple representatives require a join collection or an array and a rule for ownership; not selected.
- **Lead contact:** optional contact supports creating a lead before identifying an individual. Making it mandatory strengthens attribution but could block valid early-stage prospects; owner decision required.
- **Activity visitor association:** an opaque `visitorId` can identify the educational demo visitor; a company reference can be attached when the demo form provides an association. Avoid IP-derived company enrichment, which the assessment excludes.
- **Campaign attribution:** the assessment requires campaign performance (contacted contacts, enquiries, and converted leads) but does not define how a contact interaction, enquiry, or lead is credited to one or more campaigns. Targeted contacts can be derived as distinct contacts belonging to selected companies; that does not mean they were contacted. Options include a single optional campaign reference on an event/lead, multi-touch attribution records, or aggregate-only reporting. **Recommendation:** decide an explicit attribution rule and actual contact-level targeting behavior before adding campaign references or counters; do not infer attribution merely from company membership and dates.

## 5. Mermaid ER diagram

Associations below illustrate the proposed references above. Optional end markers identify optional references. `o|` is optional one, `||` exactly one, and `o{` zero or many. Visitor ID is a scalar value, not a collection.

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role
        boolean isActive
        ObjectId managerId FK
    }
    COMPANIES {
        ObjectId _id PK
        string companyName
        string website
        string industry
        string location
        number employeeCount
        number annualRevenue
        string companySize
        string status
        number intentScore
        string intentClassification
        ObjectId assignedSalesRepId FK
        date createdAt
    }
    CONTACTS {
        ObjectId _id PK
        string firstName
        string lastName
        string email
        string phone
        string designation
        ObjectId companyId FK
        date createdAt
    }
    LEADS {
        ObjectId _id PK
        ObjectId companyId FK
        ObjectId contactId FK
        ObjectId assignedToUserId FK
        string status
        date followUpAt
        date convertedAt
        number estimatedValue
    }
    ACTIVITIES {
        ObjectId _id PK
        ObjectId companyId FK
        string visitorId
        string eventType
        string visitedPage
        date occurredAt
        string sessionId
        string sourceEventId
    }
    CAMPAIGNS {
        ObjectId _id PK
        string campaignName
        string description
        string targetIndustry
        string targetLocation
        number minimumIntentScore
        date startDate
        date endDate
        string status
        ObjectId createdByUserId FK
        string targetMetric
        number targetValue
    }
    CAMPAIGNACCOUNTS {
        ObjectId _id PK
        ObjectId campaignId FK
        ObjectId companyId FK
        date addedAt
    }
    TASKS {
        ObjectId _id PK
        string title
        ObjectId assignedToUserId FK
        ObjectId companyId FK
        ObjectId leadId FK
        date dueAt
        string status
        date completedAt
    }
    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId userId FK
        string type
        string message
        ObjectId companyId FK
        ObjectId leadId FK
        ObjectId taskId FK
        ObjectId campaignId FK
        date readAt
        date createdAt
    }

    USERS o|--o{ USERS : manages
    USERS o|--o{ COMPANIES : assigned_rep
    COMPANIES ||--o{ CONTACTS : has
    COMPANIES ||--o{ LEADS : has
    CONTACTS o|--o{ LEADS : associated_contact
    USERS o|--o{ LEADS : assigned_rep
    COMPANIES o|--o{ ACTIVITIES : activity_timeline
    CAMPAIGNS ||--o{ CAMPAIGNACCOUNTS : includes
    COMPANIES ||--o{ CAMPAIGNACCOUNTS : targeted_by
    USERS ||--o{ CAMPAIGNS : created_by
    USERS ||--o{ TASKS : assigned_to
    COMPANIES o|--o{ TASKS : company_context
    LEADS o|--o{ TASKS : lead_context
    USERS ||--o{ NOTIFICATIONS : recipient
    COMPANIES o|--o{ NOTIFICATIONS : company_context
    LEADS o|--o{ NOTIFICATIONS : lead_context
    TASKS o|--o{ NOTIFICATIONS : task_context
    CAMPAIGNS o|--o{ NOTIFICATIONS : campaign_context
```

The diagram marks proposed references, not independently confirmed database cardinalities. Task's “company context” and “lead context” are each optional, with validation requiring at least one. The activity's company reference is optional because visitor ID may be used. Campaign attribution to enquiries/leads is intentionally not drawn because the assessment does not settle the attribution model.

## 6. Validation strategy

### Assessment-backed validations

- Enumerate the four user roles, seven lead statuses, three campaign statuses, six activity event types, company status/size values, and all four task user-facing statuses (`Pending`, `In Progress`, `Completed`, `Overdue`) exactly as documented. Under the current proposal, `Overdue` is derived for display and never overrides `Completed`.
- Enforce company intent score range 0–100 and classifications Low 0–39, Medium 40–69, High 70–100.
- Require activity event type, timestamp, session identifier, and company ID or visitor ID association.
- Validate references and prevent unauthorized or inconsistent associations (for example, lead contact must belong to the lead company).
- Preserve timestamps; use backend validation as well as database/Mongoose constraints.

### Proposed cross-document rules

- Contact requires a company. Lead requires a company and may have a contact; if present, that contact belongs to the same company.
- Task requires an assignee and at least one of company/lead. If both are supplied, lead's company matches `companyId`.
- CampaignAccount requires both references and a unique campaign/company pair under the recommended current-membership model.
- Notification requires a recipient. Context reference validation depends on its trigger type.
- Company `intentClassification` is derived from `intentScore`; do not accept inconsistent independent updates.
- Validate referenced user roles and active state at service boundaries because MongoDB references do not enforce foreign keys.

Exact optionality, invalid-reference behavior, email normalization, phone formats, currency, text limits, location vocabulary, and deletion behavior require owner decisions where not specified in the assessment.

## 7. Indexing strategy

All indexes below are **recommendations**, to be checked against actual query patterns and data size. MongoDB's `_id` index is automatic.

| Collection | Proposed index | Why / trade-off |
|---|---|---|
| Users | Unique `{ email: 1 }` (with approved normalization/collation) | Login lookup and prevent duplicate accounts. Requires email case policy. |
| Users | `{ role: 1, managerId: 1, isActive: 1 }` | Admin user management and manager's representative list. Add only if team queries use it. |
| Companies | `{ companyName: 1 }` (consider text/search strategy separately) | Name search/sort. Prefix search differs from full-text search; exact search behavior unresolved. |
| Companies | `{ industry: 1, location: 1, companySize: 1, status: 1 }` | Common filter combinations; compound index order must be adjusted to observed query patterns, not blindly retain every combination. |
| Companies | `{ intentScore: -1 }` | Assessment requires sorting by intent score; supports high-intent ordering. |
| Companies | `{ annualRevenue: -1 }` | Assessment requires revenue sorting. |
| Companies | `{ assignedSalesRepId: 1, status: 1 }` | Assigned company views and account status filters. |
| Contacts | `{ companyId: 1, lastName: 1, firstName: 1 }` | Company contact list and stable name lookup. |
| Contacts | `{ email: 1 }` non-unique, if email search is used | Lookup without assuming global email uniqueness. |
| Leads | `{ assignedToUserId: 1, status: 1, updatedAt: -1 }` | Representative queue and progress views. |
| Leads | `{ companyId: 1, status: 1 }` | Company-level opportunities and status. |
| Leads | `{ contactId: 1 }` | Contact's related leads. |
| Leads | `{ followUpAt: 1 }` partial for present values | Follow-up scheduling; combine with assignee if queue queries require it. |
| Activities | `{ companyId: 1, occurredAt: -1 }` | Company timeline. |
| Activities | `{ visitorId: 1, occurredAt: -1 }` partial for present values | Demo visitor history. |
| Activities | `{ eventType: 1, occurredAt: -1 }` | Event analysis and dashboard aggregation. |
| Activities | `{ sessionId: 1, occurredAt: -1 }` | Session event lookup. |
| Activities | Unique `{ sourceEventId: 1 }` partial for present string IDs, if stable IDs are adopted | Can prevent processing a retried request only when that retry reuses the same stable ID. It cannot identify duplicate logical events with different IDs, and provides no guarantee for events without IDs. Generation, requiredness, and uniqueness scope require approval. |
| Campaigns | `{ status: 1, startDate: 1, endDate: 1 }` | Campaign listing and active campaign views; “active” definition unresolved. |
| Campaigns | `{ createdByUserId: 1, createdAt: -1 }` | Creator's campaign list. |
| CampaignAccounts | Unique `{ campaignId: 1, companyId: 1 }` | Prevent duplicate target membership and efficiently list a campaign's accounts. |
| CampaignAccounts | `{ companyId: 1, campaignId: 1 }` | Find campaigns targeting a company. Redundant with unique pair's left-prefix for `campaignId`, but needed for company-first queries. |
| Tasks | `{ assignedToUserId: 1, status: 1, dueAt: 1 }` | Assigned task queue; due-date ordering and pending/overdue views. Derived overdue query uses current time. |
| Tasks | `{ companyId: 1, dueAt: 1 }` partial for present company reference | Company's follow-up list. |
| Tasks | `{ leadId: 1, dueAt: 1 }` partial for present lead reference | Lead follow-up list. |
| Notifications | `{ userId: 1, createdAt: -1 }` | User notification history. |
| Notifications | `{ userId: 1, readAt: 1, createdAt: -1 }` | Unread/history filtering. Exact read-state query should be confirmed. |

Do not add indexes to every possible field. Compound index order, text search, partial index predicates, and uniqueness should be confirmed from implementation queries and expected data volume.

## 8. Intent persistence and duplicate activity processing

### Confirmed scoring inputs

| Activity | Points |
|---|---:|
| Homepage Visit | +5 |
| Product Page Visit | +10 |
| Pricing Page Visit | +20 |
| Brochure Download | +15 |
| Contact Form Submission | +30 |
| Repeated Website Visits | +10 |

These six weights total 90 points when each event occurs once. **Raw accumulated points** are the sum of the weights for accepted activities; they may exceed 100 if qualifying events occur repeatedly. **Owner Approved (Decision 3 — Intent score normalization):** calculate raw points from accepted activities using only the six approved assessment weights, set the final company intent score to `Math.min(rawPoints, 100)`, preserve raw activity contributions so the score breakdown remains explainable, and classify as `Low Intent` (0–39), `Medium Intent` (40–69), and `High Intent` (70–100). Do not invent additional weights or scoring multipliers. The assessment requires backend calculation, persisting/updating company intent, showing a score breakdown, and preventing accidental duplicate processing.

### Recommended persistence proposal

1. Keep accepted `Activities` as the event history. Persist the current final company score and its classification on `Companies`, as required for company listing and score sorting. Their exact update/consistency strategy is a proposal.
2. Whether raw accumulated points are separately persisted or derived from `Activities` is unresolved. Deriving from activities avoids a duplicate mutable total; persisting a raw total may make reads cheaper but requires consistency/reconciliation rules. Owner decision required.
3. **Owner Approved (Decision 3):** capping at `Math.min(rawPoints, 100)` is approved while retaining the six assessment weights and preserving raw activity contributions for explainability; no additional weight or multiplier is permitted.
4. A retry of the same logical event after a network/request failure must reuse the same stable `sourceEventId` for a unique index to recognize it. A genuinely separate visit or interaction by the same visitor is a new event and must not automatically be treated as a duplicate. Whether each event is required to carry an ID, how the demo website generates it, its uniqueness scope, and how IDs distinguish sessions remain unresolved.
5. How the score breakdown is formatted in UI/API payloads after exceeding 100 raw points (e.g., showing raw total alongside `cappedAt: 100`) remains a contract detail to confirm; raw activity contributions must remain preserved.
6. Updating activity acceptance and the company score consistently needs an approved strategy. A transaction is one possible implementation, but deployment/topology support is not selected. An alternative is an idempotent recomputation from activities with retryable updates.

The assessment's “Repeated Website Visits: +10” weight does not define whether a repeated visit is a separately recorded qualifying event, what constitutes a repeat, or how it is distinguished from a retry of one event (or whether a time-window suppression applies). These remain **Unresolved** and must not be silently invented. Score decay, backfill/recompute rules, manual score changes, and handling of deleted/corrected events are also unresolved and must not be guessed during implementation.

### Deduplication alternatives

- **Stable source event ID:** a unique partial index can prevent duplicate processing of a retry only when the same logical event reuses the same stable identifier. A genuinely separate interaction must not automatically share the prior event's identity. This does not guarantee duplicate prevention when stable IDs are unavailable.

**Owner approval required:** how the demo website generates event IDs; whether IDs are mandatory for every event; their uniqueness scope; how events from different sessions are distinguished; retry handling; what counts as a separate repeated visit (and any repeat window); raw-points persistence versus derivation; score breakdown presentation format after 100; score recomputation and correction policy; and score consistency mechanism.

## 9. Data ownership, deletion, and archival

- **Proposal:** prefer deactivation/archive for Users and Companies referenced by historical data; avoid automatic cascades that erase activity, lead, campaign, task, or notification context.
- Companies have a confirmed business status `Inactive`; it is not necessarily equivalent to archival. Keep `archivedAt` separate if archive behavior is adopted.
- Assessment permits company/campaign deletion or archival. It does not state retention rules or whether a referenced record can be hard-deleted.
- CampaignAccounts membership removal may erase target history; campaign performance/history implications are unresolved.
- Activities support intent and audit history. Hard deletion/reversal and score recomputation rules are unresolved.
- Contact/lead/user deletion, reassignment, and anonymization policies are not specified. Define referential behavior (restrict, soft-delete, or detach) before implementation.
- Notifications may be retained after the underlying source is archived; exact retention and privacy policy are unresolved.

## 10. Business rules status and owner approval checklist

### Owner-approved baseline decisions (resolved)

- [x] **Decision 1 — Account creation (Owner Approved):** No privileged roles on public registration; admin-controlled account creation; preserve all four assessment-defined roles.
- [x] **Decision 2 — Backend role-based authorization (Owner Approved):** Enforce RBAC on the backend (Admin: app-wide; Sales Manager: team records and management; Sales Representative: assigned records; Marketing Manager: campaign management).
- [x] **Decision 3 — Intent score normalization (Owner Approved):** Raw points from accepted activities using only the six approved weights; final score = `Math.min(rawPoints, 100)`; preserve raw contributions for explainable breakdown; Low 0–39, Medium 40–69, High 70–100.
- [x] **Decision 4 — Campaign attribution (Owner Approved):** Company selection does not mean contacts were contacted and must not count as contacted contacts, enquiries, or converted leads; explicit attribution required (mechanism remains unresolved below).
- [x] **Decision 5 — Task overdue status (Owner Approved):** Store `Pending`, `In Progress`, `Completed`; derive effective displayed status `Overdue` when past due and not completed; completed tasks always remain `Completed`.

### Remaining unresolved decisions (owner approval required before dependent implementation)

- [ ] Detailed RBAC boundaries beyond baseline: whether `Sales Manager` can view/assign unassigned companies or leads, exact `Marketing Manager` read/write access to Companies/Contacts/Leads/Dashboard, and initial `Admin` bootstrap/seeding.
- [ ] Whether a company can have multiple assigned sales representatives and whether reps belong to one or multiple managers.
- [ ] Whether lead contact association is mandatory; joint assignment; allowed status transitions; reopening/lost/converted behavior.
- [ ] The final usage and interaction between optional `Leads.followUpAt` reminders and assigned, trackable Tasks.
- [ ] Currency, precision, and calculation of estimated opportunity value/revenue pipeline.
- [ ] Company field requiredness, unique company/campaign name normalization rules, industry/location vocabularies, URL/phone validation, and employee-count-to-size mapping.
- [ ] Visitor ID/session creation, association flow, and whether one event may carry both company and visitor IDs.
- [ ] Stable activity event ID source and uniqueness scope; repeated-visit qualification/window (including whether any time-window suppression is desired); duplicate acceptance boundary.
- [ ] Intent score replay, correction, deletion, recalculation, raw-total persistence vs derivation, and transaction/recompute strategy.
- [ ] Explicit campaign attribution mechanism for contacted contacts, enquiries, and conversions; actual contact-level targeting; multi-touch handling; target metric/value (and campaign-target notification condition); campaign status transitions; and active-campaign definition.
- [ ] Whether CampaignAccounts stores only current membership or historical add/remove cycles; whether `selectionMethod` is needed.
- [ ] Task due-date time zone comparisons and how/when “approaching due” (`TaskDueSoon`) notifications are triggered.
- [ ] Notification trigger-to-record references, duplicate notification handling, read state, delivery/retry guarantees, Socket.IO httpOnly cookie/path handshake, and retention.
- [ ] Email uniqueness/case normalization (including per-company contact email uniqueness) and allowed task assignee roles.
- [ ] Hard delete versus archive/deactivation (including whether deleting a company may delete immutable Activities), reference behavior, retention, and anonymization for each collection.
- [ ] Index query patterns, text search strategy, expected volume, and whether optional/unique indexes are appropriate.
- [ ] Whether campaign attribution or another analytic requirement needs an additional join collection beyond the nine required collections; any additional collection requires owner approval.

## 11. Assessment traceability

| Assessment requirement | Proposal location |
|---|---|
| Nine named collections, references, timestamps, validation, indexes | Sections 2–7 |
| Four roles and role restrictions | Sections 2 and 3.1 |
| Company required fields and filters/sorts | Section 3.2 and Section 7 |
| Contact fields and company association | Section 3.3 and Section 4 |
| Lead company/contact/assignee/status/notes/follow-up/conversion | Section 3.4 and Section 4 |
| Activity fields/events and visitor/company identity | Section 3.5 and Section 4 |
| Initial intent weights, 0–100 final-score maximum, classifications, breakdown, duplicate prevention | Section 8 |
| Campaign fields/status/audience/performance, distinct targeted-contact count, and CampaignAccounts | Sections 3.6–3.7, 4, and 8 |
| Task assignment/association/due date/status | Section 3.8 and Section 4 |
| User notifications, triggers, persistence and Socket.IO relation | Section 3.9 |
