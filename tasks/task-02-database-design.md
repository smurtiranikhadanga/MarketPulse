<!-- 
# ACTIVE TASK — TASK 02: Database Schema Design and ER Diagram

## 1. Task Information

- Project: MarketPulse
- Task ID: TASK 02
- Task Name: Database Schema Design and ER Diagram
- Task Type: Database architecture and documentation
- Status: Approved for design proposal
- Prerequisite: TASK 01 approved

## 2. Objective

Design a complete MongoDB database structure for MarketPulse using the original assessment requirements.

The design must represent the relationships among companies, contacts, leads, activities, campaigns, users, tasks, and notifications.

The objective is to produce a technically sound, understandable, maintainable database design that supports the required business workflows.

This task produces a proposal for project-owner review. It does not authorize database implementation.

## 3. Authoritative Sources

Read and follow:

1. PROJECT_DOCUMENTATION.md
2. AGENTS.md
3. description.md
4. project.md
5. ARCHITECTURE.md
6. README.md

Treat PROJECT_DOCUMENTATION.md as the authoritative source for confirmed assessment requirements.

Distinguish:

- CONFIRMED REQUIREMENT: Explicitly required by the assessment.
- DESIGN PROPOSAL: Suggested database structure or technical decision.
- RECOMMENDATION: A proposed choice with technical justification.
- UNRESOLVED: A business rule or decision not specified by the assessment.
- OWNER APPROVAL REQUIRED: A decision that must not be finalized by the agent.

## 4. Required Collections

Design all nine collections specified by the assessment:

1. Users
2. Companies
3. Contacts
4. Leads
5. Activities
6. Campaigns
7. CampaignAccounts
8. Tasks
9. Notifications

Do not silently remove, merge, or rename assessment-required collections.

If a technical alternative is worth considering, document it separately without replacing the required collection in the proposed baseline.

## 5. Scope of Database Design

### A. Collection responsibilities

For every collection, document:

- Purpose.
- Business responsibility.
- Main fields.
- Field data types.
- Required and optional fields.
- Validation rules.
- References to other collections.
- Timestamp requirements.
- Important constraints.

Use the original assessment's field requirements wherever specified.

Do not invent business fields without identifying them as design proposals.

### B. Users

Represent the four required roles:

- Admin
- Sales Manager
- Sales Representative
- Marketing Manager

Design the user information needed for authentication, role identification, account management, and record ownership.

Consider the assessment's JWT authentication and bcrypt password-hashing requirements.

Never propose storing plaintext passwords.

### C. Companies

Include the company information required by the assessment:

- Company Name
- Website
- Industry
- Location
- Employee Count
- Annual Revenue
- Company Size
- Status
- Intent Score
- Created At

Consider the assessment's search, filtering, sorting, and pagination requirements when proposing indexes.

### D. Contacts

Include:

- First Name
- Last Name
- Email
- Phone
- Designation
- Company ID
- Created At

Represent the association between contacts and companies.

### E. Leads

Support:

- Company association.
- Contact association.
- Sales representative assignment.
- Lead status.
- Notes.
- Follow-up scheduling.
- Lead conversion tracking.

Preserve the required statuses:

New, Contacted, Qualified, Proposal, Negotiation, Converted, Lost.

Identify any additional fields needed for the assessment's revenue pipeline metric as proposals, not confirmed requirements.

### F. Activities

Include the required activity information:

- Company ID or associated visitor ID.
- Event type.
- Visited page.
- Timestamp.
- Session identifier.
- Additional event metadata where required.

Support the required event types:

- Homepage Visit
- Product Page Visit
- Pricing Page Visit
- Brochure Download
- Contact Form Submission
- Repeated Visit

Consider duplicate event prevention.

Do not invent a commercial-grade visitor identification system.

The assessment permits simulated company identities or association through a demonstration form.

Document the proposed visitor-to-company association model and any unresolved decisions.

### G. Intent scoring

Preserve the assessment's initial scoring rules:

- Homepage Visit: +5
- Product Page Visit: +10
- Pricing Page Visit: +20
- Brochure Download: +15
- Contact Form Submission: +30
- Repeated Website Visits: +10

Classification:

- 0–39: Low Intent
- 40–69: Medium Intent
- 70–100: High Intent

Maximum normalized score: 100.

The assessment requires backend calculation, company score updates, score breakdown display, and accidental duplicate event prevention.

Propose how the database stores:

- Current company intent score.
- Intent classification.
- Activity records used in scoring.
- Information needed to explain the score breakdown.

Do not invent repeat-visit windows, score decay, event uniqueness rules, or recomputation behavior.

List these as unresolved decisions and explain their database impact.

### H. Campaigns and CampaignAccounts

Support:

- Campaign name.
- Description.
- Target industry.
- Target location.
- Minimum intent score.
- Start date.
- End date.
- Status.
- Created by.

Preserve campaign statuses:

Draft, Active, Completed.

Design CampaignAccounts to represent companies associated with campaigns.

Consider the assessment's requirements for targeted companies, targeted contacts, enquiries, converted leads, and campaign performance.

Do not invent campaign conversion formulas or target-completion rules.

### I. Tasks

Support:

- Assigned user.
- Associated company or lead.
- Due date.
- Task status.
- Completion tracking.

Preserve the required statuses:

Pending, In Progress, Completed, Overdue.

Identify whether Overdue should be stored or derived. Present the trade-offs instead of silently deciding.

### J. Notifications

Support user-specific notification records.

Consider the required triggers:

- High-intent company identified.
- New lead assigned.
- Follow-up task approaching its due date.
- Lead status changed.
- Campaign reaches its target.

Consider the relationship between persistent MongoDB records and Socket.IO delivery.

Do not invent delivery guarantees or event contracts.

## 6. Relationship and ER Diagram Requirements

Identify all collection relationships.

For each relationship, document:

- Source collection.
- Target collection.
- Cardinality.
- Reference field.
- Whether the relationship is mandatory or optional.
- Reason for the relationship.
- Any unresolved ownership or lifecycle rules.

Create an ER diagram using Mermaid syntax.

The diagram must represent all nine required collections.

Do not show an assumed relationship as confirmed when the assessment does not define it.

Clearly label proposed relationships and unresolved cardinalities.

## 7. Indexing and Validation Strategy

Recommend indexes based on actual assessment workflows, including:

- Company search and filtering.
- Company intent-score sorting.
- Company ownership and assignment.
- Contact lookup by company.
- Lead lookup by company, contact, assignee, and status.
- Activity lookup by company, event type, session, and timestamp.
- Campaign lookup and CampaignAccounts relationships.
- Task lookup by assignee, due date, and status.
- Notification lookup by user and creation time.

Explain the purpose of each proposed index.

Identify candidate uniqueness constraints and their trade-offs.

Do not create unnecessary indexes.

## 8. Database Design Document

Create a dedicated root-level file:

DATABASE_DESIGN.md

It must contain:

1. Document status and source classification.
2. Database overview.
3. Collection responsibilities.
4. Field-level schema proposals for all nine collections.
5. Relationship and cardinality explanations.
6. ER diagram.
7. Validation strategy.
8. Indexing strategy.
9. Intent score persistence and activity deduplication proposal.
10. Data ownership and deletion/archive considerations.
11. Unresolved business rules.
12. Owner approval checklist.

Keep the document organized and readable.

Update ARCHITECTURE.md only if necessary to reference DATABASE_DESIGN.md and identify its status as a proposal pending owner approval.

Do not duplicate the complete database design in ARCHITECTURE.md.

## 9. Technical Constraints

- Database: MongoDB.
- ODM: Mongoose.
- Primary application architecture: MERN.
- Database design must support the required assessment workflows.
- Use MongoDB references where appropriate.
- Consider timestamps, validation, indexes, and data consistency.
- Avoid unnecessary duplication.
- Do not assume a hosting provider.
- Do not introduce additional mandatory technologies.

## 10. Strict Restrictions

This is a design-only task.

Do not:

- Write Mongoose models or application code.
- Create backend functionality.
- Connect to MongoDB.
- Install dependencies.
- Create database configurations.
- Create seed data.
- Implement APIs.
- Implement authentication.
- Implement intent scoring.
- Start frontend development.
- Claim the proposed design is approved.

Do not modify PROJECT_DOCUMENTATION.md, AGENTS.md, project.md, or README.md.

Do not stage, commit, discard, or overwrite unrelated Git work.

## 11. Expected Files

Permitted files:

- description.md
- DATABASE_DESIGN.md
- ARCHITECTURE.md (only a brief reference/status update if necessary)

All other existing project files must remain unchanged.

## 12. Acceptance Criteria

The task is complete only when:

1. All nine required collections are represented.
2. Field-level proposals are documented.
3. The four required roles are represented correctly.
4. All required lead and task statuses are preserved.
5. Company, contact, lead, campaign, activity, task, user, and notification relationships are explained.
6. The ER diagram represents all nine collections.
7. Required intent scoring rules and classifications are preserved.
8. Duplicate activity processing is addressed as a design concern.
9. Indexing and validation recommendations are justified.
10. Unresolved business rules are explicitly documented.
11. Recommendations are not presented as confirmed requirements.
12. No application implementation is performed.
13. The design is clearly marked pending project-owner approval.

## 13. Validation Requirements

Before reporting completion:

- Compare requirements against PROJECT_DOCUMENTATION.md.
- Verify all nine collections are present.
- Check that diagram relationships match the written explanations.
- Check field names and statuses for consistency.
- Verify that unresolved decisions are not presented as finalized.
- Run git diff --check.
- Inspect git status and review the actual changed files.
- Account for pre-existing untracked files.
- Do not stage or commit anything.

## 14. Completion Instructions

Provide a final report containing:

1. Task completion status.
2. Files created or modified.
3. Collection-by-collection design summary.
4. ER relationship summary.
5. Indexing strategy summary.
6. Important design recommendations.
7. Unresolved business rules.
8. Decisions requiring project-owner approval.
9. Validation results.
10. Confirmation that no application code was written.

Stop after producing the report.

Do not begin TASK 03 or any implementation without explicit project-owner approval. -->


# MARKETPULSE — TASK 02 FINAL CORRECTION

## Objective

Complete the remaining documentation clarification in TASK 02 (Database Schema Design).

The current `DATABASE_DESIGN.md` already contains the nine-collection proposal, relationships, ER diagram, indexes, intent-scoring rules, campaign metrics, and unresolved decisions.

Make only the specific correction described below. Do not redesign or rewrite the database proposal.

## 1. Strict file scope

**The only file Codex is permitted to modify is:**

`DATABASE_DESIGN.md`

Do not modify:
- `AGENTS.md`
- `ARCHITECTURE.md`
- `README.md`
- `project.md`
- `PROJECT_DOCUMENTATION.md`
- `description.md`
- Any frontend or backend files
- Any other file

Do not create additional files.

Do not stage, commit, push, reset, discard, or overwrite unrelated work.

## 2. Required correction: Lead follow-up versus Tasks

Review the existing `followUpAt` field in Section 3.4 (Leads) and the Tasks collection in Section 3.8.

Clarify the distinction explicitly:

**Leads.followUpAt**
- An optional date indicating when the next follow-up with a lead is expected.
- It represents a scheduled follow-up date or reminder.
- It is not a complete task record.
- It does not independently represent an assigned task, workflow status, or task completion.

**Tasks collection**
- Represents actual assigned and trackable work.
- A task has an assignee, due date, workflow status, and completion information.
- A task can be associated with a lead, a company, or both, subject to the existing validation rules.

**Relationship between the two**
- Both mechanisms may coexist, but their final usage and interaction require project-owner approval.
- Do not automatically create a Task whenever `followUpAt` is set.
- Do not assume that every follow-up date must have a corresponding Task.
- Do not remove either field or collection.
- Do not introduce additional fields or collections.

Update the relevant explanation in Section 3.4 and, if necessary, the related unresolved-decision entry in Section 10.

Keep the wording consistent throughout the document.

## 3. Preservation requirements

Preserve all existing approved assessment requirements and current design proposals, including:

- All nine required collections.
- All four user roles.
- Existing company, contact, lead, activity, campaign, task, and notification fields.
- All six intent-scoring weights and their classifications.
- The distinction between raw accumulated points and final intent score.
- Activity retry and stable event-ID clarification.
- All four user-facing task statuses, including Overdue.
- Derived targeted-contact calculation through CampaignAccounts.
- All existing unresolved decisions and proposal labels.
- The existing Mermaid ER diagram unless the correction makes a change strictly necessary. This correction should not require an ER diagram change.

Do not silently convert any proposal into a confirmed requirement.

## 4. Validation

After editing:

1. Read the complete updated `DATABASE_DESIGN.md`.
2. Confirm the distinction between `followUpAt` and Tasks is explicit.
3. Confirm both remain present in their respective collection designs.
4. Confirm no automatic Task creation is implied.
5. Confirm the nine collections and existing ER relationships remain unchanged.
6. Confirm all previous Task 02 corrections remain intact.
7. Run `git diff --check`.
8. Inspect Git status and verify that no other file was modified.
9. Because project files may be untracked, inspect the actual document content rather than relying exclusively on `git diff`.

## 5. Final report

Report:

- Exact file modified.
- Exact clarification made.
- Confirmation that previous corrections remain intact.
- Validation results.
- Confirmation that no other files were modified.
- Confirmation that no application code was written.
- Confirmation that nothing was staged, committed, or pushed.

**STOP AFTER THIS CORRECTION.**

Do not start TASK 03. Do not implement Mongoose schemas, connect MongoDB, create backend models, or modify application code.

TASK 02 will remain pending project-owner approval.
## Tracker reconciliation — 2026-12-09

- **Tracker status:** UNKNOWN — NEEDS CONFIRMATION.
- **History note:** This file contains Task 02 design specifications and later correction instructions. `DATABASE_DESIGN.md` remains explicitly a proposal pending review; neither proves Task 02 completion or approval.
- **Review decision:** No approval evidence for Task 02 was provided or found in the task history inspected for this reconciliation.
- **Remaining uncertainty:** Whether the task was implemented, verified, or approved requires confirmation. Do not treat the proposal as an approved schema.
