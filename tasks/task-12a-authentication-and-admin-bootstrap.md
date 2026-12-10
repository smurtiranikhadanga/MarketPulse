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
