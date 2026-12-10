# Task 10 — Landing Page and Authentication Screens

## Status

**IMPLEMENTED — OWNER REVIEW PENDING.** The project owner directed implementation of the public landing page and sign-in/authentication screens, selected an httpOnly cookie session, and required the existing frontend color theme to remain consistent. Authentication is a confirmed assessment module. This task does not mark earlier owner-review-pending tasks complete.

## Scope and decisions

- Add a public landing page at `/` and public sign-in and registration pages at `/login` and `/register`.
- Move the authenticated workspace to `/app` and protect its routes using a backend-validated session.
- Registration creates only the Sales Representative role, as specified by the existing auth controller. The UI must not offer role selection.
- Use a JWT in an httpOnly, SameSite=Lax cookie. The browser must not store the JWT in localStorage, sessionStorage, or JavaScript state. Cookie Secure is enabled in production.
- Keep the existing brand purple, navy sidebar, neutrals, typography, and shared workspace design tokens.
- Add only the Express app/server/auth route wiring needed to make the existing auth controller usable, with same-origin development requests. Do not implement other business API routes in this task.
- Use backend authorization as the access control source. Frontend route guards are navigation UX and do not replace API authorization.

## Existing interfaces

- Auth controller operations: register, login, logout, get current profile, update current profile, change password.
- Frontend API base path: `/api`; Vite proxies it to the backend during local development.
- Auth routes: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`, `PATCH /api/auth/password`.
- JSON success envelope uses `{ success, message, data }`; errors use `{ success: false, message }`.

## Security and behavior

- Set and clear the auth cookie as httpOnly, SameSite=Lax, path `/api`, and Secure in production.
- Authenticate using the cookie; retain Bearer header support for existing service/client use.
- Reject cross-origin unsafe browser requests using Origin validation; configure exact-origin credentialed CORS.
- Apply rate limits to login and registration.
- On initial load, fetch the current user from the backend. Show a loading state until checked; send unauthenticated users to `/login` and preserve their intended workspace URL.
- On logout, clear the server session and return to `/`.
- Do not show fabricated account data, metrics, testimonials, or authentication-success claims.

## Expected files

- Frontend route configuration, auth provider/API client, landing/auth pages, shared workspace navigation, Vite proxy, and HTML metadata.
- Backend cookie auth helpers/middleware, Express app/server, and auth routes.
- This specification and `ARCHITECTURE.md` decision record.

## Validation

- Run the frontend production build and focused backend auth checks where available.
- Report checks actually executed. Visual/browser checks require available browser tooling.

## Implementation record

- **Implemented:** Public landing page, sign-in and registration forms, backend session check, workspace route guard, workspace moved under `/app`, and sign-out. Authentication screens use the existing brand palette and responsive typography; public registration does not expose role selection.
- **Session transport:** JWT is issued as an httpOnly, SameSite=Lax cookie at `/api` and uses Secure in production. Auth JSON responses return the user without the JWT. The frontend uses `credentials: 'include'` and does not persist session credentials in web storage. Backend accepts cookie and bearer auth; exact-origin credentialed CORS, unsafe request Origin validation, login/register rate limits, and no-store auth responses were added with auth route wiring.
- **Backend integration:** Added Express app/server and auth routes for the existing controller. Vite proxies `/api` to port 5000 for same-origin local development. Other business API routes were not wired.
- **Files created:** `frontend/src/api/auth.js`, `frontend/src/auth/AuthProvider.jsx`, `frontend/src/auth/AuthGate.jsx`, `frontend/src/pages/LandingPage.jsx`, `frontend/src/pages/AuthPage.jsx`, `backend/src/routes/authRoutes.js`, `backend/src/app.js`, `backend/src/server.js`.
- **Files modified:** `ARCHITECTURE.md`, `description.md`, `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/routes/routeConfig.jsx`, `frontend/src/layouts/AppLayout.jsx`, `frontend/src/components/Brand.jsx`, `frontend/src/components/NavLinkItem.jsx`, `frontend/src/config/navigation.js`, `frontend/src/pages/DashboardPage.jsx`, `frontend/src/pages/CompanyDetailsPage.jsx`, `frontend/src/components/companies/CompanyListComponents.jsx`, `frontend/src/components/dashboard/LeadDistributionChart.jsx`, `frontend/src/components/dashboard/LeadTrendChart.jsx`, `frontend/src/components/dashboard/LowerInsightCards.jsx`, `frontend/vite.config.js`, `backend/src/controllers/authController.js`, `backend/src/middleware/auth.js`.
- **Validation:** `npm.cmd run build` in `frontend/` passed. `node --check` passed for all backend source JavaScript files. Importing `backend/src/app.js` passed. No automated tests were run. Browser rendering, responsive behavior, form submission against a database, and cookie behavior in a real browser were not visually/integration verified.
- **Owner review:** Pending. Prior task statuses were not changed.
- **Backend audit cross-reference (2026-12-10):** Owner-Approved Decisions 1 and 2 (see [`ARCHITECTURE.md`](../ARCHITECTURE.md) and [`task-11-backend-audit-and-approved-decisions.md`](task-11-backend-audit-and-approved-decisions.md)) confirm that public registration must never assign privileged roles (`Sales Representative` only, with Admin-controlled creation for privileged roles) and backend RBAC is authoritative. Note: Socket.IO authentication in `backend/src/sockets/socketServer.js` currently reads Bearer/handshake auth tokens rather than the `/api`-scoped httpOnly cookie and requires alignment before real-time browser notifications are connected.
