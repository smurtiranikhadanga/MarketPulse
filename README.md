# MarketPulse

MarketPulse is an educational B2B sales and marketing intelligence platform inspired by account-based marketing concepts. It helps a business organize potential customer companies, understand engagement through buying intent scoring, prioritize sales leads, run targeted campaigns, manage follow-up tasks, and monitor real-time notifications. It is not a generic CRM or a replica of Demandbase.

## Implemented modules & collections

The platform implements all eight assessment modules across nine MongoDB collections (`Users`, `Companies`, `Contacts`, `Leads`, `Activities`, `Campaigns`, `CampaignAccounts`, `Tasks`, and `Notifications`):

1. **Authentication & User Management:** Public Landing Page (`/`), Google OAuth 2.0 / OpenID Connect (`POST /api/auth/google` & `/api/auth/google/url`), email/password login, Sales Representative self-registration, `HttpOnly` `SameSite=Lax` cookie sessions, CSRF protection (`X-CSRF-Token`), token-version revocation on logout/password change, Admin user provisioning, and profile/password management.
2. **Company & Account Management:** Full CRUD, duplicate-name prevention, search, industry/location/size/status filters, intent/revenue sorting, pagination, rep assignment, and detailed company profiles with linked contacts, leads, activities, and intent score breakdown.
3. **Contact Management:** Full CRUD, search, company association validation, and company-scoped email uniqueness.
4. **Lead Management:** Full CRUD, 7 assessment statuses (`New`, `Contacted`, `Qualified`, `Proposal`, `Negotiation`, `Converted`, `Lost`), contact-company consistency, rep assignment, interaction notes, follow-up dates, and duplicate open-lead prevention.
5. **Website Activity & Buying Intent Engine:** Activity tracking (`Homepage Visit` +5, `Product Page Visit` +10, `Pricing Page Visit` +20, `Brochure Download` +15, `Contact Form Submission` +30, `Repeated Visit` +10 once per 24h window), `sourceEventId` retry deduplication, dynamic raw points, 0–100 cap, Low/Medium/High bands, and a live Jewellery ERP Demonstration website (`/erp-demo`).
6. **Marketing Campaign Management:** Campaign CRUD, `CampaignAccounts` unique membership, criteria matching, derived distinct targeted contacts, attributed enquiries/leads, conversion rate, and target-reached alerts.
7. **Analytics Dashboard:** Database-backed MongoDB aggregations for KPIs, monthly lead generation, leads by status, companies by industry, high-intent accounts, campaign performance, sales rep performance, recent activities, tasks overview, notifications, and date-range filters.
8. **Tasks & Real-Time Notifications:** Task management with dynamically derived `Overdue` display status (`dueAt < now` and `status !== 'Completed'`), persisted notifications, and user-scoped Socket.IO real-time delivery.

## Technology stack

- **Frontend:** React 19, JavaScript, Vite, Tailwind CSS v4, React Router v7, Axios, Socket.IO Client
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, bcryptjs, jsonwebtoken, google-auth-library, cookie-parser, Socket.IO, Helmet, CORS, Express Rate Limit

## Local setup

Use Node.js 20.19+ (or 22.12+) and npm.

### 1. Configure environment variables

Create `backend/.env` from [`backend/.env.example`](backend/.env.example):

```sh
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/marketpulse?retryWrites=true&w=majority
JWT_SECRET=<your-long-random-secret>
JWT_EXPIRES_IN=1d
CLIENT_ORIGIN=http://localhost:5173
DEMO_TRACKING_KEY=marketpulse-demo-erp-key
GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
GOOGLE_CLIENT_SECRET=<your-google-oauth-client-secret>
GOOGLE_REDIRECT_URI=http://localhost:5000/api/auth/google/callback
```

Create `frontend/.env` from [`frontend/.env.example`](frontend/.env.example):

```sh
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_DEMO_TRACKING_KEY=marketpulse-demo-erp-key
VITE_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
```

### 2. Install dependencies

```sh
cd backend
npm install

cd ../frontend
npm install
```

### 3. Bootstrap the initial Admin account (optional, for first-time MongoDB setup)

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `backend/.env` and run:

```sh
cd backend
node src/scripts/bootstrapAdmin.js
```

### 4. Run development servers

Backend API + Socket.IO:

```sh
cd backend
npm run dev
```

Frontend Vite server:

```sh
cd frontend
npm run dev
```

Open `http://localhost:5173/`.

## Verification commands

Backend integration tests (isolated `mongodb-memory-server` database):

```sh
cd backend
npm test
```

Frontend unit tests and production build:

```sh
cd frontend
npm test
npm run build
```

## Project documentation

- [`PROJECT_DOCUMENTATION.md`](PROJECT_DOCUMENTATION.md) — original assessment specification
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — technical requirements and approved decisions
- [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) — collection design reference
- [`UI_UX_SPECIFICATION.md`](UI_UX_SPECIFICATION.md) — screen workflows and UI principles
- [`description.md`](description.md) — task tracker and active history
- [`AGENTS.md`](AGENTS.md) — repository agent guidelines
