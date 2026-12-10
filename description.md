# MarketPulse — Task Tracker

## Project Context

MarketPulse is a MERN-based B2B account and sales intelligence platform for jewellery manufacturers, wholesalers, and retailers.

Refer to `project.md`, `ARCHITECTURE.md`, `DATABASE_DESIGN.md`, and `UI_UX_SPECIFICATION.md` for the approved project context and requirements.

## Development Rules

1. Follow `AGENTS.md` and the approved project documentation.
2. Complete one task at a time.
3. Every task must have its own detailed specification inside the `tasks/` directory.
4. Read the active task specification before implementation.
5. Do not introduce undocumented requirements or unnecessary dependencies.
6. Do not use fabricated records or metrics.
7. Preserve existing work and unrelated changes.
8. Stop after completing the assigned task and wait for project-owner review.
9. Do not commit, push, or deploy unless explicitly instructed.

## Task Status Tracker

| Task | Description | Status | Record |
|---|---|---|---|
| Task 01 | Project setup / historical title requires confirmation | UNKNOWN — NEEDS CONFIRMATION | [Task 01](tasks/task-01-project-setup.md) |
| Task 02 | Database Design | UNKNOWN — NEEDS CONFIRMATION | [Task 02](tasks/task-02-database-design.md) |
| Task 03 | UI/UX Design | UNKNOWN — NEEDS CONFIRMATION | [Task 03](tasks/task-03-ui-ux-design.md) |
| Task 04 | Frontend Foundation | COMPLETED | [Task 04](tasks/task-04-frontend-foundation.md) |
| Task 04.1 | Frontend Accessibility Improvements | COMPLETED | [Task 04.1](tasks/task-04.1-accessibility-corrections.md) |
| Task 05 | Dashboard UI | COMPLETED | [Task 05](tasks/task-05-dashboard-redesign.md) |
| Task 06 | Companies Management UI | COMPLETED — project-owner approved | [Task 06](tasks/task-06-companies-management-ui.md) |
| Task 07 | Contacts Management UI | COMPLETED — project-owner directed | [Task 07](tasks/task-07-contacts-management-ui.md) |
| Task 08 | Leads Management UI | IMPLEMENTED — OWNER REVIEW PENDING | [Task 08](tasks/task-08-leads-management-ui.md) |
| Task 09 | Buying Intent Scoring (Intent Intelligence) | IMPLEMENTED — OWNER REVIEW PENDING | [Task 09](tasks/task-09-buying-intent-scoring.md) |
| Task 10 | Landing Page and Authentication Screens | IMPLEMENTED — OWNER REVIEW PENDING | [Task 10](tasks/task-10-landing-and-auth-ui.md) |
| Task 11 | Approved Decisions and Backend Audit | AUDIT COMPLETE — OWNER REVIEW PENDING | [Task 11](tasks/task-11-backend-audit-and-approved-decisions.md) |
| Task 12A | Authentication, Admin Bootstrap & Tests | IMPLEMENTED — OWNER REVIEW PENDING | [Task 12A](tasks/task-12a-authentication-and-admin-bootstrap.md) |

Task 09's high-level identity and scope were explicitly supplied by the project owner; detailed data and presentation decisions remain documented in its specification for review. Task 10's scope and session transport were explicitly supplied by the project owner and are documented in its task specification. Task 11 records the five owner-approved baseline backend decisions and the existing backend audit.

Preserve all other existing task entries and their actual statuses. Do not invent task completion statuses.

## Active Task

**Task 12A — Authentication, Admin Bootstrap & Tests**

Specification file: [tasks/task-12a-authentication-and-admin-bootstrap.md](tasks/task-12a-authentication-and-admin-bootstrap.md)

Current stage: Implemented and verified with isolated `auth.test.js` integration tests (`npm test` passing); awaiting project-owner review before starting Task 12B. Task 08, Task 09, Task 10, and Task 11 remain pending owner review.

## Task History

Task 05, Task 06, and Task 07 completion records, approvals, and audits remain in their respective task files. Task 08, Task 09, Task 10, Task 11, and Task 12A records remain in their respective task files awaiting project-owner review. Detailed task requirements, implementation reports, verification results, and review decisions belong in their respective files under `tasks/`.

Do not accumulate completed task implementation reports in this master file.
