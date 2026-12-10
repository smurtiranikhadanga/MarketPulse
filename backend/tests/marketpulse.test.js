import assert from 'node:assert/strict'
import http from 'node:http'
import { after, before, beforeEach, test } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { io as ioClient } from 'socket.io-client'
import request from 'supertest'
import { app } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/db.js'
import { env } from '../src/config/env.js'
import {
  Activity,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  Notification,
  Task,
  User,
} from '../src/models/index.js'
import { closeSocketServer, initSocketServer } from '../src/sockets/socketServer.js'

let mongoServer
let httpServer
let baseUrl

function extractCsrfFromSetCookie(setCookieHeaders = []) {
  for (const cookie of setCookieHeaders) {
    if (cookie.startsWith(`${env.csrfCookieName}=`)) {
      return cookie.split(';')[0].split('=')[1]
    }
  }
  return ''
}

async function createSeededUser({ name, email, password = 'Password123!', role, isActive = true, managerId = null }) {
  const passwordHash = await bcrypt.hash(password, 10)
  return User.create({ name, email, passwordHash, role, isActive, managerId })
}

async function signInAgent(email, password = 'Password123!') {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ email, password })
  assert.equal(res.status, 200)
  const csrf = extractCsrfFromSetCookie(res.headers['set-cookie'])
  return { agent, csrf, user: res.body.data.user, cookies: res.headers['set-cookie'] }
}

before(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())

  httpServer = http.createServer(app)
  initSocketServer(httpServer)
  await new Promise((resolve) => httpServer.listen(0, resolve))
  const address = httpServer.address()
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  closeSocketServer()
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve))
  }
  await disconnectDatabase()
  if (mongoServer) {
    await mongoServer.stop()
  }
})

beforeEach(async () => {
  app.set('googleTokenVerifier', undefined)
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Contact.deleteMany({}),
    Lead.deleteMany({}),
    Activity.deleteMany({}),
    Campaign.deleteMany({}),
    CampaignAccount.deleteMany({}),
    Task.deleteMany({}),
    Notification.deleteMany({}),
  ])
})

test('Auth: registration enforces Sales Representative role, login sets HttpOnly & CSRF cookies, CSRF blocks missing header, and logout invalidates session', async () => {
  const regAgent = request.agent(app)
  const regRes = await regAgent.post('/api/auth/register').send({
    name: 'Priya Shah',
    email: 'priya@jewel.test',
    password: 'StrongPassword123',
    role: 'Admin', // attempted escalation must be ignored
  })

  assert.equal(regRes.status, 201)
  assert.equal(regRes.body.data.user.role, 'Sales Representative')
  assert.equal(regRes.body.data.user.passwordHash, undefined)

  const cookies = regRes.headers['set-cookie'] || []
  assert.ok(cookies.some((c) => c.startsWith(`${env.sessionCookieName}=`) && c.includes('HttpOnly')))
  const csrf = extractCsrfFromSetCookie(cookies)
  assert.ok(csrf)

  // Missing CSRF header on authenticated mutation is rejected
  const blockedProfile = await regAgent.patch('/api/auth/me').send({ name: 'Priya Updated' })
  assert.equal(blockedProfile.status, 403)

  // Valid CSRF header succeeds
  const okProfile = await regAgent
    .patch('/api/auth/me')
    .set('X-CSRF-Token', csrf)
    .send({ name: 'Priya Updated' })
  assert.equal(okProfile.status, 200)
  assert.equal(okProfile.body.data.user.name, 'Priya Updated')

  // Logout invalidates tokenVersion and clears cookie
  const logoutRes = await regAgent.post('/api/auth/logout').set('X-CSRF-Token', csrf)
  assert.equal(logoutRes.status, 200)

  const meAfterLogout = await regAgent.get('/api/auth/me')
  assert.equal(meAfterLogout.status, 401)
})

test('Google OAuth 2.0 / OIDC verifies token server-side, creates Sales Rep for new users, and rejects unverified emails', async () => {
  app.set('googleTokenVerifier', async (token) => {
    if (token === 'valid-google-token') {
      return {
        sub: 'google-sub-101',
        email: 'ananya@gems.test',
        email_verified: true,
        name: 'Ananya Verma',
        picture: 'https://example.test/avatar.png',
      }
    }
    if (token === 'unverified-google-token') {
      return { sub: 'google-sub-102', email: 'unverified@gems.test', email_verified: false }
    }
    throw new Error('Invalid token')
  })

  const badRes = await request(app).post('/api/auth/google').send({ credential: 'unverified-google-token' })
  assert.equal(badRes.status, 401)

  const gAgent = request.agent(app)
  const okRes = await gAgent.post('/api/auth/google').send({ credential: 'valid-google-token', role: 'Admin' })
  assert.equal(okRes.status, 200)
  assert.equal(okRes.body.data.user.role, 'Sales Representative')
  assert.equal(okRes.body.data.user.authProvider, 'google')

  const meRes = await gAgent.get('/api/auth/me')
  assert.equal(meRes.status, 200)
  assert.equal(meRes.body.data.user.email, 'ananya@gems.test')
})

test('RBAC & Scoping: Admin, Sales Manager, Sales Rep, and Marketing Manager permissions are enforced server-side', async () => {
  const admin = await createSeededUser({ name: 'Admin User', email: 'admin@mp.test', role: 'Admin' })
  const manager = await createSeededUser({ name: 'Manager User', email: 'manager@mp.test', role: 'Sales Manager' })
  const rep1 = await createSeededUser({ name: 'Rep One', email: 'rep1@mp.test', role: 'Sales Representative', managerId: manager._id })
  const rep2 = await createSeededUser({ name: 'Rep Two', email: 'rep2@mp.test', role: 'Sales Representative', managerId: manager._id })
  const marketer = await createSeededUser({ name: 'Marketing User', email: 'mkt@mp.test', role: 'Marketing Manager' })

  const { agent: adminAgent, csrf: adminCsrf } = await signInAgent(admin.email)
  const { agent: rep1Agent, csrf: rep1Csrf } = await signInAgent(rep1.email)
  const { agent: mktAgent, csrf: mktCsrf } = await signInAgent(marketer.email)
  const { agent: mgrAgent, csrf: mgrCsrf } = await signInAgent(manager.email)

  // Marketing Manager cannot create companies or access leads/tasks
  const mktCreateCo = await mktAgent
    .post('/api/companies')
    .set('X-CSRF-Token', mktCsrf)
    .send({ companyName: 'Blocked Co' })
  assert.equal(mktCreateCo.status, 403)

  const mktLeads = await mktAgent.get('/api/leads')
  assert.equal(mktLeads.status, 403)

  // Manager creates two companies assigned to rep1 and rep2
  const co1Res = await mgrAgent
    .post('/api/companies')
    .set('X-CSRF-Token', mgrCsrf)
    .send({ companyName: 'Aura Jewels Pvt Ltd', industry: 'Jewellery', location: 'Mumbai', companySize: 'Large', assignedSalesRepId: rep1._id })
  assert.equal(co1Res.status, 201)

  const co2Res = await mgrAgent
    .post('/api/companies')
    .set('X-CSRF-Token', mgrCsrf)
    .send({ companyName: 'Kundan Exports', industry: 'Jewellery', location: 'Jaipur', companySize: 'Medium', assignedSalesRepId: rep2._id })
  assert.equal(co2Res.status, 201)

  // Duplicate company name rejected with 409
  const dupCo = await adminAgent
    .post('/api/companies')
    .set('X-CSRF-Token', adminCsrf)
    .send({ companyName: '  aura jewels pvt ltd  ' })
  assert.equal(dupCo.status, 409)

  // Sales Rep 1 sees only assigned company
  const rep1Companies = await rep1Agent.get('/api/companies')
  assert.equal(rep1Companies.status, 200)
  assert.equal(rep1Companies.body.data.companies.length, 1)
  assert.equal(rep1Companies.body.data.companies[0].companyName, 'Aura Jewels Pvt Ltd')

  // Sales Rep 1 cannot access Rep 2 company details
  const forbiddenCo = await rep1Agent.get(`/api/companies/${co2Res.body.data.company._id}`)
  assert.equal(forbiddenCo.status, 403)

  // Sales Rep 1 cannot create users
  const repCreateUser = await rep1Agent
    .post('/api/users')
    .set('X-CSRF-Token', rep1Csrf)
    .send({ name: 'X', email: 'x@mp.test', password: 'Password123!', role: 'Admin' })
  assert.equal(repCreateUser.status, 403)
})

test('Buying Intent, Activity Deduplication, 24h Repeat Window, and Real-Time User-Scoped Socket.IO Notifications', async () => {
  const admin = await createSeededUser({ name: 'Admin', email: 'admin2@mp.test', role: 'Admin' })
  const rep = await createSeededUser({ name: 'Rep', email: 'rep@mp.test', role: 'Sales Representative' })
  const outsider = await createSeededUser({ name: 'Outsider', email: 'outsider@mp.test', role: 'Marketing Manager' })

  const company = await Company.create({
    companyName: 'Solitaire Craft',
    industry: 'Jewellery',
    assignedSalesRepId: rep._id,
  })

  const { cookies: repCookies } = await signInAgent(rep.email)
  const { cookies: outsiderCookies } = await signInAgent(outsider.email)

  const repSocket = ioClient(baseUrl, {
    extraHeaders: { cookie: repCookies.join('; ') },
    transports: ['websocket'],
  })
  const outsiderSocket = ioClient(baseUrl, {
    extraHeaders: { cookie: outsiderCookies.join('; ') },
    transports: ['websocket'],
  })

  await Promise.all([
    new Promise((resolve) => repSocket.on('connect', resolve)),
    new Promise((resolve) => outsiderSocket.on('connect', resolve)),
  ])

  const repNotifications = []
  const outsiderNotifications = []
  repSocket.on('notification:new', (payload) => repNotifications.push(payload))
  outsiderSocket.on('notification:new', (payload) => outsiderNotifications.push(payload))

  // Demo ERP tracking endpoint with tracking key
  const track = (body) =>
    request(app)
      .post('/api/activities/track')
      .set('X-Demo-Tracking-Key', env.demoTrackingKey)
      .send(body)

  // +5 Homepage
  const r1 = await track({
    companyId: company._id,
    eventType: 'Homepage Visit',
    visitedPage: '/',
    sessionId: 'sess-1',
    sourceEventId: 'evt-1',
  })
  assert.equal(r1.status, 201)
  assert.equal(r1.body.data.intentSummary.intentScore, 5)

  // Retry with same sourceEventId -> deduplicated, score remains 5
  const r1Retry = await track({
    companyId: company._id,
    eventType: 'Homepage Visit',
    visitedPage: '/',
    sessionId: 'sess-1',
    sourceEventId: 'evt-1',
  })
  assert.equal(r1Retry.status, 200)
  assert.equal(r1Retry.body.data.deduplicated, true)

  // +10 Repeated Visit
  const r2 = await track({
    companyId: company._id,
    eventType: 'Repeated Visit',
    visitedPage: '/product',
    sessionId: 'sess-2',
    sourceEventId: 'evt-2',
  })
  assert.equal(r2.status, 201)
  assert.equal(r2.body.data.intentSummary.intentScore, 15)

  // Second Repeated Visit within 24h -> suppressed (0 points)
  const r2Within24h = await track({
    companyId: company._id,
    eventType: 'Repeated Visit',
    visitedPage: '/pricing',
    sessionId: 'sess-3',
    sourceEventId: 'evt-3',
  })
  assert.equal(r2Within24h.status, 201)
  assert.equal(r2Within24h.body.data.repeatWindowSuppressed, true)
  assert.equal(r2Within24h.body.data.intentSummary.intentScore, 15)

  // +20 Pricing, +15 Brochure, +30 Contact Form -> total 80 (High Intent!)
  await track({ companyId: company._id, eventType: 'Pricing Page Visit', visitedPage: '/pricing', sessionId: 's4', sourceEventId: 'e4' })
  await track({ companyId: company._id, eventType: 'Brochure Download', visitedPage: '/brochure.pdf', sessionId: 's5', sourceEventId: 'e5' })
  const rHigh = await track({
    companyId: company._id,
    eventType: 'Contact Form Submission',
    visitedPage: '/contact',
    sessionId: 's6',
    sourceEventId: 'e6',
    createLead: true,
    metadata: { message: 'Interested in Jewellery ERP' },
  })

  assert.equal(rHigh.status, 201)
  assert.equal(rHigh.body.data.intentSummary.rawPoints, 80)
  assert.equal(rHigh.body.data.intentSummary.intentScore, 80)
  assert.equal(rHigh.body.data.intentSummary.intentClassification, 'High Intent')
  assert.ok(rHigh.body.data.leadCreated)

  // Additional Contact Form (+30) pushes rawPoints to 110, final intentScore capped at 100
  const rCap = await track({
    companyId: company._id,
    eventType: 'Contact Form Submission',
    visitedPage: '/contact',
    sessionId: 's7',
    sourceEventId: 'e7',
  })
  assert.equal(rCap.body.data.intentSummary.rawPoints, 110)
  assert.equal(rCap.body.data.intentSummary.intentScore, 100)

  await new Promise((resolve) => setTimeout(resolve, 150))

  // Rep received HighIntentCompany socket notification; Marketing Manager (outsider) did NOT
  assert.ok(repNotifications.some((n) => n.type === 'HighIntentCompany'))
  assert.equal(outsiderNotifications.length, 0)

  // Verify admin can view persisted notification and outsider cannot mark rep's notification read
  const { agent: repAgent, csrf: repCsrf } = await signInAgent(rep.email)
  const { agent: outsiderAgent, csrf: outsiderCsrf } = await signInAgent(outsider.email)
  const { agent: adminAgent } = await signInAgent(admin.email)

  const repNotifList = await repAgent.get('/api/notifications')
  assert.equal(repNotifList.status, 200)
  assert.ok(repNotifList.body.data.unreadCount >= 1)
  const notifId = repNotifList.body.data.notifications[0]._id

  const forbiddenRead = await outsiderAgent
    .patch(`/api/notifications/${notifId}/read`)
    .set('X-CSRF-Token', outsiderCsrf)
  assert.equal(forbiddenRead.status, 403)

  const okRead = await repAgent
    .patch(`/api/notifications/${notifId}/read`)
    .set('X-CSRF-Token', repCsrf)
  assert.equal(okRead.status, 200)
  assert.ok(okRead.body.data.notification.readAt)

  const analyticsRes = await adminAgent.get('/api/analytics/dashboard')
  assert.equal(analyticsRes.status, 200)
  assert.equal(analyticsRes.body.data.metrics.highIntentAccounts.value, 1)

  repSocket.disconnect()
  outsiderSocket.disconnect()
})

test('Contacts, Leads, Campaigns, Tasks (derived Overdue), and Dashboard Analytics work end-to-end', async () => {
  const manager = await createSeededUser({ name: 'Mgr', email: 'mgr2@mp.test', role: 'Sales Manager' })
  const rep = await createSeededUser({ name: 'Rep', email: 'rep3@mp.test', role: 'Sales Representative', managerId: manager._id })
  const marketer = await createSeededUser({ name: 'Mkt', email: 'mkt2@mp.test', role: 'Marketing Manager' })

  const { agent: mgrAgent, csrf: mgrCsrf } = await signInAgent(manager.email)
  const { agent: mktAgent, csrf: mktCsrf } = await signInAgent(marketer.email)
  const { agent: repAgent, csrf: repCsrf } = await signInAgent(rep.email)

  const coRes = await mgrAgent
    .post('/api/companies')
    .set('X-CSRF-Token', mgrCsrf)
    .send({ companyName: 'Royal Gold Works', industry: 'Jewellery', location: 'Surat', assignedSalesRepId: rep._id })
  const companyId = coRes.body.data.company._id

  const contactRes = await mgrAgent
    .post('/api/contacts')
    .set('X-CSRF-Token', mgrCsrf)
    .send({ firstName: 'Rahul', lastName: 'Mehta', email: 'rahul@royalgold.test', designation: 'CEO', companyId })
  assert.equal(contactRes.status, 201)
  const contactId = contactRes.body.data.contact._id

  // Campaign creation & account targeting
  const campRes = await mktAgent
    .post('/api/campaigns')
    .set('X-CSRF-Token', mktCsrf)
    .send({
      campaignName: 'Surat ERP Outreach',
      targetIndustry: 'Jewellery',
      status: 'Active',
      targetMetric: 'convertedLeads',
      targetValue: 1,
    })
  assert.equal(campRes.status, 201)
  const campaignId = campRes.body.data.campaign._id

  const addAcctRes = await mktAgent
    .post(`/api/campaigns/${campaignId}/accounts`)
    .set('X-CSRF-Token', mktCsrf)
    .send({ matchCriteria: true })
  assert.equal(addAcctRes.status, 201)
  assert.equal(addAcctRes.body.data.metrics.targetedCompanies, 1)
  assert.equal(addAcctRes.body.data.metrics.targetedContacts, 1)

  // Lead creation + duplicate open lead prevention + conversion
  const leadRes = await mgrAgent
    .post('/api/leads')
    .set('X-CSRF-Token', mgrCsrf)
    .send({ companyId, contactId, assignedToUserId: rep._id, campaignId, estimatedValue: 25000 })
  assert.equal(leadRes.status, 201)
  const leadId = leadRes.body.data.lead._id

  const dupLead = await mgrAgent
    .post('/api/leads')
    .set('X-CSRF-Token', mgrCsrf)
    .send({ companyId, contactId })
  assert.equal(dupLead.status, 409)

  // Invalid status rejected
  const badStatus = await repAgent
    .put(`/api/leads/${leadId}`)
    .set('X-CSRF-Token', repCsrf)
    .send({ status: 'ClosedWon' })
  assert.equal(badStatus.status, 400)

  const convertLead = await repAgent
    .put(`/api/leads/${leadId}`)
    .set('X-CSRF-Token', repCsrf)
    .send({ status: 'Converted', note: 'Signed ERP contract' })
  assert.equal(convertLead.status, 200)
  assert.equal(convertLead.body.data.lead.status, 'Converted')
  assert.ok(convertLead.body.data.lead.convertedAt)

  // Task with past due date derives displayStatus = Overdue while Completed stays Completed
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const taskRes = await mgrAgent
    .post('/api/tasks')
    .set('X-CSRF-Token', mgrCsrf)
    .send({ title: 'Follow up onboarding', assignedToUserId: rep._id, companyId, leadId, dueAt: pastDate })
  assert.equal(taskRes.status, 201)
  assert.equal(taskRes.body.data.task.status, 'Pending')
  assert.equal(taskRes.body.data.task.displayStatus, 'Overdue')

  const completeTask = await repAgent
    .patch(`/api/tasks/${taskRes.body.data.task._id}`)
    .set('X-CSRF-Token', repCsrf)
    .send({ status: 'Completed' })
  assert.equal(completeTask.status, 200)
  assert.equal(completeTask.body.data.task.displayStatus, 'Completed')

  // Campaign details reflect converted lead
  const campDetails = await mktAgent.get(`/api/campaigns/${campaignId}`)
  assert.equal(campDetails.status, 200)
  assert.equal(campDetails.body.data.metrics.convertedLeads, 1)
  assert.equal(campDetails.body.data.metrics.conversionRate, 100)

  // Dashboard analytics reflect real DB metrics
  const dashRes = await mgrAgent.get('/api/analytics/dashboard')
  assert.equal(dashRes.status, 200)
  assert.equal(dashRes.body.data.metrics.totalCompanies.value, 1)
  assert.equal(dashRes.body.data.metrics.totalContacts.value, 1)
  assert.equal(dashRes.body.data.metrics.totalLeads.value, 1)
  assert.equal(dashRes.body.data.metrics.convertedLeads.value, 1)
  assert.equal(dashRes.body.data.metrics.conversionRate.value, 100)
})
