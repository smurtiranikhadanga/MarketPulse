# MarketPulse

MarketPulse is an educational B2B sales and marketing intelligence platform inspired by account-based marketing concepts. It helps a business organize potential customer companies, understand engagement, prioritize opportunities, and coordinate sales and marketing work. It is not a generic CRM or a replica of Demandbase.

## Required functionality

The assessment requires eight modules:

1. Authentication and user management
2. Company and account management
3. Contact and lead management
4. Website activity and visitor tracking
5. Buying intent scoring
6. Marketing campaign management
7. Analytics dashboard
8. Task management and notifications

The required roles are Admin, Sales Manager, Sales Representative, and Marketing Manager. The database must include nine collections: Users, Companies, Contacts, Leads, Activities, Campaigns, CampaignAccounts, Tasks, and Notifications. See [`PROJECT_DOCUMENTATION.md`](PROJECT_DOCUMENTATION.md) for the full assessment requirements.

## Technology

The required application stack is MERN: MongoDB, Express.js, React.js, and Node.js, using JavaScript. The assessment also specifies Mongoose, REST APIs, JWT authentication, bcrypt password hashing, React Router, and Socket.IO notifications. Some tools are alternatives (such as Tailwind CSS or Bootstrap, Axios or Fetch, and Recharts or Chart.js); no alternative or version is selected in this overview. See [`ARCHITECTURE.md`](ARCHITECTURE.md) for confirmed requirements, proposals, and open decisions.

AI account summaries, an AI sales assistant, natural-language search, advanced intent scoring, and an AI campaign generator are optional extensions after the core application. They are not mandatory functionality.

## Repository status

The repository contains the project documentation and frontend/backend directories. Application implementation status has not been established by the documentation reconciliation task; do not assume that any required feature is implemented. Review the repository and verify behavior before describing implementation status.

## Project context

[`project.md`](project.md) contains structured MarketPulse context and separate Demandbase interview-preparation context. Demandbase is project inspiration and an interview-preparation target; MarketPulse requirements do not establish Demandbase's internal systems or job requirements. [`description.md`](description.md) defines the active task. Development proceeds one approved task at a time, with project-owner review before dependent work.
