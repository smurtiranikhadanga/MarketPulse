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

describe('Task 12A — Authentication, Session Revocation & Admin Bootstrap', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create()
    await connectDatabase(mongoServer.getUri())
  })

  beforeEach(async () => {
    await User.deleteMany({})
    delete process.env.INITIAL_ADMIN_NAME
    delete process.env.INITIAL_ADMIN_EMAIL
    delete process.env.INITIAL_ADMIN_PASSWORD
  })

  after(async () => {
    await disconnectDatabase()
    if (mongoServer) {
      await mongoServer.stop()
    }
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
