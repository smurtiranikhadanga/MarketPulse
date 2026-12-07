# MarketPulse — AI Development Guidelines

These repository instructions apply to both Codex and Antigravity.

## Project identity

MarketPulse is an educational B2B sales and marketing intelligence platform inspired by account-based marketing concepts. It connects target companies, contacts, leads, engagement activities, intent, campaigns, tasks, and analytics. It is not a generic CRM or a reproduction of Demandbase's commercial product.

## Source of truth

For MarketPulse requirements, use this order:

1. `PROJECT_DOCUMENTATION.md` — original assessment and primary source for confirmed assessment requirements.
2. Explicit project-owner-approved requirements and decisions.
3. `ARCHITECTURE.md` — approved technical decisions; clearly marked proposals remain proposals.
4. `description.md` — specification for the active task.
5. `project.md` — structured project context.
6. `README.md` — project overview and repository status.
7. This file — persistent agent operating rules.

Assessment requirements must not be contradicted by AI-generated summaries. If sources conflict or a requirement is ambiguous, report it rather than silently choosing or inventing an answer.

Label information as **Confirmed requirement** (explicitly in the assessment), **Approved decision** (explicitly accepted by the owner), **Proposal** (awaiting approval), or **Unresolved** (missing or ambiguous). Keep requirements distinct from implementation status: documentation does not prove a feature is implemented.

## Responsibilities and scope

AI agents are implementation assistants. Inspect relevant project context, follow the active task, preserve useful existing work, and change only the assigned scope. Do not invent business relationships, business rules, assessment requirements, or architecture decisions. Avoid unnecessary dependencies and unrelated refactoring. The project owner makes final decisions and reviews completed tasks.

For each task, inspect the repository state before editing. Do not stage, commit, discard, or overwrite unrelated user work. Report assumptions, changed files, commands, validation results, and unresolved decisions. Stop after the assigned task and wait for project-owner review; do not proceed to a dependent task without approval.

## Context-driven implementation

Before implementing a feature, understand its business purpose, relevant entities, dependencies, inputs and outputs, effects on other modules, and relation to the wider platform. Do not treat companies, contacts, leads, campaigns, and activities as unrelated records. Do not infer unspecified relationships or rules.

## Technology and security

The assessment requires the MERN stack: MongoDB, Express.js, React.js, and Node.js. It also specifies JavaScript and technologies/features such as Mongoose, REST APIs, JWT authentication, bcrypt password hashing, React Router, and Socket.IO notifications. Use assessment-specified technologies only within their stated scope; additional libraries or architectural choices require justification and, where not specified, owner approval. Do not introduce TypeScript, microservices, unnecessary frameworks, or speculative AI services.

Never hardcode credentials or commit secrets. Validate external input, apply appropriate authorization, protect sensitive data, use secure password handling, and handle authentication tokens safely.

## Quality and verification

Prioritize correctness, maintainability, readability, security, testability, and consistency. Do not create dummy functionality or claim features or tests exist without evidence. Run only the checks relevant to the assigned task and report what was actually executed. For documentation-only work, validate the documentation and diff rather than running application tests.

## Documentation responsibilities

- `PROJECT_DOCUMENTATION.md` is the original assessment; do not modify it unless a task explicitly authorizes that change.
- `project.md` is durable, structured project and preparation context.
- `ARCHITECTURE.md` records confirmed technical constraints separately from proposals and unresolved decisions.
- `README.md` is the concise project overview, setup, usage, and status document.
- `description.md` defines only the active task.
- `AGENTS.md` defines persistent agent behavior.

Update documentation only when the active task permits it. Avoid duplicate or contradictory guidance across files.
