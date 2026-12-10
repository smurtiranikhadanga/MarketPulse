import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { app } = await import('../src/app.js')
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js')
const { ACTIVITY_EVENT_TYPES, ROLES } = await import('../src/constants/enums.js')
const {
  Activity,
  Campaign,
  Company,
  Contact,
  Lead,
  Task,
  User,
} = await import('../src/models/index.js')

let mongoServer

async function createUser({ name, email, role, managerId = null }) {
  const passwordHash = await bcrypt.hash('Password123!', 10)
  return User.create({ name, email, passwordHash, role, managerId, isActive: true })
}

async function signIn(email) {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ email, password: 'Password123!' })
  assert.equal(res.status, 200)
  return agent
}

before(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
})

after(async () => {
  await disconnectDatabase()
  await mongoServer.stop()
})

beforeEach(async () => {
  await Promise.all([
    Activity.deleteMany({}),
    Campaign.deleteMany({}),
    Company.deleteMany({}),
    Contact.deleteMany({}),
    Lead.deleteMany({}),
    Task.deleteMany({}),
    User.deleteMany({}),
  ])
})

describe('Analytics, Reports, Activity Search & Intent Filtering Integration', () => {
  it('enforces role-scoped analytics & reports and filters companies/activities properly', async () => {
    const admin = await createUser({
      name: 'Admin Owner',
      email: 'admin@marketpulse.test',
      role: ROLES.ADMIN,
    })
    const manager = await createUser({
      name: 'Manager Maya',
      email: 'manager@marketpulse.test',
      role: ROLES.SALES_MANAGER,
    })
    const repOne = await createUser({
      name: 'Rep One',
      email: 'rep1@marketpulse.test',
      role: ROLES.SALES_REPRESENTATIVE,
      managerId: manager._id,
    })
    const repTwo = await createUser({
      name: 'Rep Two',
      email: 'rep2@marketpulse.test',
      role: ROLES.SALES_REPRESENTATIVE,
    })
    const marketing = await createUser({
      name: 'Marketing Mira',
      email: 'marketing@marketpulse.test',
      role: ROLES.MARKETING_MANAGER,
    })

    const compHigh = await Company.create({
      companyName: 'Aurelia Jewels',
      industry: 'Jewellery Retail',
      location: 'Mumbai',
      status: 'Prospect',
      annualRevenue: 2500000,
      intentScore: 85,
      intentClassification: 'High Intent',
      assignedSalesRepId: repOne._id,
    })
    const compLow = await Company.create({
      companyName: 'Boreal Metals',
      industry: 'Wholesale',
      location: 'Delhi',
      status: 'Prospect',
      annualRevenue: 900000,
      intentScore: 15,
      intentClassification: 'Low Intent',
      assignedSalesRepId: repTwo._id,
    })

    await Contact.create({
      firstName: 'Asha',
      lastName: 'Kulkarni',
      email: 'asha@aurelia.test',
      companyId: compHigh._id,
    })

    await Lead.create({
      companyId: compHigh._id,
      assignedToUserId: repOne._id,
      status: 'Qualified',
      estimatedValue: 45000,
      createdByUserId: admin._id,
    })

    await Task.create({
      title: 'Follow up with Aurelia CFO',
      assignedToUserId: repOne._id,
      companyId: compHigh._id,
      dueAt: new Date(Date.now() - 86400000),
      status: 'Pending',
      createdByUserId: repOne._id,
    })

    await Activity.create([
      {
        companyId: compHigh._id,
        visitorId: 'vis-100',
        sessionId: 'sess-100',
        eventType: ACTIVITY_EVENT_TYPES.PRICING_PAGE_VISIT,
        visitedPage: '/pricing-erp',
        pointsAwarded: 20,
      },
      {
        companyId: null,
        visitorId: 'anon-999',
        sessionId: 'sess-999',
        eventType: ACTIVITY_EVENT_TYPES.HOMEPAGE_VISIT,
        visitedPage: '/landing',
        pointsAwarded: 5,
      },
    ])

    const adminAgent = await signIn('admin@marketpulse.test')
    const managerAgent = await signIn('manager@marketpulse.test')
    const repOneAgent = await signIn('rep1@marketpulse.test')
    const marketingAgent = await signIn('marketing@marketpulse.test')

    // 1. Dashboard analytics returns activityBreakdown & taskSummary
    const adminDash = await adminAgent.get('/api/analytics/dashboard')
    assert.equal(adminDash.status, 200)
    assert.equal(adminDash.body.data.metrics.totalCompanies.value, 2)
    assert.equal(adminDash.body.data.metrics.highIntentAccounts.value, 1)
    assert.equal(adminDash.body.data.taskSummary.overdue, 1)
    assert.ok(adminDash.body.data.activityBreakdown.data.some((row) => row.eventType === ACTIVITY_EVENT_TYPES.PRICING_PAGE_VISIT))

    // 2. Reports endpoint respects RBAC (Marketing vs Sales Rep vs Admin)
    const adminReport = await adminAgent.get('/api/analytics/reports')
    assert.equal(adminReport.status, 200)
    assert.equal(adminReport.body.data.accountIntentReport.length, 2)
    assert.equal(adminReport.body.data.leadPipelineSummary.find((r) => r.status === 'Qualified').count, 1)
    assert.equal(adminReport.body.data.accountIntentReport[0].annualRevenue, 2500000)

    const repOneReport = await repOneAgent.get('/api/analytics/reports')
    assert.equal(repOneReport.status, 200)
    assert.equal(repOneReport.body.data.accountIntentReport.length, 1)
    assert.equal(repOneReport.body.data.accountIntentReport[0].companyName, 'Aurelia Jewels')

    const marketingReport = await marketingAgent.get('/api/analytics/reports')
    assert.equal(marketingReport.status, 200)
    assert.equal(marketingReport.body.data.metrics.totalContacts.value, 0)
    assert.equal(marketingReport.body.data.metrics.revenuePipeline.value, 0)
    assert.deepEqual(marketingReport.body.data.leadPipelineSummary, [])
    assert.equal(marketingReport.body.data.taskSummary, null)
    assert.equal(marketingReport.body.data.accountIntentReport[0].annualRevenue, undefined)
    assert.equal(marketingReport.body.data.accountIntentReport[0].assignedSalesRepId, undefined)

    // 3. Company intentClassification filter
    const highOnly = await adminAgent.get('/api/companies?intentClassification=High+Intent')
    assert.equal(highOnly.status, 200)
    assert.equal(highOnly.body.data.companies.length, 1)
    assert.equal(highOnly.body.data.companies[0].companyName, 'Aurelia Jewels')
    assert.notEqual(highOnly.body.data.companies[0]._id, String(compLow._id))

    // 4. Activity visitorOnly=true & search filters
    const visitorAdmin = await adminAgent.get('/api/activities?visitorOnly=true')
    assert.equal(visitorAdmin.status, 200)
    assert.equal(visitorAdmin.body.data.activities.length, 1)
    assert.equal(visitorAdmin.body.data.activities[0].visitorId, 'anon-999')

    const visitorManager = await managerAgent.get('/api/activities?visitorOnly=true')
    assert.equal(visitorManager.status, 403)

    const visitorRep = await repOneAgent.get('/api/activities?visitorOnly=true')
    assert.equal(visitorRep.status, 403)

    const searchPricing = await adminAgent.get('/api/activities?search=/pricing')
    assert.equal(searchPricing.status, 200)
    assert.equal(searchPricing.body.data.activities.length, 1)
    assert.equal(searchPricing.body.data.activities[0].visitedPage, '/pricing-erp')
  })
})
