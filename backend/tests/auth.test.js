import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { app } = await import('../src/app.js')
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js')
const { env } = await import('../src/config/env.js')
const { ROLES } = await import('../src/constants/enums.js')
const { signAuthToken } = await import('../src/middleware/auth.js')
const { User } = await import('../src/models/User.js')
const { bootstrapInitialAdmin } = await import('../src/services/adminBootstrapService.js')

let mongoServer

function extractCookies(setCookieHeaders = []) {
  const map = new Map()
  for (const header of setCookieHeaders) {
    const [nameValue] = header.split(';')
    const eqIndex = nameValue.indexOf('=')
    if (eqIndex > 0) {
      map.set(nameValue.slice(0, eqIndex).trim(), nameValue.slice(eqIndex + 1).trim())
    }
  }
  return map
}

function formatCookieHeader(cookieMap) {
  return [...cookieMap.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
}

before(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
})

after(async () => {
  await disconnectDatabase()
  if (mongoServer) {
    await mongoServer.stop()
  }
})

describe('Task 12A — Authentication, Session Revocation & Admin Bootstrap', () => {
  beforeEach(async () => {
    app.set('googleTokenVerifier', undefined)
    await User.deleteMany({})
    delete process.env.INITIAL_ADMIN_NAME
    delete process.env.INITIAL_ADMIN_EMAIL
    delete process.env.INITIAL_ADMIN_PASSWORD
  })

  it('1. Public registration creates a Sales Representative', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Priya Shah',
        email: 'priya@example.com',
        password: 'StrongPassword123',
      })

    assert.equal(res.status, 201)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.user.role, ROLES.SALES_REPRESENTATIVE)
    assert.equal(res.body.data.user.email, 'priya@example.com')
    assert.equal(res.body.data.token, undefined)

    const saved = await User.findOne({ email: 'priya@example.com' }).lean()
    assert.equal(saved.role, ROLES.SALES_REPRESENTATIVE)
  })

  it('2. Registration ignores a supplied Admin role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Attempt Admin',
        email: 'attempt-admin@example.com',
        password: 'StrongPassword123',
        role: ROLES.ADMIN,
      })

    assert.equal(res.status, 201)
    assert.equal(res.body.data.user.role, ROLES.SALES_REPRESENTATIVE)

    const saved = await User.findOne({ email: 'attempt-admin@example.com' }).lean()
    assert.equal(saved.role, ROLES.SALES_REPRESENTATIVE)
  })

  it('3. Registration cannot create Sales Manager or Marketing Manager accounts', async () => {
    const salesManagerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Attempt Sales Manager',
        email: 'attempt-sm@example.com',
        password: 'StrongPassword123',
        role: ROLES.SALES_MANAGER,
      })

    assert.equal(salesManagerRes.status, 201)
    assert.equal(salesManagerRes.body.data.user.role, ROLES.SALES_REPRESENTATIVE)

    const marketingManagerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Attempt Marketing Manager',
        email: 'attempt-mm@example.com',
        password: 'StrongPassword123',
        role: ROLES.MARKETING_MANAGER,
      })

    assert.equal(marketingManagerRes.status, 201)
    assert.equal(marketingManagerRes.body.data.user.role, ROLES.SALES_REPRESENTATIVE)
  })

  it('4. Passwords are hashed and never returned in responses', async () => {
    const plaintext = 'SuperSecret99!'
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Hash Check',
        email: 'hash@example.com',
        password: plaintext,
      })

    assert.equal(registerRes.status, 201)
    assert.equal(registerRes.body.data.user.passwordHash, undefined)
    assert.equal(registerRes.body.data.user.password, undefined)
    assert.equal(registerRes.body.data.user.tokenVersion, undefined)
    assert.equal(JSON.stringify(registerRes.body).includes(plaintext), false)

    const dbUser = await User.findOne({ email: 'hash@example.com' }).select('+passwordHash +tokenVersion').lean()
    assert.ok(dbUser.passwordHash)
    assert.notEqual(dbUser.passwordHash, plaintext)
    assert.ok(dbUser.passwordHash.startsWith('$2'))
    assert.equal(await bcrypt.compare(plaintext, dbUser.passwordHash), true)

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'hash@example.com', password: plaintext })

    assert.equal(loginRes.status, 200)
    assert.equal(loginRes.body.data.user.passwordHash, undefined)
    assert.equal(loginRes.body.data.user.password, undefined)
    assert.equal(loginRes.body.data.user.tokenVersion, undefined)
  })

  it('5. Valid login succeeds', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Valid User',
        email: 'valid@example.com',
        password: 'ValidPassword123',
      })

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'valid@example.com',
        password: 'ValidPassword123',
      })

    assert.equal(loginRes.status, 200)
    assert.equal(loginRes.body.success, true)
    assert.equal(loginRes.body.data.user.email, 'valid@example.com')
    assert.equal(loginRes.body.data.user.role, ROLES.SALES_REPRESENTATIVE)
  })

  it('6. Invalid credentials are rejected', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Real User',
        email: 'real@example.com',
        password: 'RealPassword123',
      })

    const wrongPassRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'real@example.com', password: 'WrongPassword123' })
    assert.equal(wrongPassRes.status, 401)
    assert.equal(wrongPassRes.body.success, false)

    const unknownEmailRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'missing@example.com', password: 'RealPassword123' })
    assert.equal(unknownEmailRes.status, 401)
    assert.equal(unknownEmailRes.body.success, false)

    await User.updateOne({ email: 'real@example.com' }, { $set: { isActive: false } })
    const inactiveRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'real@example.com', password: 'RealPassword123' })
    assert.equal(inactiveRes.status, 403)
    assert.equal(inactiveRes.body.success, false)
  })

  it('7. Cookie-based authentication works', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Cookie User',
        email: 'cookie@example.com',
        password: 'CookiePassword123',
      })

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'cookie@example.com', password: 'CookiePassword123' })

    assert.equal(loginRes.status, 200)
    const setCookies = loginRes.headers['set-cookie'] || []
    const sessionHeader = setCookies.find((c) => c.startsWith(`${env.sessionCookieName}=`))
    assert.ok(sessionHeader)
    assert.match(sessionHeader, /HttpOnly/i)
    assert.match(sessionHeader, /SameSite=Lax/i)

    const cookies = extractCookies(setCookies)
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', formatCookieHeader(cookies))

    assert.equal(meRes.status, 200)
    assert.equal(meRes.body.data.user.email, 'cookie@example.com')
  })

  it('8. Bearer-token authentication works', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Bearer User',
        email: 'bearer@example.com',
        password: 'BearerPassword123',
      })

    const user = await User.findById(regRes.body.data.user._id).select('+tokenVersion')
    const bearerToken = signAuthToken(user)

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${bearerToken}`)

    assert.equal(meRes.status, 200)
    assert.equal(meRes.body.data.user.email, 'bearer@example.com')
  })

  it('9. Logout revokes the session (cookie and Bearer)', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Logout User',
        email: 'logout@example.com',
        password: 'LogoutPassword123',
      })

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'logout@example.com', password: 'LogoutPassword123' })

    const cookies = extractCookies(loginRes.headers['set-cookie'])
    const csrfToken = cookies.get(env.csrfCookieName)
    assert.ok(csrfToken)

    const userDoc = await User.findOne({ email: 'logout@example.com' }).select('+tokenVersion')
    const oldBearerToken = signAuthToken(userDoc)

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', formatCookieHeader(cookies))
      .set('X-CSRF-Token', csrfToken)

    assert.equal(logoutRes.status, 200)
    assert.equal(logoutRes.body.success, true)

    // Prior session cookie must be rejected even if manually replayed
    const replayCookieRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', formatCookieHeader(cookies))
    assert.equal(replayCookieRes.status, 401)

    // Prior Bearer token must also be rejected because tokenVersion incremented
    const replayBearerRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${oldBearerToken}`)
    assert.equal(replayBearerRes.status, 401)
  })

  it('10. A token with an outdated tokenVersion or invalid/expired signature is rejected', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Version User',
        email: 'version@example.com',
        password: 'VersionPassword123',
      })

    const user = await User.findById(regRes.body.data.user._id).select('+tokenVersion')
    const outdatedToken = signAuthToken(user)

    user.tokenVersion += 1
    await user.save()

    const outdatedRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${outdatedToken}`)
    assert.equal(outdatedRes.status, 401)

    const expiredToken = jwt.sign(
      { sub: String(user._id), role: user.role, tokenVersion: user.tokenVersion },
      env.jwtSecret,
      { expiresIn: -10 },
    )
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
    assert.equal(expiredRes.status, 401)

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-valid-jwt')
    assert.equal(invalidRes.status, 401)
  })

  it('11. Admin bootstrap creates the initial Admin from environment variables', async () => {
    process.env.INITIAL_ADMIN_NAME = 'Root Admin'
    process.env.INITIAL_ADMIN_EMAIL = 'admin@marketpulse.test'
    process.env.INITIAL_ADMIN_PASSWORD = 'AdminBootstrapPassword123!'

    const admin = await bootstrapInitialAdmin()

    assert.equal(admin.name, 'Root Admin')
    assert.equal(admin.email, 'admin@marketpulse.test')
    assert.equal(admin.role, ROLES.ADMIN)
    assert.equal(admin.isActive, true)
    assert.equal(admin.passwordHash, undefined)
    assert.equal(admin.tokenVersion, undefined)

    const dbAdmin = await User.findById(admin._id).select('+passwordHash').lean()
    assert.equal(dbAdmin.role, ROLES.ADMIN)
    assert.notEqual(dbAdmin.passwordHash, process.env.INITIAL_ADMIN_PASSWORD)
    assert.equal(await bcrypt.compare(process.env.INITIAL_ADMIN_PASSWORD, dbAdmin.passwordHash), true)

    // Initial Admin can sign in via the auth endpoint
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@marketpulse.test',
        password: process.env.INITIAL_ADMIN_PASSWORD,
      })
    assert.equal(loginRes.status, 200)
    assert.equal(loginRes.body.data.user.role, ROLES.ADMIN)
  })

  it('12. Admin bootstrap refuses to create a duplicate Admin', async () => {
    process.env.INITIAL_ADMIN_NAME = 'First Admin'
    process.env.INITIAL_ADMIN_EMAIL = 'first-admin@marketpulse.test'
    process.env.INITIAL_ADMIN_PASSWORD = 'FirstAdminPassword123!'

    await bootstrapInitialAdmin()

    process.env.INITIAL_ADMIN_NAME = 'Second Admin'
    process.env.INITIAL_ADMIN_EMAIL = 'second-admin@marketpulse.test'
    process.env.INITIAL_ADMIN_PASSWORD = 'SecondAdminPassword123!'

    await assert.rejects(
      () => bootstrapInitialAdmin(),
      (err) => err.statusCode === 409 && /already exists/i.test(err.message),
    )

    const adminCount = await User.countDocuments({ role: ROLES.ADMIN })
    assert.equal(adminCount, 1)
  })

  it('13. Missing or weak bootstrap credentials produce a safe, clear failure', async () => {
    // Missing all env vars
    await assert.rejects(
      () => bootstrapInitialAdmin(),
      (err) => err.statusCode === 400 && /INITIAL_ADMIN_NAME is required/i.test(err.message),
    )

    // Missing email
    process.env.INITIAL_ADMIN_NAME = 'Admin Name'
    await assert.rejects(
      () => bootstrapInitialAdmin(),
      (err) => err.statusCode === 400 && /INITIAL_ADMIN_EMAIL/i.test(err.message),
    )

    // Missing password
    process.env.INITIAL_ADMIN_EMAIL = 'admin@marketpulse.test'
    await assert.rejects(
      () => bootstrapInitialAdmin(),
      (err) => err.statusCode === 400 && /INITIAL_ADMIN_PASSWORD/i.test(err.message),
    )

    // Short password must fail without leaking the value
    process.env.INITIAL_ADMIN_PASSWORD = 'short'
    await assert.rejects(
      () => bootstrapInitialAdmin(),
      (err) => err.statusCode === 400
        && /INITIAL_ADMIN_PASSWORD/i.test(err.message)
        && !err.message.includes('short'),
    )

    assert.equal(await User.countDocuments({}), 0)
  })
})

describe('Task 12A.1 — Google OAuth Security, Cookie & CSRF Integration', () => {
  const originalGoogleClientId = env.googleClientId

  beforeEach(async () => {
    app.set('googleTokenVerifier', undefined)
    env.googleClientId = 'test-google-client-id.apps.googleusercontent.com'
    await User.deleteMany({})
  })

  after(() => {
    env.googleClientId = originalGoogleClientId
  })

  it('14. Successful Google authentication issues HttpOnly/SameSite/Path=/ cookies and enforces Sales Representative role', async () => {
    app.set('googleTokenVerifier', async (token) => {
      assert.equal(token, 'valid-google-id-token')
      return {
        iss: 'https://accounts.google.com',
        aud: env.googleClientId,
        exp: Math.floor(Date.now() / 1000) + 300,
        sub: 'google-sub-201',
        email: 'ananya@jewel.test',
        email_verified: true,
        name: 'Ananya Mehta',
        picture: 'https://example.test/ananya.png',
      }
    })

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-google-id-token', role: ROLES.ADMIN })

    assert.equal(res.status, 200)
    assert.equal(res.body.success, true)
    assert.equal(res.body.data.user.role, ROLES.SALES_REPRESENTATIVE)
    assert.equal(res.body.data.user.authProvider, 'google')
    assert.equal(res.body.data.token, undefined)

    const setCookies = res.headers['set-cookie'] || []
    const sessionCookieHeader = setCookies.find((c) => c.startsWith(`${env.sessionCookieName}=`))
    assert.ok(sessionCookieHeader)
    assert.match(sessionCookieHeader, /HttpOnly/i)
    assert.match(sessionCookieHeader, /SameSite=Lax/i)
    assert.match(sessionCookieHeader, /Path=\//i)

    const cookies = extractCookies(setCookies)
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', formatCookieHeader(cookies))
    assert.equal(meRes.status, 200)
    assert.equal(meRes.body.data.user.email, 'ananya@jewel.test')
  })

  it('15. Invalid, wrong-issuer, wrong-audience, and expired Google tokens are rejected', async () => {
    app.set('googleTokenVerifier', async (token) => {
      const future = Math.floor(Date.now() / 1000) + 300
      if (token === 'wrong-issuer') {
        return { iss: 'https://evil.example.com', aud: env.googleClientId, exp: future, sub: 's1', email: 'a@b.test', email_verified: true }
      }
      if (token === 'wrong-audience') {
        return { iss: 'https://accounts.google.com', aud: 'other-client-id', exp: future, sub: 's2', email: 'a@b.test', email_verified: true }
      }
      if (token === 'expired-token') {
        return { iss: 'https://accounts.google.com', aud: env.googleClientId, exp: Math.floor(Date.now() / 1000) - 60, sub: 's3', email: 'a@b.test', email_verified: true }
      }
      throw new Error('Signature verification failed')
    })

    for (const credential of ['bad-sig', 'wrong-issuer', 'wrong-audience', 'expired-token']) {
      const res = await request(app).post('/api/auth/google').send({ credential })
      assert.equal(res.status, 401, `Expected 401 for ${credential}`)
      assert.equal(res.headers['set-cookie'], undefined)
    }
  })

  it('16. Google token with unverified email is rejected', async () => {
    app.set('googleTokenVerifier', async () => ({
      iss: 'https://accounts.google.com',
      aud: env.googleClientId,
      exp: Math.floor(Date.now() / 1000) + 300,
      sub: 'google-sub-unverified',
      email: 'unverified@jewel.test',
      email_verified: false,
    }))

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'unverified-token' })

    assert.equal(res.status, 401)
    assert.equal(await User.countDocuments({}), 0)
  })

  it('17. Account linking preserves server-controlled role and blocks Google sub mismatch on duplicate email', async () => {
    const passwordHash = await bcrypt.hash('ManagerPass123!', 10)
    await User.create({
      name: 'Existing Manager',
      email: 'manager@jewel.test',
      passwordHash,
      authProvider: 'local',
      role: ROLES.SALES_MANAGER,
      isActive: true,
    })

    // First Google sign-in links verified email to existing local account without altering role
    app.set('googleTokenVerifier', async () => ({
      iss: 'https://accounts.google.com',
      aud: env.googleClientId,
      exp: Math.floor(Date.now() / 1000) + 300,
      sub: 'google-sub-manager',
      email: 'manager@jewel.test',
      email_verified: true,
    }))

    const linkRes = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'manager-token', role: ROLES.ADMIN })

    assert.equal(linkRes.status, 200)
    assert.equal(linkRes.body.data.user.role, ROLES.SALES_MANAGER)
    assert.equal(await User.countDocuments({ email: 'manager@jewel.test' }), 1)

    // Subsequent sign-in with same email but different Google sub must be rejected
    app.set('googleTokenVerifier', async () => ({
      iss: 'https://accounts.google.com',
      aud: env.googleClientId,
      exp: Math.floor(Date.now() / 1000) + 300,
      sub: 'different-google-sub',
      email: 'manager@jewel.test',
      email_verified: true,
    }))

    const mismatchRes = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'mismatch-token' })

    assert.equal(mismatchRes.status, 409)
  })

  it('18. Inactive user is rejected during Google authentication', async () => {
    await User.create({
      name: 'Disabled Rep',
      email: 'disabled@jewel.test',
      authProvider: 'google',
      googleSub: 'google-sub-disabled',
      role: ROLES.SALES_REPRESENTATIVE,
      isActive: false,
    })

    app.set('googleTokenVerifier', async () => ({
      iss: 'https://accounts.google.com',
      aud: env.googleClientId,
      exp: Math.floor(Date.now() / 1000) + 300,
      sub: 'google-sub-disabled',
      email: 'disabled@jewel.test',
      email_verified: true,
    }))

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'disabled-token' })

    assert.equal(res.status, 403)
    assert.equal(res.headers['set-cookie'], undefined)
  })

  it('19. CSRF protection rejects missing/invalid X-CSRF-Token and unverified tracking-key bypass, and logout revokes cookie session', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'CSRF Tester',
        email: 'csrf@jewel.test',
        password: 'StrongPassword123',
      })

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'csrf@jewel.test', password: 'StrongPassword123' })

    const cookies = extractCookies(loginRes.headers['set-cookie'])
    const csrfToken = cookies.get(env.csrfCookieName)
    const cookieHeader = formatCookieHeader(cookies)

    // Missing CSRF header
    const missingCsrfRes = await request(app)
      .patch('/api/auth/me')
      .set('Cookie', cookieHeader)
      .send({ name: 'Should Fail' })
    assert.equal(missingCsrfRes.status, 403)

    // Mismatched CSRF header
    const badCsrfRes = await request(app)
      .patch('/api/auth/me')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', 'invalid-csrf-token')
      .send({ name: 'Should Fail' })
    assert.equal(badCsrfRes.status, 403)

    // Invalid X-Demo-Tracking-Key must not bypass CSRF on /api/activities/track
    const forgedBypassRes = await request(app)
      .post('/api/activities/track')
      .set('Cookie', cookieHeader)
      .set('X-Demo-Tracking-Key', 'forged-key')
      .send({ eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's1', visitorId: 'v1' })
    assert.equal(forgedBypassRes.status, 403)

    // Valid CSRF token succeeds and logout revokes session
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookieHeader)
      .set('X-CSRF-Token', csrfToken)
    assert.equal(logoutRes.status, 200)

    const meAfterLogout = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookieHeader)
    assert.equal(meAfterLogout.status, 401)
  })

  it('20. Google OAuth callback validates state parameter and redirects access_denied cleanly', async () => {
    const missingStateRes = await request(app)
      .get('/api/auth/google/callback?code=auth-code&state=random')
    assert.equal(missingStateRes.status, 400)

    const deniedRes = await request(app)
      .get('/api/auth/google/callback?error=access_denied')
    assert.equal(deniedRes.status, 302)
    assert.equal(deniedRes.headers.location, `${env.clientOrigin}/login?error=google_access_denied`)
  })
})

describe('Task 12A.2 — Idempotent Logout & Google OAuth Redirect Continuity', () => {
  const originalGoogleClientId = env.googleClientId
  const originalGoogleClientSecret = env.googleClientSecret

  beforeEach(async () => {
    app.set('googleTokenVerifier', undefined)
    app.set('googleCodeExchanger', undefined)
    env.googleClientId = 'test-google-client-id.apps.googleusercontent.com'
    env.googleClientSecret = 'test-google-client-secret'
    await User.deleteMany({})
  })

  after(() => {
    env.googleClientId = originalGoogleClientId
    env.googleClientSecret = originalGoogleClientSecret
    app.set('googleCodeExchanger', undefined)
  })

  function assertSessionCookiesCleared(setCookies = []) {
    const clearedSession = setCookies.find((c) => c.startsWith(`${env.sessionCookieName}=`))
    const clearedCsrf = setCookies.find((c) => c.startsWith(`${env.csrfCookieName}=`))
    assert.ok(clearedSession, 'Expected session clear-cookie header')
    assert.match(clearedSession, new RegExp(`^${env.sessionCookieName}=;`))
    assert.match(clearedSession, /HttpOnly/i)
    assert.match(clearedSession, /SameSite=Lax/i)
    assert.match(clearedSession, /Path=\//i)
    assert.match(clearedSession, /Expires=Thu, 01 Jan 1970/i)

    assert.ok(clearedCsrf, 'Expected CSRF clear-cookie header')
    assert.match(clearedCsrf, new RegExp(`^${env.csrfCookieName}=;`))
    assert.match(clearedCsrf, /SameSite=Lax/i)
    assert.match(clearedCsrf, /Path=\//i)
  }

  it('21. Logout succeeds and clears cookies for missing, expired, revoked, and valid sessions without weakening protected routes', async () => {
    // 1) Missing session
    const missingLogout = await request(app).post('/api/auth/logout')
    assert.equal(missingLogout.status, 200)
    assert.equal(missingLogout.body.success, true)
    assertSessionCookiesCleared(missingLogout.headers['set-cookie'])

    // Protected route still requires authentication
    const missingMe = await request(app).get('/api/auth/me')
    assert.equal(missingMe.status, 401)

    // Register & login user
    await request(app).post('/api/auth/register').send({
      name: 'Session Cleaner',
      email: 'cleaner@jewel.test',
      password: 'StrongPassword123',
    })
    const userDoc = await User.findOne({ email: 'cleaner@jewel.test' }).select('+tokenVersion')

    // 2) Expired session cookie still clears cleanly on logout (with valid CSRF header)
    const expiredJwt = jwt.sign(
      { sub: String(userDoc._id), role: userDoc.role, tokenVersion: userDoc.tokenVersion },
      env.jwtSecret,
      { expiresIn: -60 },
    )
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'cleaner@jewel.test',
      password: 'StrongPassword123',
    })
    const loginCookies = extractCookies(loginRes.headers['set-cookie'])
    const csrfToken = loginCookies.get(env.csrfCookieName)

    const expiredLogout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', `${env.sessionCookieName}=${expiredJwt}; ${env.csrfCookieName}=${csrfToken}`)
      .set('X-CSRF-Token', csrfToken)
    assert.equal(expiredLogout.status, 200)
    assertSessionCookiesCleared(expiredLogout.headers['set-cookie'])

    // Protected route rejects expired token
    const expiredMe = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${env.sessionCookieName}=${expiredJwt}`)
    assert.equal(expiredMe.status, 401)

    // 3) Valid session logout increments tokenVersion and clears cookies
    const validLogout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', formatCookieHeader(loginCookies))
      .set('X-CSRF-Token', csrfToken)
    assert.equal(validLogout.status, 200)
    assertSessionCookiesCleared(validLogout.headers['set-cookie'])

    // 4) Re-calling logout with the now-revoked cookie remains idempotent and clears cookies
    const revokedLogout = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', formatCookieHeader(loginCookies))
      .set('X-CSRF-Token', csrfToken)
    assert.equal(revokedLogout.status, 200)
    assertSessionCookiesCleared(revokedLogout.headers['set-cookie'])

    // Protected route still rejects the revoked cookie
    const revokedMe = await request(app)
      .get('/api/auth/me')
      .set('Cookie', formatCookieHeader(loginCookies))
    assert.equal(revokedMe.status, 401)
  })

  it('22. Google OAuth preserves safe internal redirectTo destinations and rejects external/unsafe redirect targets', async () => {
    app.set('googleCodeExchanger', async (code) => {
      assert.equal(code, 'valid-oauth-code')
      return 'valid-oauth-id-token'
    })
    app.set('googleTokenVerifier', async () => ({
      iss: 'https://accounts.google.com',
      aud: env.googleClientId,
      exp: Math.floor(Date.now() / 1000) + 300,
      sub: 'google-sub-redirect',
      email: 'redirect@jewel.test',
      email_verified: true,
      name: 'Redirect User',
    }))

    // Valid internal path is preserved through /google/url -> /google/callback
    const startRes = await request(app)
      .get('/api/auth/google/url?redirectTo=%2Fcompanies%2F123%3Ftab%3Dactivity')
    assert.equal(startRes.status, 302)

    const startCookies = extractCookies(startRes.headers['set-cookie'])
    const state = startCookies.get('mp_oauth_state')
    assert.ok(state)
    assert.equal(decodeURIComponent(startCookies.get('mp_oauth_redirect')), '/companies/123?tab=activity')

    const callbackRes = await request(app)
      .get(`/api/auth/google/callback?code=valid-oauth-code&state=${encodeURIComponent(state)}`)
      .set('Cookie', formatCookieHeader(startCookies))

    assert.equal(callbackRes.status, 302)
    assert.equal(callbackRes.headers.location, `${env.clientOrigin}/companies/123?tab=activity`)

    const callbackCookies = extractCookies(callbackRes.headers['set-cookie'])
    assert.ok(callbackCookies.get(env.sessionCookieName))

    // External / unsafe redirect targets must fall back to /dashboard
    for (const unsafeTarget of [
      'https://evil.example.com/phish',
      '//evil.example.com',
      '/\\evil.example.com',
      'javascript:alert(1)',
    ]) {
      const unsafeStart = await request(app)
        .get(`/api/auth/google/url?redirectTo=${encodeURIComponent(unsafeTarget)}`)
      assert.equal(unsafeStart.status, 302)
      const unsafeCookies = extractCookies(unsafeStart.headers['set-cookie'])
      assert.equal(decodeURIComponent(unsafeCookies.get('mp_oauth_redirect')), '/dashboard')

      // Even if a tampered mp_oauth_redirect cookie is sent on callback, callback sanitizes to /dashboard
      const tamperedCookies = new Map(unsafeCookies)
      tamperedCookies.set('mp_oauth_redirect', encodeURIComponent(unsafeTarget))
      const unsafeCallback = await request(app)
        .get(`/api/auth/google/callback?code=valid-oauth-code&state=${encodeURIComponent(unsafeCookies.get('mp_oauth_state'))}`)
        .set('Cookie', formatCookieHeader(tamperedCookies))
      assert.equal(unsafeCallback.status, 302)
      assert.equal(unsafeCallback.headers.location, `${env.clientOrigin}/dashboard`)
    }
  })
})
