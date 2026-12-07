# MarketPulse — UI/UX Specification

## 1. Purpose, status, and sources

This document plans the user interface and workflows for MarketPulse before frontend implementation. **Status: design proposal for project-owner review.** It describes screens and interactions; it does not authorize React implementation, settle role permissions, define APIs, or resolve business rules.

### Source classification

- **CONFIRMED REQUIREMENT:** stated in `PROJECT_DOCUMENTATION.md`.
- **APPROVED DECISION:** explicitly approved by the project owner.
- **DESIGN PROPOSAL:** suggested screen organization or interaction for review.
- **RECOMMENDATION:** usability guidance, not a requirement.
- **UNRESOLVED — OWNER DECISION REQUIRED:** not determined by the assessment or approved project documentation.

`PROJECT_DOCUMENTATION.md` is authoritative for assessment requirements. `DATABASE_DESIGN.md` is a design proposal pending project-owner approval; this UI/UX plan does not approve or change it. Its unresolved schema and business-rule decisions remain open and require project-owner approval before implementing the behavior affected by each decision.

## 2. UI design principles

1. **Show account context.** Present companies as the business accounts connecting contacts, leads, activities, intent, and campaign membership, rather than as isolated CRM rows.
2. **Make intent explainable.** Show the final score and classification with the activity breakdown available as supporting context. Do not introduce scoring rules or imply a normalization method that has not been approved.
3. **Make assignments and ownership visible.** Where permitted, show the assigned representative, lead status, associated company/contact, and related follow-up work.
4. **Use assessment-defined states and terminology.** Preserve company, lead, campaign, task, activity, and role values. Keep proposed or unresolved behavior visibly provisional in this specification.
5. **Keep actions understandable and safe.** Validate forms, show clear errors and success feedback, and confirm destructive actions such as delete/archive.
6. **Respect role authorization at the backend.** Hiding an action in the interface is not authorization. Protected screens and actions must still be checked server-side, as required by the assessment.
7. **Avoid unsupported scope.** AI extensions, commercial anonymous visitor identification, advertising integrations, and email delivery are outside mandatory UI scope.

## 3. Screen inventory and navigation summary

The 13 assessment-required screens are specified in Section 6. Navigation should expose the areas relevant to the signed-in user's confirmed responsibilities. Where the source documents do not establish screen or record permissions, the item is explicitly unresolved rather than inferred.

| Role | Navigation/screen needs grounded in assessment | Permission boundaries and unresolved access |
|---|---|---|
| **Admin** | All required authenticated screens: Dashboard; Companies and Company Details; Contacts; Leads; Campaigns and Campaign Details; Tasks; Notifications; User Management; Profile. Register availability follows the unresolved registration policy. | Assessment says Admin has complete application access, manages users/roles/settings, and can view all companies, leads, campaigns, and application-wide analytics. Exact record lifecycle and sensitive-field handling still require implementation policy. |
| **Sales Manager** | Dashboard/sales analytics; Companies; Company Details; Leads; Tasks; Profile. | Confirmed: view company accounts, manage representatives, assign companies/leads, monitor conversion and sales performance. Team definition, cross-team visibility, and access to user management beyond representative management are **UNRESOLVED — OWNER DECISION REQUIRED**. |
| **Sales Representative** | Dashboard as authorized; assigned Companies and Company Details/activity; Leads; Tasks/follow-ups; Notifications; Profile. | Confirmed: view assigned companies and activities, manage assigned leads, update lead status, add follow-up tasks, record notes/interactions. Access to unassigned records, contacts screen, campaign screens, and analytics scope is **UNRESOLVED — OWNER DECISION REQUIRED**. |
| **Marketing Manager** | Dashboard/marketing analytics; Campaigns and Campaign Details; company selection within campaign workflow; Profile; Notifications. | Confirmed: create campaigns, define audiences, select target companies, monitor campaign performance and marketing analytics. General company/contact browsing, campaign edit/delete permissions beyond the stated duties, and access to sales records are **UNRESOLVED — OWNER DECISION REQUIRED**. |

**Navigation proposal:** use a shared application shell with a role-aware sidebar, header, current-user menu, and notification indicator. The screen sets above are navigation recommendations based on documented responsibilities; they are not a final access-control matrix. Each attempt must be authorized independently by the backend.

### Screen availability questions

- **Register:** registration is a required authentication feature and page, but public self-registration versus administrator-created accounts is not specified. Availability and guest access are **UNRESOLVED — OWNER DECISION REQUIRED**.
- **Contacts:** contact management is required, but the detailed role-to-contact permissions are not specified. Keep the screen in the application inventory; do not infer that a role can browse or edit all contacts.
- **Tasks and Notifications:** records are assigned/user-specific, but the full role matrix is not specified. Show only data/actions authorized for the current user; authorization rules remain owner decisions.

## 4. Main user workflows

Each workflow identifies the initiating role, start, steps, data, outcome, and permission dependency. UI interactions below are proposals; business permissions not specified by the assessment remain unresolved.

### 1. Sign in and role-based landing/navigation

1. **Initiator/start:** any existing user at Login.
2. Enter credentials and submit; show validation or authentication feedback.
3. On successful authentication, open Dashboard and render navigation appropriate to the user's confirmed role responsibilities.
4. **Data:** user identity and role; dashboard metrics the backend authorizes.
5. **Outcome:** signed-in session with protected screens available according to backend authorization.
6. **Dependency:** registration availability, landing-page preference, token/session behavior, and detailed access are unresolved beyond the assessment's authentication and role requirements.

### 2. Admin creates and manages users

1. **Initiator/start:** Admin at User Management.
2. Review/search users; choose create or edit; provide account/profile fields and one of the four roles.
3. Validate required fields and role value; confirm deletion/deactivation where offered.
4. **Data:** Users and supported role values. Passwords must be hashed by the backend and never displayed.
5. **Outcome:** account is created/updated or the selected account is removed/deactivated according to the approved lifecycle rule; show success/error feedback.
6. **Dependency:** Admin user-management authority is confirmed. Whether registration is also open to guests, and hard-delete versus deactivation, are unresolved.

### 3. Admin or authorized user creates/manages company accounts

1. **Initiator/start:** Admin or another role authorized by owner policy at Companies.
2. Search/filter/sort/paginate the company list; open a company or choose create/edit.
3. Enter the assessment's company fields; validate values; save or confirm delete/archive.
4. **Data:** Companies, optional assigned representative, and persisted current intent score/classification when available.
5. **Outcome:** company appears in the list and Company Details; preserve related records according to approved lifecycle rules.
6. **Dependency:** Admin's company access is confirmed. The assessment does not fully specify who may create, edit, delete, archive, or reassign companies; mark those actions **UNRESOLVED — OWNER DECISION REQUIRED**.

### 4. Associate contacts with companies

1. **Initiator/start:** a role authorized for contact management at Contacts or Company Details.
2. Select or open a company, add/edit a contact, and provide first/last name plus available email, phone, and designation.
3. Validate required fields and company association; save; inspect the contact under its company.
4. **Data:** Contacts and Companies.
5. **Outcome:** one contact is visible in the company context and can be associated with a lead.
6. **Dependency:** the model requires a contact's company reference; exact role permissions, contact deletion, and contact reassignment rules are unresolved.

### 5. Sales Manager assigns companies or leads

1. **Initiator/start:** Sales Manager from Companies or Leads.
2. Select one or more eligible records and an eligible Sales Representative; review assignment before saving.
3. **Data:** Users, Companies, Leads, and their current assignment/status.
4. **Outcome:** assignee sees records within the approved access scope; manager can monitor team leads/conversion.
5. **Dependency:** assignment is confirmed, but one-versus-multiple assignees and team hierarchy are unresolved. The UI must not imply joint assignment or a team boundary until approved.

### 6. Sales Representative manages leads and follow-ups

1. **Initiator/start:** Sales Representative at assigned Leads or a company/contact detail context.
2. Open an assigned lead; review its company, optional contact, current status, notes, and activity context.
3. Update status using the seven assessment-defined values; add a note/interaction; optionally set the lead's `followUpAt` reminder date.
4. If actual trackable work is needed, create a Task with assignee, due date, status, and lead/company association. The lead reminder and Task are distinct mechanisms.
5. **Data:** Leads, Companies, Contacts, Users, Activities, Tasks.
6. **Outcome:** lead progress and notes are saved; follow-up reminder or Task is shown in its own context.
7. **Dependency:** assigned-lead access and status updates are confirmed. Whether `followUpAt` and Tasks coexist in a specific way is unresolved. Do not auto-create a Task from a follow-up date or assume one is required.

### 7. Demonstration ERP website records visitor activities

1. **Initiator/start:** visitor on the separate demonstration ERP website.
2. Visit homepage/product/pricing pages, download brochure, submit contact form, or return; the site records the assessment's event type, page, timestamp, session identifier, and company ID or visitor ID.
3. When permitted by the demo design, associate a simulated visitor with a company through the demonstration form.
4. **Data:** Activities and optionally Companies; an enquiry may optionally create a Lead per assessment.
5. **Outcome:** event appears in the relevant company timeline when associated and can inform backend intent scoring.
6. **Dependency:** simulated identities or demonstration form are allowed. Do not imply anonymous commercial identification or IP enrichment. Event-ID generation, retry deduplication, session rules, and repeated-visit definition remain unresolved.

### 8. Company intent is reflected in the interface

1. **Initiator/start:** authorized user opens Companies or Company Details after activities are recorded.
2. Display the current company intent score and Low/Medium/High classification; provide a breakdown by activity and links/context to relevant activities.
3. **Data:** Companies score/classification and related Activities.
4. **Outcome:** user can see the events that support the displayed score.
5. **Dependency:** weights and classification ranges are confirmed. Normalization method, raw-points persistence, score breakdown after the maximum, and duplicate handling remain unresolved. UI must show the final score separately from any raw activity-point totals and must not invent a formula.

### 9. Marketing Manager creates a campaign and selects target companies

1. **Initiator/start:** Marketing Manager at Campaigns; choose create campaign.
2. Enter campaign name/description, audience criteria, dates, and status; search/filter companies and add selected accounts.
3. Review the selected companies and campaign details before saving.
4. **Data:** Campaigns, CampaignAccounts, Companies, and Contacts for the proposed distinct targeted-contact count.
5. **Outcome:** campaign appears in Campaign Details with selected companies and supported performance metrics.
6. **Dependency:** campaign creation and selection are confirmed. Attribution for contacted contacts, enquiries, and converted leads; actual contact-level targeting; campaign status/target completion are unresolved. Distinct contacts belonging to selected companies are not necessarily contacted or engaged.

### 10. Users create, update, and complete tasks

1. **Initiator/start:** user authorized for task management at Tasks, a lead, or Company Details.
2. Create a task with assignee, due date, status, and company/lead context; later update status or mark complete.
3. Validate that a task has at least a company or lead association and that the lead belongs to the company if both are present.
4. **Data:** Tasks, Users, Companies, Leads.
5. **Outcome:** task appears in the relevant user's queue and entity context; completion information is shown.
6. **Dependency:** role eligibility and task transitions are unresolved. The current database proposal derives effective Overdue from due date for incomplete tasks; display Completed as Completed even after its due date. This behavior remains subject to owner approval.

### 11. High-intent activity and required events generate notifications

1. **Initiator/start:** backend detects a confirmed notification trigger: high-intent company, new lead assignment, approaching task due date, lead status change, or campaign reaching its target.
2. Persist a user-specific notification in Notifications and deliver real-time notification via Socket.IO as required by the assessment.
3. User opens Notifications or follows the associated company, lead, task, or campaign context.
4. **Data:** Notifications and relevant Users/Companies/Leads/Tasks/Campaigns.
5. **Outcome:** user can inspect prior notification records and navigate to related context.
6. **Dependency:** trigger categories are confirmed, but recipient rules, duplicate notification prevention, delivery guarantees, due-soon threshold, and campaign target meaning are unresolved. Do not invent those behaviors.

### 12. Managers review analytics and performance

1. **Initiator/start:** Admin or manager at Dashboard, limited to metrics authorized for their role.
2. Review assessment metrics and charts; navigate to underlying companies, leads, or campaigns where permitted.
3. **Data:** Companies, Contacts, Leads, Campaigns, CampaignAccounts, Activities, Tasks, and Users as needed for authorized aggregation.
4. **Outcome:** charts/metrics reflect backend/database records and update as records change, as required by assessment.
5. **Dependency:** Admin application-wide analytics and Sales Manager sales analytics are confirmed. Marketing analytics are confirmed for Marketing Manager. Exact record-level scoping and data visibility are unresolved.

## 5. Cross-screen states and feedback

Every screen that loads or changes backend data needs clear loading, empty, error, success, and unauthorized handling. The screen-level specifications in Section 6 describe the relevant states for each screen.

- **Loading:** show a stable page skeleton or local progress indicator; prevent duplicate submissions while a mutation is pending.
- **Empty:** distinguish no records from no search/filter matches; offer an in-scope next action when authorized.
- **Error:** preserve safe form input where possible, identify the failed operation, and allow retry when appropriate. Do not display secrets or raw internal error details.
- **Success:** confirm the saved action and update or refresh relevant context; do not imply success before backend confirmation.
- **Unauthorized:** show a clear access-denied state or return to Login when unauthenticated; never rely on hidden navigation as the access check.
- **Validation:** show errors next to fields and in an accessible summary where useful; validate required values client-side for feedback and enforce them on the backend.
- **Destructive actions:** use a confirmation dialog for delete/archive operations; actual availability and lifecycle behavior remain permission/business-rule decisions.

## 6. Screen-level specifications

The role names below indicate intended users based on confirmed responsibilities, not a complete authorization matrix. For every role/action not directly established by the assessment, access is **UNRESOLVED — OWNER DECISION REQUIRED**. All screens use the shared state handling in Section 5 plus their screen-specific states below.

### 6.1 Login

- **Purpose/users:** authenticate all four roles; start screen for signed-out users.
- **Layout/content:** concise sign-in form with email and password; link to Register only if self-registration is approved.
- **Actions:** submit credentials; navigate to registration if enabled.
- **Validation/data:** require valid email format and password presence; backend authentication result and role. Never expose password hashes or tokens.
- **Related screens:** Dashboard on success; Register if enabled.
- **States:** loading during submit; pristine form rather than data-empty state; field errors/invalid credentials; success redirects; unauthenticated users see the form; already signed-in users may be redirected, behavior proposed.

### 6.2 Register

- **Purpose/users:** create a user account; availability to guests is unresolved. Admin-created accounts are separately required through User Management.
- **Layout/content:** registration form using required account fields; role selector only where the authenticated/authorized flow permits role assignment.
- **Actions:** submit registration; cancel/back to Login.
- **Validation/data:** required user fields, email, password policy, and role values; exact password policy and who may select a role are unresolved.
- **Related screens:** Login; User Management for Admin account administration.
- **States:** loading on submit; blank form is normal; validation/duplicate/account errors; success confirmation and next step; unauthorized state for any restricted registration mode.

### 6.3 Dashboard

- **Purpose/users:** business overview for Admin, Sales Manager, and Marketing Manager; other access/scope is unresolved.
- **Layout/content:** metric cards for total companies, contacts, leads, high-intent accounts, active campaigns, converted leads, conversion rate, revenue pipeline; charts for leads by status, companies by industry, monthly lead generation, campaign performance, high-intent companies, and sales representative performance.
- **Actions:** open relevant lists/details; change only assessment-supported filters if designed.
- **Validation/data:** backend/database-derived analytics; do not hardcode data. Revenue pipeline depends on unresolved estimated-value/currency rules.
- **Related screens:** Companies, Leads, Campaigns, Company Details.
- **States:** loading per card/chart or page; empty chart states when no records; data/permission errors; success is current data load; unauthorized or role-scoped metrics are handled by backend policy.

### 6.4 Companies

- **Purpose/users:** maintain and prioritize target-company accounts; Admin, Sales Manager, Sales Representative for assigned companies, and Marketing Manager for campaign selection as supported by confirmed duties.
- **Layout/content:** paginated table/list with company name, industry, location, size, status, intent score/classification, and assigned representative where authorized; search by name; filters for industry/location/size/status; sorting by intent score/revenue.
- **Actions:** view details; create/edit/delete/archive only for explicitly authorized users; assign company from a manager flow; select company in campaign creation.
- **Validation/data:** assessment company fields, status/size values, score 0–100; exact requiredness and assignment rules follow database unresolved decisions.
- **Related screens:** Company Details, Contacts, Leads, Campaigns, Tasks.
- **States:** loading table; no companies versus no filter results; list/search errors; create/update/archive success; unauthorized screen or action.

### 6.5 Company Details

- **Purpose/users:** explain a company and its connected business context; users with access to that account.
- **Layout/content:** company profile; contacts; associated leads and assignments; activity timeline; current intent score/classification and activity breakdown; campaign memberships; related tasks where authorized.
- **Actions:** edit company and permitted related records; open contact/lead/activity/campaign/task details; add contact/lead/task only when authorized.
- **Validation/data:** company and referenced records; score explanation must distinguish final score from raw contributions when those are shown; no invented normalization or event identity.
- **Related screens:** Companies, Contacts, Leads, Campaign Details, Tasks, Notifications.
- **States:** loading sections; missing/not-found company; empty subsections individually; data errors per section; successful edits; unauthorized access distinct from not-found according to security policy.

### 6.6 Contacts

- **Purpose/users:** manage people associated with companies; exact role access unresolved.
- **Layout/content:** searchable contact table/list with name, email, phone, designation, company; company filter; pagination as record volumes require.
- **Actions:** add/edit/delete contact when authorized; open associated company; associate a contact to a lead.
- **Validation/data:** first name, last name, email, phone, designation, company reference; database proposal leaves optionality for several fields unresolved.
- **Related screens:** Company Details, Companies, Leads, Campaign Details (distinct targeted-contact metric only).
- **States:** loading; no contacts/no matches; validation and load errors; save/delete success; unauthorized actions/screens.

### 6.7 Leads

- **Purpose/users:** manage sales opportunities; Admin can view all, Sales Manager can view team leads, Sales Representatives manage assigned leads; exact scope follows backend authorization.
- **Layout/content:** table/list with lead status, company, optional contact, assigned representative, follow-up date, conversion information, and estimated value only if approved. Provide filters/search and status sorting where appropriate.
- **Actions:** create lead, associate company/contact, assign, update status, add notes/interactions, schedule `followUpAt`, create a distinct Task when actual trackable work is needed.
- **Validation/data:** seven assessment statuses; company/contact consistency; notes; optional follow-up date. Do not infer Task creation from `followUpAt`.
- **Related screens:** Company Details, Contacts, Tasks, Notifications.
- **States:** loading; no assigned/team leads or no filter results; validation/reference errors; status/note/assignment success; unauthorized record/action.

### 6.8 Campaigns

- **Purpose/users:** marketing campaign management; Marketing Manager creates campaigns and monitors performance; Admin's complete-access view is confirmed, other role access unresolved.
- **Layout/content:** campaign list with name, status, dates, audience criteria, creator, and performance summary; filters/search if useful.
- **Actions:** create/edit/delete/archive only as authorized; open Campaign Details.
- **Validation/data:** name, description, target industry/location/minimum intent, dates, Draft/Active/Completed status, creator, selected company membership.
- **Related screens:** Campaign Details, Companies, Dashboard, Notifications.
- **States:** loading; no campaigns/no matching results; validation or data errors; create/update success; unauthorized action.

### 6.9 Campaign Details

- **Purpose/users:** explain campaign configuration, selected accounts, and measurable performance; Marketing Manager and Admin as confirmed by their duties.
- **Layout/content:** campaign summary and criteria; selected-company list; distinct targeted-contact count derived through selected companies and Contacts; separate contacted contacts, enquiries, converted leads, and conversion rate only when attribution/source rules permit.
- **Actions:** edit campaign/criteria, select or remove target companies, navigate to companies and attributed records only where supported.
- **Validation/data:** Campaigns, CampaignAccounts, Companies, Contacts, Leads, Activities. Do not imply every targeted contact was contacted; do not count contacts more than once in targeted-contact metric. Attribution is unresolved.
- **Related screens:** Campaigns, Companies, Contacts, Leads, Notifications.
- **States:** loading campaign and sections; campaign missing/not found; no selected companies or no attributable performance data; load/save errors; success after saved changes; unauthorized state.

### 6.10 Tasks

- **Purpose/users:** create and track assigned work; Sales Representatives need follow-up tasks; full role matrix unresolved.
- **Layout/content:** task list with title, assignee, due date, stored workflow status, effective display status, and company/lead context; filters for assigned user, due date, and status.
- **Actions:** create/update/assign task where authorized; mark completed; open associated company/lead.
- **Validation/data:** Tasks, Users, Companies, Leads; require assignee, due date, and at least company or lead; matching company/lead if both used. Keep `followUpAt` as a separate reminder. Show all four user-facing statuses; under current proposal Overdue is derived only for incomplete tasks.
- **Related screens:** Leads, Company Details, Notifications.
- **States:** loading; no tasks/no matches; validation/assignment errors; save/completion success; unauthorized task or action.

### 6.11 Notifications

- **Purpose/users:** review user-specific persistent notifications and open their source context; recipient rules unresolved.
- **Layout/content:** chronological notification list, read/unread presentation if approved, event type/message/time, related entity link; header notification indicator.
- **Actions:** open related record; mark read if that behavior is approved.
- **Validation/data:** Notifications plus optional company/lead/task/campaign references; Socket.IO real-time delivery complements persisted records.
- **Related screens:** Company Details, Leads, Tasks, Campaign Details.
- **States:** loading; no notifications; retrieval/delivery errors; success on read-state changes if implemented; unauthorized access to another user's notifications.

### 6.12 User Management

- **Purpose/users:** Admin manages user accounts and roles; Sales Manager manages representatives as specified, but does not automatically receive all Admin functions.
- **Layout/content:** user list, role, active state if implemented, account profile fields; search/filter as useful.
- **Actions:** Admin create/update/delete accounts and assign roles. Sales Manager's exact representative-management actions are unresolved beyond manage representatives and assign companies/leads.
- **Validation/data:** Users and four role values; protect password information; display no password or hash.
- **Related screens:** Register, Profile, assignment controls in Companies and Leads.
- **States:** loading; no users/no results; validation or server errors; account-save success; unauthorized access/action.

### 6.13 Profile

- **Purpose/users:** each signed-in user views/updates their own profile and changes password, as required by authentication/user management.
- **Layout/content:** profile fields and password-change form; role shown read-only unless an authorized role-management flow applies.
- **Actions:** save profile; change password; sign out through the user menu.
- **Validation/data:** current user profile; validate required fields and password change inputs. Exact password policy and editable profile fields are unresolved.
- **Related screens:** User Management, Login.
- **States:** loading profile; missing profile/error; field/password validation; update success; unauthenticated user returns to Login; unauthorized cross-user edits blocked.

## 7. Context-driven UI behavior

- **Companies and contacts:** show contacts within company context and provide a company link from contact records. A contact's company association is required by the database proposal.
- **Companies and leads:** show related opportunities and statuses on Company Details; show the company on each lead. Enforce same-company consistency when a lead has a contact.
- **Leads and representatives:** display assignee and status for authorized users. Team and multiple-assignee rules remain unresolved.
- **Companies and activities:** show a chronological activity timeline when events are associated with a company; visitor-only events need not appear under a company until associated through the approved demonstration mechanism.
- **Activities and intent:** expose relevant event types, dates/pages, and the score breakdown as context. Assessment weights are confirmed; normalization, raw-points storage, and post-maximum presentation remain unresolved.
- **Campaigns and companies:** list the CampaignAccounts membership explicitly. Distinct targeted contacts are derived through those companies; distinguish that audience count from contacted contacts and attributed campaign outcomes.
- **Tasks and entities:** show the lead/company association and assignee. `Leads.followUpAt` is only a date/reminder; it is not a Task and must not create one automatically. Task stored status and effective Overdue display follow the pending proposal.
- **Notifications and triggering events:** show the associated company/lead/task/campaign when references exist. Do not invent recipient or attribution rules where unspecified.

## 8. Reusable UI components

These are planning-level proposals; no component is implemented here.

| Component | Reuse and behavior |
|---|---|
| Application layout, sidebar, header, user menu | Shared authenticated shell; role-aware navigation remains subject to approved access rules. |
| Data table/list | Companies, Contacts, Leads, Campaigns, Tasks, User Management; supports loading, empty/error states, pagination, accessible sorting where required. |
| Search and filter controls | Company search/filter requirements; reusable controlled filters for other lists only where useful. Debounce search where appropriate per assessment. |
| Status and intent indicators | Consistent company status, lead/campaign/task statuses, and intent classifications; always include text, not color alone. |
| Forms and validation messages | Shared field labels, required indicators, inline errors, server error summary, pending state. |
| Confirmation dialog | Destructive delete/archive and consequential reassignment; only expose actions authorized for the user. |
| Pagination | Reusable list control; server-side pagination is required for large datasets. |
| Loading and empty-state patterns | Reuse across cards, tables, detail panels, and charts without hiding errors. |
| Notification indicator/list item | Header count/indicator and persistent notification presentation; delivery guarantees remain unresolved. |
| Dashboard metric card and chart frame | Reuse for confirmed metrics/charts; values must come from backend data, with accessible labels and empty states. |
| Activity timeline item | Company Details and related contexts; show event type, page, event time, and available company/visitor association without inventing identity. |
| Company selector | Campaign audience selection and lead/task association; display company context and avoid implying extra permissions. |

## 9. Responsive and usability requirements

**CONFIRMED REQUIREMENT:** responsive layouts, clear navigation, meaningful error messages, loading indicators, reusable UI components, validated forms, and pagination for tables; search should use debouncing where appropriate. Avoid unnecessary API requests and unnecessary React re-renders.

**DESIGN PROPOSAL:**

- **Desktop:** persistent sidebar and header; use full tables and multi-column dashboards where space allows.
- **Tablet:** allow sidebar collapse; keep primary actions reachable; reduce dashboard columns; tables may scroll horizontally or switch to a compact row layout.
- **Mobile:** use a compact menu, single-column content, stacked filters/forms, touch-friendly actions, and readable status/intent text. Keep company-to-contact/lead context and task actions accessible without requiring wide tables.
- Preserve search/filter/sort/pagination state when navigating back where practical, without creating excessive requests.
- Charts must have labels/legends and a non-color-only interpretation; responsive charts should not obscure values.
- Use confirmation for destructive actions and accessible keyboard focus/labels for dialogs and controls.

Exact breakpoints, visual theme, chart library, table implementation, and navigation pattern are **UNRESOLVED — OWNER DECISION REQUIRED** or later UI-design choices. The assessment names React, React Router, CSS, and alternative component/chart tools but does not select a design system or visual style.

## 10. UI-to-data relationship overview

| Screen/workflow | Main data required | Context and qualification |
|---|---|---|
| Login/Register/Profile/User Management | Users | Role values confirmed; session, registration availability, profile fields, and detailed permissions unresolved. |
| Dashboard | Companies, Contacts, Leads, Campaigns, CampaignAccounts, Activities, Tasks, Users | Assessment metrics/charts use backend/database data; visibility is role-authorized; attribution and revenue definitions unresolved. |
| Companies/Company Details | Companies, Users, Contacts, Leads, Activities, CampaignAccounts, Tasks | Company links form core account context; assigned visibility and lifecycle policies unresolved. |
| Contacts | Contacts, Companies | Each contact has company context; role access and uniqueness policies unresolved. |
| Leads | Leads, Companies, Contacts, Users, Activities, Tasks | Assigned representative, company, optional contact, notes, `followUpAt`, and separate Task context. |
| Campaigns/Campaign Details | Campaigns, CampaignAccounts, Companies, Contacts, Activities, Leads | Targeted contacts are distinct contacts from selected companies; contacted contacts and outcome attribution require decisions. |
| Tasks | Tasks, Users, Companies, Leads | Assigned, due, status, completion, and optional company/lead relationships; Overdue display derives under current proposal. |
| Notifications | Notifications, Users, Companies, Leads, Tasks, Campaigns | Persisted user-specific record plus real-time delivery; recipient/context/event handling unresolved. |
| Demo ERP tracking | Activities, Companies, optionally Leads | Assessment events and visitor/company identity; no commercial-grade anonymous tracking. |

These are conceptual data dependencies, not API endpoints or finalized payload contracts.

## 11. Unresolved decisions and owner questions

- **Permissions:** which roles may access Contacts, Tasks, Notifications, Register, Profile edits, unassigned records, and each create/update/delete/archive action? What exact record-level constraints apply?
- **Navigation:** should role landing pages differ, and which dashboard cards/charts appear for each role within authorized data?
- **User lifecycle:** public registration or admin-only creation; deletion versus deactivation; editable profile fields and password policy.
- **Assignment:** multiple sales reps per company/lead, manager-team structure, and reassignment history.
- **Record lifecycle:** who may delete/archive/deactivate companies, contacts, leads, campaigns, or users; whether related activity/task/campaign history is retained; and contact/lead reassignment behavior.
- **Lead workflows:** contact requiredness, valid status transitions, conversion/reopen rules, estimated opportunity value/currency, and whether `followUpAt` has an operational relationship to Tasks. No automatic Task creation is assumed.
- **Activities and intent:** visitor/session identifiers, event ID generation and retry scope, repeated-visit meaning, activity correction, normalization method, raw points persistence, score breakdown after max, and score recalculation.
- **Tasks:** stored versus derived Overdue behavior, due-date/time-zone semantics, approaching-due threshold, and task role eligibility.
- **Campaigns:** actual contact-level targeting, contacted-contact definition/source, attribution of contacts/enquiries/leads, multi-touch handling, conversion rate, campaign target meaning/completion, campaign status transitions, and whether selected-company membership can be removed/re-added or must retain history.
- **Notifications:** recipient/permission rules, duplicate handling, read state, delivery guarantees, and Socket.IO reconnect behavior.
- **Visual design:** branding, color/type scale, precise responsive breakpoints, and chart/UI library selection.
- **Analytics access:** per-role data scope and definitions for active campaigns, conversion rate, high intent, and revenue pipeline.

## 12. Traceability to assessment requirements

| Assessment requirement | UI specification coverage |
|---|---|
| 13 required pages | Section 6.1–6.13 |
| Four roles and role-restricted access | Sections 3, 4, and 6; uncertain rules labeled unresolved |
| Authentication, user management, profile/password change | Workflows 1–2; screens 6.1, 6.2, 6.12, 6.13 |
| Company, contact, lead management | Workflows 3–6; screens 6.4–6.7 |
| Demonstration website visitor activities | Workflow 7; Sections 6.5 and 7 |
| Intent score and classification | Workflow 8; Sections 6.4, 6.5, and 7 |
| Campaign targeting and performance | Workflow 9; screens 6.8–6.9; Sections 7 and 10 |
| Tasks and notifications | Workflows 10–11; screens 6.10–6.11 |
| Analytics metrics/charts | Workflow 12; screen 6.3 |
| Responsive, loading, error, validation, pagination, reusable components | Sections 5, 8, and 9 |
| Existing nine-collection design and unresolved decisions | Sections 1, 6, 7, 10, and 11; no schema or ER changes |

## 13. Status and handoff

This is a UI/UX planning document only and references the TASK 02 database design proposal, which is pending project-owner approval. It preserves unresolved requirements and database decisions, which require approval before implementing affected behavior. No frontend/backend code, API contract, new collection, dependency, or implementation behavior is created or approved by this specification. TASK 03 remains awaiting project-owner review; frontend implementation is out of scope.
