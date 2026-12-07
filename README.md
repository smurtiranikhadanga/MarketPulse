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

The required application stack is MERN: MongoDB, Express.js, React.js, and Node.js, using JavaScript. The assessment also specifies Mongoose, REST APIs, JWT authentication, bcrypt password hashing, React Router, and Socket.IO notifications. Some tools are alternatives (such as Tailwind CSS or Bootstrap, Axios or Fetch, and Recharts or Chart.js). For the Task 04 frontend foundation, the approved choices are React with JavaScript, Vite, Tailwind CSS, and React Router; Axios and Recharts remain deferred. See [`ARCHITECTURE.md`](ARCHITECTURE.md) for confirmed requirements, approved decisions, proposals, and open decisions.

AI account summaries, an AI sales assistant, natural-language search, advanced intent scoring, and an AI campaign generator are optional extensions after the core application. They are not mandatory functionality.

## Repository status

The frontend has a React/Vite foundation with Tailwind CSS, centralized React Router routes, a shared responsive layout, and role-aware navigation configuration. Product screens are route placeholders; authentication, API integration, business workflows, and backend functionality are not implemented by this foundation.

## Frontend setup

Use Node.js 20.19+ (or 22.12+) and npm. From the repository root:

```sh
cd frontend
npm install
npm run dev
```

For a production build and local preview:

```sh
npm run build
npm run preview
```

The role selector is a navigation preview only. It does not authenticate users or enforce access; backend authorization remains required.

### Frontend structure

```text
frontend/
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── components/
    │   ├── Brand.jsx
    │   ├── NavLinkItem.jsx
    │   └── NavigationPreview.jsx
    ├── config/
    │   ├── navigation.js
    │   └── roles.js
    ├── layouts/
    │   └── AppLayout.jsx
    ├── pages/
    │   ├── FoundationPage.jsx
    │   └── NotFoundPage.jsx
    ├── routes/
    │   ├── routeConfig.jsx
    │   └── router.jsx
    └── styles/
        └── index.css
```

## Project context

[`project.md`](project.md) contains structured MarketPulse context and separate Demandbase interview-preparation context. Demandbase is project inspiration and an interview-preparation target; MarketPulse requirements do not establish Demandbase's internal systems or job requirements. [`description.md`](description.md) defines the active task. Development proceeds one approved task at a time, with project-owner review before dependent work.
