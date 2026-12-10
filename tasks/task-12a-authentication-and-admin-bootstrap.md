# Task 12A — Authentication, Admin Bootstrap & Tests

## 1. Status

**IMPLEMENTED — OWNER REVIEW PENDING.** Task 12A completed the authentication verification, shared password utility, controlled one-time initial Admin bootstrap script/service, and automated `backend/tests/auth.test.js` test suite in an isolated in-memory MongoDB environment.

## 2. Objective and Scope

- Verify and harden the backend authentication foundation before Task 12B (broader RBAC and API wiring).
- Enforce Owner-Approved Decision 1 (public registration creates only `Sales Representative`; privileged accounts require admin-controlled creation) and the authentication requirements of Decision 2.
- Implement a safe, environment-variable-driven initial Admin bootstrap script (`bootstrap:admin`) that creates the initial Admin only when no Admin account already exists and refuses duplicate creation.
- Add automated integration tests in `backend/tests/auth.test.js`.
- Out of scope: Task 12B broad RBAC changes, frontend modifications, campaign attribution, activity repeat-visit rules, and Socket.IO changes.

## 3. Files Changed

- **Created:**
  - `backend/src/utils/password.js` — Shared bcrypt hashing (`BCRYPT_ROUNDS = 10`), password comparison, and minimum length validation (`>= 8` characters) without echoing secrets.
  - `backend/src/services/adminBootstrapService.js` — `bootstrapInitialAdmin` service reading `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD`, validating inputs, checking for existing `Admin` or email conflicts, hashing the password, and returning `user.toJSON()`.
  - `backend/src/scripts/bootstrapAdmin.js` — One-time CLI runner connecting to `MONGODB_URI`, calling `bootstrapInitialAdmin()`, logging a safe non-secret confirmation (email and ID only), disconnecting in `finally`, and setting `process.exitCode = 1` on error.
  - `backend/tests/auth.test.js` — 13 isolated `node:test` + `supertest` + `mongodb-memory-server` test cases covering registration role restriction, password hashing/omission, login, cookie and Bearer auth, logout and `tokenVersion` revocation, and Admin bootstrap success/duplicate refusal/missing-credential failures.
  - `tasks/task-12a-authentication-and-admin-bootstrap.md` — This task specification and implementation record.
- **Modified:**
  - `backend/src/controllers/authController.js` — Reuses shared `hashPassword`, `validatePasswordStrength`, and `verifyPassword` from `backend/src/utils/password.js`.
  - `backend/src/middleware/auth.js` — Validates `mongoose.isValidObjectId(decoded.sub)` before querying `User` so malformed JWT `sub` values return `401` instead of `400`.
  - `backend/src/routes/authRoutes.js` — Skips `signInLimiter` and `registrationLimiter` when `env.isTest` is `true` so isolated test runs do not hit `429` rate limits while preserving dev/production rate limiting.
  - `backend/package.json` — Added `"bootstrap:admin": "node src/scripts/bootstrapAdmin.js"`.
  - `backend/.env.example` — Documented `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD` with placeholder values only.
  - `description.md` — Added Task 12A (`IMPLEMENTED — OWNER REVIEW PENDING`) and updated Active Task/Task History without altering prior task records.

## 4. Authentication Behavior

- **Public registration (`POST /api/auth/register`):** Validates `name`, `email`, and `password` (`>= 8` chars), hashes the password with bcrypt (`10` rounds), ignores any supplied `role`, and creates the user strictly as `Sales Representative` (`isActive: true`). Returns `201` with `{ user }` (`passwordHash` and `tokenVersion` omitted via `toJSON()`), sets the `httpOnly`, `SameSite=Lax` session cookie (`env.sessionCookieName`, currently `mp_session`, `Secure` in production), and sets the CSRF token cookie (`mp_csrf`).
- **Login (`POST /api/auth/login`):** Validates email and password, verifies password against `passwordHash`, rejects deactivated users (`403`) and wrong credentials (`401`), issues a signed JWT containing `{ sub, role, tokenVersion }`, sets cookies, and returns `{ user, csrfToken }` without returning the JWT in JSON.
- **Token verification (`authenticate` / `verifyTokenAndLoadUser`):** Accepts either the `httpOnly` session cookie (`mp_session`) or `Authorization: Bearer <token>`, verifies JWT signature/expiry, validates `decoded.sub` as a MongoDB ObjectId, checks that the user exists and `isActive === true`, and confirms `decoded.tokenVersion === user.tokenVersion`.
- **Logout (`POST /api/auth/logout`):** Increments `user.tokenVersion` in MongoDB (invalidating both existing session cookies and previously issued Bearer tokens) and clears auth/CSRF cookies.

## 5. Admin Bootstrap Setup and Execution

1. Configure `backend/.env` (never commit `.env`):
   ```env
   MONGODB_URI=<your-mongodb-uri>
   INITIAL_ADMIN_NAME=<admin-display-name>
   INITIAL_ADMIN_EMAIL=<admin-email>
   INITIAL_ADMIN_PASSWORD=<strong-password-at-least-8-chars>
   ```
2. Run from `backend/`:
   ```sh
   npm run bootstrap:admin
   ```
3. Behavior:
   - Fails safely if `MONGODB_URI` or any `INITIAL_ADMIN_*` value is missing/invalid (never prints passwords).
   - Refuses creation (`409`) if any user with `role: 'Admin'` already exists or if `INITIAL_ADMIN_EMAIL` is already registered.

## 6. Tests Executed and Actual Results

- **Command:** `npm test` in `backend/` (`node --test tests/*.test.js` using `mongodb-memory-server` and `supertest`, isolated from any dev/production database).
- **Result:** `18 passed, 0 failed` (`auth.test.js`: all 13 Task 12A test cases passed; pre-existing `marketpulse.test.js`: all 5 test cases passed).
- **Syntax checks:** `node --check` passed on `bootstrapAdmin.js`, `adminBootstrapService.js`, `password.js`, `authController.js`, `authRoutes.js`, and `auth.js`.
- **CLI negative check:** Running `node src/scripts/bootstrapAdmin.js` with empty `MONGODB_URI` exited with code `1` and printed only `Admin bootstrap failed: MONGODB_URI environment variable is required to bootstrap the initial Admin.` (no secrets logged).

## 7. Known Limitations and Unresolved Decisions

- **Existing workspace cookie/CSRF/OAuth state:** Prior uncommitted repository changes in `backend/src/config/env.js`, `backend/src/middleware/csrf.js`, `backend/src/middleware/auth.js`, and `backend/src/controllers/authController.js` use session cookie name `mp_session` with `path: '/'` and `mp_csrf` CSRF protection, and include Google OAuth endpoints (`authRoutes.js`), whereas `ARCHITECTURE.md` Task 10 recorded `path: '/api'` and Task 11 noted `marketpulse_session`. Task 12A preserved this existing uncommitted auth/CSRF configuration and verified it in `auth.test.js`.
- **Pre-existing non-Task-12A routes:** Other uncommitted route modules (`userRoutes.js`, `companyRoutes.js`, etc.) and `marketpulse.test.js` already present in the working tree were preserved untouched; full RBAC and attribution audits remain for Task 12B / owner review.
- **Socket.IO cookie handshake:** Deferred out of Task 12A scope.

## 8. Task 12A.1 Security Integration Review (2026-12-10)

- **Resolved inconsistencies:**
  - `backend/src/services/googleAuthService.js`: Added explicit claim checks (`iss`, `aud`, `exp` when present alongside `google-auth-library` verification), deterministic lookup (`googleSub` then `email`), and rejection (`409`) when a verified email matches an account linked to a different `googleSub` (while preserving server-controlled roles on local-to-Google account linking).
  - `backend/src/middleware/csrf.js`: Restricted `/api/activities/track` CSRF bypass to requests carrying an exact match for `env.demoTrackingKey` rather than any arbitrary non-empty header value.
  - `backend/src/controllers/authController.js`: Cleared `mp_oauth_state` cookie with matching attributes (`httpOnly`, `sameSite`, `secure`, `path`) and redirected OAuth callback post-exchange failures cleanly to `/login?error=...`.
  - `frontend/src/api/client.js`, `frontend/src/context/AuthContext.jsx`, `frontend/src/pages/LoginPage.jsx`: Added `clearClientCsrfToken()` on logout/`401`, mapped `account_inactive` OAuth error feedback, and preserved safe internal `redirectTo` targets.
- **Verification:** `npm test` in `backend/` passed `25/25` (`20` in `auth.test.js`, `5` in `marketpulse.test.js`); `npm run build` and `node --test tests/*.test.js` (`28/28`) passed in `frontend/`.

## 9. Task 12A.2 — Authentication Cleanup and Final Verification (2026-12-10)

- **Status:** **IMPLEMENTED — OWNER REVIEW PENDING.**
- **Fixes implemented:**
  1. **Safe, idempotent logout (`POST /api/auth/logout`):**
     - Removed `authenticate` middleware from `POST /api/auth/logout` in `backend/src/routes/authRoutes.js` while keeping `csrfProtection` active for cookie-bearing requests and keeping `authenticate` unchanged on all protected endpoints.
     - Updated `logout` in `backend/src/controllers/authController.js` to extract any session/Bearer token, verify and increment `user.tokenVersion` when a valid active user is resolved, ignore expired/revoked/missing tokens safely, and always call `clearAuthCookies(res)` with matching attributes (`mp_session`: `httpOnly: true`, `sameSite: 'lax'`, `secure: env.isProduction`, `path: '/'`; `mp_csrf`: `httpOnly: false`, `sameSite: 'lax'`, `secure: env.isProduction`, `path: '/'`).
  2. **Google OAuth redirect continuity:**
     - Added `sanitizeRedirectPath` in `backend/src/controllers/authController.js` to permit only safe internal paths starting with `/` (rejecting `//`, `/\`, backslashes, CR/LF, and external origins/schemes) and fall back to `/dashboard`.
     - Updated `startGoogleOAuthRedirect` and `handleGoogleOAuthCallback` to persist and re-sanitize the internal `redirectTo` destination in `mp_oauth_redirect` (`httpOnly: true`, `sameSite: 'lax'`, `secure: env.isProduction`, `path: '/'`) alongside `mp_oauth_state` validation and account-linking protections.
     - Updated `frontend/src/components/auth/GoogleSignInButton.jsx` and `frontend/src/pages/LoginPage.jsx` to sanitize internal `redirectTo` paths and forward `?redirectTo=...` when initiating `/api/auth/google/url`.
  3. **Cookie & Socket.IO documentation alignment:**
     - Updated [`ARCHITECTURE.md`](../ARCHITECTURE.md) to match the implemented `mp_session` (`HttpOnly`, `SameSite=Lax`, `path: '/'`, `Secure` in production) and `mp_csrf` (`httpOnly: false`, `SameSite=Lax`, `path: '/'`, `Secure` in production) configuration, documenting why `path: '/'` is required so Socket.IO's `/socket.io/` handshake receives `mp_session` via `socket.handshake.headers.cookie`.
  4. **Unused legacy authentication files (preserved without deletion):**
     - Verified via workspace import scan (`Select-String`) that these four unused legacy draft files are not imported by any active application module (`main.jsx`, `routeConfig.jsx`, `AppLayout.jsx`, `LoginPage.jsx`, `RegisterPage.jsx`):
       - `frontend/src/auth/AuthProvider.jsx`
       - `frontend/src/auth/AuthGate.jsx`
       - `frontend/src/api/auth.js`
       - `frontend/src/pages/AuthPage.jsx`
     - Left untouched in the working tree per Task 12A.2 constraints.
- **Files modified in Task 12A.2:**
  - `backend/src/controllers/authController.js`
  - `backend/src/routes/authRoutes.js`
  - `backend/tests/auth.test.js`
  - `frontend/src/components/auth/GoogleSignInButton.jsx`
  - `frontend/src/pages/LoginPage.jsx`
  - `ARCHITECTURE.md`
  - `tasks/task-12a-authentication-and-admin-bootstrap.md`
  - `description.md`
- **Verification results:**
  - `cd backend; npm test` — **27 passed, 0 failed** (`auth.test.js`: 22/22 including tests 21–22 for idempotent logout and OAuth redirect sanitization; `marketpulse.test.js`: 5/5).
  - `cd frontend; npm test` — **28 passed, 0 failed**.
  - `cd frontend; npm run build` — **Passed** (`162 modules transformed`, built in `336ms`).
  - Live browser UI verification against Google OAuth servers / MongoDB Atlas was not performed here (`GOOGLE_CLIENT_ID` / `MONGODB_URI` / browser automation not connected).

## 10. Task 12A Final Verification — Initial Admin Bootstrap Audit (2026-12-10)

- **Audit result:** **COMPLETE — NO CODE CHANGES REQUIRED.**
- **Verified requirements:**
  1. Environment-variable-based script exists at `backend/src/scripts/bootstrapAdmin.js` (`"bootstrap:admin": "node src/scripts/bootstrapAdmin.js"` in `backend/package.json`), delegating to `bootstrapInitialAdmin` in `backend/src/services/adminBootstrapService.js`.
  2. Required credentials (`INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`, plus `MONGODB_URI` in CLI entry) are validated in `readBootstrapInputs` and `bootstrapAdmin.js`.
  3. Password hashing reuses `hashPassword` / `validatePasswordStrength` from `backend/src/utils/password.js` (`BCRYPT_ROUNDS = 10`).
  4. Duplicate Admin prevention refuses creation (`409`) if any `Admin` account or `INITIAL_ADMIN_EMAIL` already exists.
  5. Secrets are never logged (`bootstrapAdmin.js` prints only `admin.email` and `admin._id`, `validatePasswordStrength` omits password values, and `admin.toJSON()` strips `passwordHash` and `tokenVersion`).
  6. Placeholder variables (`INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`) are documented in `backend/.env.example`. *(Note: `README.md` line 66 still references `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` and was left untouched per Task 12A Final Verification's no-unrelated-changes constraint.)*
  7. `backend/tests/auth.test.js` covers successful bootstrap (`11. Admin bootstrap creates the initial Admin from environment variables`), duplicate refusal (`12. Admin bootstrap refuses to create a duplicate Admin`), and missing/weak credentials (`13. Missing or weak bootstrap credentials produce a safe, clear failure`).
  8. Uses `connectDatabase` / `disconnectDatabase` (`backend/src/config/db.js`), `env` (`backend/src/config/env.js`), `User` (`backend/src/models/User.js`), and `ROLES.ADMIN` (`backend/src/constants/enums.js`).
- **Verification executed:**
  - `cd backend; node --test tests/auth.test.js` — **22 passed, 0 failed** (`Task 12A` tests 1–13, `Task 12A.1` tests 14–20, `Task 12A.2` tests 21–22).
  - `node --check` passed on `src/scripts/bootstrapAdmin.js`, `src/services/adminBootstrapService.js`, and `src/utils/password.js`.
