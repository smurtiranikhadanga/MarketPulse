# ACTIVE TASK — TASK 03: UI Planning and User Workflows

## 1. Task Information

- **Project:** MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform
- **Task:** 03
- **Task Type:** UI/UX planning and workflow documentation
- **Status:** Active
- **Implementation:** Not authorized
- **Primary Objective:** Create a complete, role-aware UI/UX specification before frontend development begins.

## 2. Objective

Analyze the approved project requirements, architecture and database design to define how users will interact with MarketPulse.

Produce a practical UI/UX specification that explains:
- Which screens the application needs.
- What each screen displays.
- What actions users can perform.
- How navigation differs across the four roles.
- How the main business workflows operate.
- What data each screen requires.
- How the interface handles loading, empty, error and permission states.

The specification must describe the actual MarketPulse B2B sales and marketing workflows. Do not create a generic CRM interface.

## 3. Authoritative Context

Read these files before preparing the specification:

1. `AGENTS.md` — project-wide agent instructions.
2. `PROJECT_DOCUMENTATION.md` — original assessment requirements and authoritative source.
3. `project.md` — consolidated project context.
4. `ARCHITECTURE.md` — approved architectural direction and documented proposals.
5. `DATABASE_DESIGN.md` — Task 02 database design baseline and unresolved decisions.
6. `README.md` — repository overview.

Follow the documented source hierarchy. The original assessment is authoritative for assessment requirements. The Task 02 database design is an approved design baseline, but its unresolved decisions must remain unresolved until explicitly decided by the project owner.

## 4. Required Scope

### A. Application screen inventory

Define the purpose, intended users, key information and primary actions for every required screen:

1. Login
2. Register
3. Dashboard
4. Companies
5. Company Details
6. Contacts
7. Leads
8. Campaigns
9. Campaign Details
10. Tasks
11. Notifications
12. User Management
13. Profile

Identify any supporting screens, dialogs or reusable interface elements only when they are necessary for the documented workflows.

### B. Role-based navigation and access

Document the navigation and screen access requirements for:

- Admin
- Sales Manager
- Sales Representative
- Marketing Manager

For every role, explain:
- Which navigation sections should be visible.
- Which screens the role needs.
- What actions the role is expected to perform.
- Which actions must be restricted or require authorization.

Do not invent a detailed permission matrix where the assessment or approved documentation does not define one. Mark unresolved access rules as `UNRESOLVED — OWNER DECISION REQUIRED`.

### C. Main user workflows

Document clear, numbered workflows for the following:

1. User login and role-based landing/navigation.
2. Admin creates and manages users.
3. Admin or authorized user creates and manages company accounts.
4. Contacts are associated with companies.
5. Sales Manager assigns companies or leads to sales representatives.
6. Sales Representative manages leads, records interactions and schedules follow-ups.
7. Demo ERP website records visitor activities.
8. Company intent score and classification are reflected in the interface.
9. Marketing Manager creates a campaign and selects target companies.
10. Users create, update and complete tasks.
11. High-intent activity and other required events generate notifications.
12. Managers review analytics and performance.

For every workflow, identify the initiating role, starting screen, main steps, relevant data, expected result and any permission dependency.

### D. Screen-level specifications

For each screen, document:

- Screen name and purpose.
- Intended roles.
- Main layout sections.
- Information to display.
- Tables, cards, forms, filters, search, sorting or charts required.
- Primary and secondary actions.
- Validation requirements.
- Relevant related screens and navigation.
- Required backend data at a conceptual level.
- Loading, empty, error, success and unauthorized states.

Do not invent API endpoints or finalize API contracts in this task.

### E. Context-driven UI behavior

Explain how the interface should communicate relationships among:

- Companies and their contacts.
- Companies and associated leads.
- Leads and assigned sales representatives.
- Companies and website activities.
- Activities and intent scores.
- Campaigns and selected companies.
- Tasks and their associated companies or leads.
- Notifications and the events that triggered them.

The interface should help users understand why a company has a particular intent classification and what related activity or business context supports it. Do not invent scoring formulas beyond the approved assessment and database documentation.

### F. Reusable UI elements

Identify reusable components at a planning level, such as:

- Application layout and sidebar.
- Header and user menu.
- Data table.
- Search and filter controls.
- Status and intent indicators.
- Forms and validation messages.
- Confirmation dialogs.
- Pagination.
- Loading and empty-state components.
- Notification indicator.
- Dashboard cards and charts.

Explain where reuse makes sense. Do not implement these components.

### G. Responsive and usability requirements

Document expected behavior for desktop, tablet and mobile layouts, including navigation, tables, forms, dashboards and important actions.

Follow the assessment's usability and performance requirements. Do not prescribe unnecessary visual effects or add features outside the project scope.

### H. UI decisions and unresolved questions

Separate findings into:

- `CONFIRMED REQUIREMENT`
- `APPROVED DECISION`
- `DESIGN PROPOSAL`
- `RECOMMENDATION`
- `UNRESOLVED — OWNER DECISION REQUIRED`

Do not silently convert a proposal into an approved decision.

In particular, do not independently decide:
- Detailed role and record-level permissions not defined by the assessment.
- Multiple-sales-representative assignment behavior.
- Unresolved company, lead or campaign business rules.
- Campaign attribution and conversion definitions.
- Intent-score recomputation or event-history behavior.
- Any additional feature not required by the assessment.

## 5. Expected Output

Create one root-level document:

`UI_UX_SPECIFICATION.md`

It must contain:
1. Document purpose and status.
2. UI design principles for MarketPulse.
3. Complete screen inventory.
4. Role-based navigation and access overview.
5. Main user workflows.
6. Detailed screen-level specifications.
7. Context-driven UI behavior.
8. Reusable component inventory.
9. Responsive and usability requirements.
10. UI-to-data relationship overview.
11. Unresolved decisions and owner questions.
12. Traceability to assessment requirements.

The document must be structured, readable and understandable without requiring the reader to inspect previous chat conversations.

## 6. Technical Constraints

- The primary architecture remains MERN.
- React is the frontend technology specified by the assessment.
- Do not introduce another frontend framework.
- Do not add dependencies.
- Do not create frontend or backend application code.
- Do not create Mongoose models or modify database design.
- Do not invent API contracts.
- Do not add optional AI features to the mandatory UI scope.
- Preserve the approved nine-collection database design as the current design baseline.
- Preserve all unresolved decisions.

## 7. Files Allowed to Change

- `description.md` — only if a correction to this active task specification is necessary.
- `UI_UX_SPECIFICATION.md` — create the required output document.

Do not modify any other existing file.

Do not overwrite existing user work. If `UI_UX_SPECIFICATION.md` already exists, inspect it and report its status before making any changes. Do not replace it blindly.

## 8. Acceptance Criteria

Task 03 can be submitted for owner review only when:

- All 13 required screens are covered.
- All four roles are represented.
- Role-based navigation and access expectations are documented without inventing permissions.
- All 12 required workflows are described.
- Each screen has a useful screen-level specification.
- Contextual relationships among the core business entities are explained.
- Reusable components are identified.
- Responsive and usability expectations are documented.
- UI data requirements are traceable to the assessment and database design.
- Proposals and unresolved decisions are clearly labelled.
- No unsupported feature or business rule is presented as confirmed.
- The document is understandable independently.
- No application code, dependencies or unrelated files were changed.

## 9. Validation Requirements

Before reporting completion:

1. Re-read the complete `UI_UX_SPECIFICATION.md`.
2. Verify coverage against the 13 required screens, four roles and 12 workflows.
3. Verify that the original assessment requirements have not been changed.
4. Verify consistency with `DATABASE_DESIGN.md`.
5. Check that unresolved decisions remain explicitly unresolved.
6. Run `git diff --check`.
7. Inspect `git status` and the actual contents of untracked files; do not rely on ordinary `git diff` alone to identify untracked-file changes.
8. Confirm that only the authorized output file was created or modified.

## 10. Strict Out-of-Scope Items

Do not:

- Initialize or implement the frontend.
- Initialize or implement the backend.
- Install npm packages.
- Create React components, pages or CSS.
- Create Express routes or controllers.
- Create Mongoose schemas or models.
- Connect MongoDB.
- Implement authentication or authorization.
- Implement APIs or business logic.
- Generate a new database design or change the nine-collection proposal.
- Start Task 04 or any later task.
- Stage, commit, push, reset, discard or clean Git changes.
- Modify unrelated documentation or existing user files.

## 11. Completion and Handoff

When finished, provide:

1. Exact files created or modified.
2. Summary of the UI/UX specification.
3. Screen, role and workflow coverage.
4. Important design proposals.
5. Unresolved owner decisions.
6. Validation and Git status results.
7. Confirmation that no application code or dependencies were added.

Stop after completing Task 03 and wait for explicit project-owner review and approval. Do not begin frontend implementation.
## Tracker reconciliation — 2026-12-09

- **Tracker status:** UNKNOWN — NEEDS CONFIRMATION.
- **History note:** This file contains a Task 03 specification directing the work to stop for project-owner review. `UI_UX_SPECIFICATION.md` labels itself a proposal pending review; neither establishes approval.
- **Review decision:** No approval evidence for Task 03 was provided or found in the task history inspected for this reconciliation.
- **Remaining uncertainty:** Implementation, verification, and owner decision require confirmation.
