import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { app } = await import('../src/app.js')
const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js')
const { env } = await import('../src/config/env.js')
const { ROLES } = await import('../src/constants/enums.js')
const {
  Activity,
  Campaign,
  CampaignAccount,
  Company,
  Contact,
  Lead,
  Notification,
  Task,
  User,
} = await import('../src/models/index.js')

let mongoServer

function extractCsrf(setCookies = []) {
  for (const header of setCookies) {
    if (header.startsWith(`${env.csrfCookieName}=`)) {
      return header.split(';')[0].split('=')[1]
    }
  }
  return ''
}

async function createUser({ name, email, role, managerId = null, isActive = true }) {
  const passwordHash = await bcrypt.hash('Password123!', 10)
  return User.create({ name, email, passwordHash, role, managerId, isActive })
}

async function signIn(email) {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ email, password: 'Password123!' })
  assert.equal(res.status, 200)
  const csrf = extractCsrf(res.headers['set-cookie'])
  return { agent, csrf, user: res.body.data.user }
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

describe('Task 12B — Centralized RBAC & Record-Level Authorization', () => {
  let admin
  let mgr1
  let mgr2
  let rep1
  let rep2
  let otherTeamRep
  let unassignedRep
  let marketer

  let adminSession
  let mgr1Session
  let mgr2Session
  let rep1Session
  let rep2Session
  let mktSession

  let coRep1
  let coRep2
  let coOtherTeam
  let coUnassigned

  beforeEach(async () => {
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

    admin = await createUser({ name: 'Admin', email: 'admin@rbac.test', role: ROLES.ADMIN })
    mgr1 = await createUser({ name: 'Manager One', email: 'mgr1@rbac.test', role: ROLES.SALES_MANAGER })
    mgr2 = await createUser({ name: 'Manager Two', email: 'mgr2@rbac.test', role: ROLES.SALES_MANAGER })
    rep1 = await createUser({ name: 'Rep One', email: 'rep1@rbac.test', role: ROLES.SALES_REPRESENTATIVE, managerId: mgr1._id })
    rep2 = await createUser({ name: 'Rep Two', email: 'rep2@rbac.test', role: ROLES.SALES_REPRESENTATIVE, managerId: mgr1._id })
    otherTeamRep = await createUser({ name: 'Rep Three', email: 'rep3@rbac.test', role: ROLES.SALES_REPRESENTATIVE, managerId: mgr2._id })
    unassignedRep = await createUser({ name: 'Unassigned Rep', email: 'rep0@rbac.test', role: ROLES.SALES_REPRESENTATIVE, managerId: null })
    marketer = await createUser({ name: 'Marketer', email: 'mkt@rbac.test', role: ROLES.MARKETING_MANAGER })

    ;[adminSession, mgr1Session, mgr2Session, rep1Session, rep2Session, mktSession] = await Promise.all([
      signIn(admin.email),
      signIn(mgr1.email),
      signIn(mgr2.email),
      signIn(rep1.email),
      signIn(rep2.email),
      signIn(marketer.email),
    ])

    ;[coRep1, coRep2, coOtherTeam, coUnassigned] = await Promise.all([
      Company.create({ companyName: 'Team1 Rep1 Gold', industry: 'Jewellery', assignedSalesRepId: rep1._id }),
      Company.create({ companyName: 'Team1 Rep2 Diamonds', industry: 'Jewellery', assignedSalesRepId: rep2._id }),
      Company.create({ companyName: 'Team2 Silver', industry: 'Jewellery', assignedSalesRepId: otherTeamRep._id }),
      Company.create({ companyName: 'Unassigned Gems', industry: 'Jewellery', assignedSalesRepId: null }),
    ])
  })

  it('1. Rejects unauthenticated direct API requests across all protected endpoints with 401', async () => {
    const endpoints = [
      ['get', '/api/users'],
      ['post', '/api/users'],
      ['get', '/api/companies'],
      ['post', '/api/companies'],
      ['get', '/api/contacts'],
      ['post', '/api/contacts'],
      ['get', '/api/leads'],
      ['post', '/api/leads'],
      ['get', '/api/activities'],
      ['post', '/api/activities/associate-visitor'],
      ['get', '/api/campaigns'],
      ['post', '/api/campaigns'],
      ['get', '/api/tasks'],
      ['post', '/api/tasks'],
      ['get', '/api/notifications'],
      ['get', '/api/analytics/dashboard'],
    ]

    for (const [method, path] of endpoints) {
      const res = await request(app)[method](path)
      assert.equal(res.status, 401, `Expected 401 for ${method.toUpperCase()} ${path}`)
    }
  })

  it('2. User Management enforces Admin-only creation/deactivation and strict Sales Manager team scoping without privilege escalation', async () => {
    // Non-admins cannot create or deactivate users
    for (const { agent, csrf } of [mgr1Session, rep1Session, mktSession]) {
      const createRes = await agent.post('/api/users').set('X-CSRF-Token', csrf).send({
        name: 'Rogue',
        email: 'rogue@rbac.test',
        password: 'Password123!',
        role: ROLES.ADMIN,
      })
      assert.equal(createRes.status, 403)

      const delRes = await agent.delete(`/api/users/${rep2._id}`).set('X-CSRF-Token', csrf)
      assert.equal(delRes.status, 403)
    }

    // Rep and Marketer cannot list users
    assert.equal((await rep1Session.agent.get('/api/users')).status, 403)
    assert.equal((await mktSession.agent.get('/api/users')).status, 403)

    // Sales Manager 1 sees only rep1 and rep2 (not otherTeamRep, unassignedRep, or Admin/Marketer)
    const mgr1List = await mgr1Session.agent.get('/api/users?role=Admin')
    assert.equal(mgr1List.status, 200)
    const mgr1UserIds = mgr1List.body.data.users.map((u) => String(u._id)).sort()
    assert.deepEqual(mgr1UserIds, [String(rep1._id), String(rep2._id)].sort())

    // Sales Manager 1 can toggle isActive on own team rep
    const okToggle = await mgr1Session.agent
      .patch(`/api/users/${rep1._id}`)
      .set('X-CSRF-Token', mgr1Session.csrf)
      .send({ isActive: false })
    assert.equal(okToggle.status, 200)
    assert.equal(okToggle.body.data.user.isActive, false)

    // Sales Manager 1 cannot escalate role or steal/reassign managerId or touch otherTeamRep/unassignedRep
    const escalateRes = await mgr1Session.agent
      .patch(`/api/users/${rep1._id}`)
      .set('X-CSRF-Token', mgr1Session.csrf)
      .send({ role: ROLES.ADMIN })
    assert.equal(escalateRes.status, 403)

    const reassignMgrRes = await mgr1Session.agent
      .patch(`/api/users/${rep1._id}`)
      .set('X-CSRF-Token', mgr1Session.csrf)
      .send({ managerId: mgr2._id })
    assert.equal(reassignMgrRes.status, 403)

    const crossTeamUserRes = await mgr1Session.agent
      .patch(`/api/users/${otherTeamRep._id}`)
      .set('X-CSRF-Token', mgr1Session.csrf)
      .send({ isActive: false })
    assert.equal(crossTeamUserRes.status, 403)

    const unassignedUserRes = await mgr1Session.agent
      .patch(`/api/users/${unassignedRep._id}`)
      .set('X-CSRF-Token', mgr1Session.csrf)
      .send({ isActive: false })
    assert.equal(unassignedUserRes.status, 403)

    // Admin can create a Marketing Manager (without managerId) and reject managerId on non-rep
    const invalidMgrId = await adminSession.agent
      .post('/api/users')
      .set('X-CSRF-Token', adminSession.csrf)
      .send({
        name: 'Bad Manager Link',
        email: 'bad-link@rbac.test',
        password: 'Password123!',
        role: ROLES.MARKETING_MANAGER,
        managerId: mgr1._id,
      })
    assert.equal(invalidMgrId.status, 400)
  })

  it('3. Companies enforce role scoping, cross-team assignment restrictions, and intentScore mass-assignment protection', async () => {
    // Admin sees all 4 companies
    const adminList = await adminSession.agent.get('/api/companies')
    assert.equal(adminList.status, 200)
    assert.equal(adminList.body.data.companies.length, 4)

    // Manager 1 sees only Team 1's 2 companies
    const mgr1List = await mgr1Session.agent.get('/api/companies')
    assert.equal(mgr1List.status, 200)
    assert.deepEqual(
      mgr1List.body.data.companies.map((c) => String(c._id)).sort(),
      [String(coRep1._id), String(coRep2._id)].sort(),
    )

    // Manager 1 gets 403 on Team 2's company or unassigned company details/update
    assert.equal((await mgr1Session.agent.get(`/api/companies/${coOtherTeam._id}`)).status, 403)
    assert.equal((await mgr1Session.agent.get(`/api/companies/${coUnassigned._id}`)).status, 403)
    assert.equal((await mgr1Session.agent.put(`/api/companies/${coOtherTeam._id}`).set('X-CSRF-Token', mgr1Session.csrf).send({ location: 'Delhi' })).status, 403)

    // Manager 1 cannot create or reassign company to Manager 2's rep or unassigned
    assert.equal((await mgr1Session.agent.post('/api/companies').set('X-CSRF-Token', mgr1Session.csrf).send({
      companyName: 'Cross Team Co',
      assignedSalesRepId: otherTeamRep._id,
    })).status, 403)
    assert.equal((await mgr1Session.agent.post('/api/companies').set('X-CSRF-Token', mgr1Session.csrf).send({
      companyName: 'No Rep Co',
    })).status, 403)
    assert.equal((await mgr1Session.agent.patch(`/api/companies/${coRep1._id}`).set('X-CSRF-Token', mgr1Session.csrf).send({
      assignedSalesRepId: otherTeamRep._id,
    })).status, 403)

    // Mass-assignment of intentScore/intentClassification is ignored
    const massAssignCo = await adminSession.agent
      .post('/api/companies')
      .set('X-CSRF-Token', adminSession.csrf)
      .send({
        companyName: 'Safe Intent Co',
        intentScore: 99,
        intentClassification: 'High Intent',
        assignedSalesRepId: rep1._id,
      })
    assert.equal(massAssignCo.status, 201)
    assert.equal(massAssignCo.body.data.company.intentScore, 0)
    assert.equal(massAssignCo.body.data.company.intentClassification, 'Low Intent')

    // Sales Rep sees only own company, cannot create/update/delete
    const rep1List = await rep1Session.agent.get('/api/companies')
    assert.equal(rep1List.status, 200)
    assert.equal(rep1List.body.data.companies.some((c) => String(c._id) === String(coRep2._id)), false)
    assert.equal((await rep1Session.agent.get(`/api/companies/${coRep2._id}`)).status, 403)
    assert.equal((await rep1Session.agent.post('/api/companies').set('X-CSRF-Token', rep1Session.csrf).send({ companyName: 'Rep Co' })).status, 403)
    assert.equal((await rep1Session.agent.patch(`/api/companies/${coRep1._id}`).set('X-CSRF-Token', rep1Session.csrf).send({ location: 'Pune' })).status, 403)
    assert.equal((await mgr1Session.agent.delete(`/api/companies/${coRep1._id}`).set('X-CSRF-Token', mgr1Session.csrf)).status, 403)

    // Marketing Manager can list minimum company metadata for campaign selection, gets 403 on company details and mutations
    const mktCompaniesRes = await mktSession.agent.get('/api/companies')
    assert.equal(mktCompaniesRes.status, 200)
    assert.equal(mktCompaniesRes.body.data.companies[0].assignedSalesRepId, undefined)
    assert.equal(mktCompaniesRes.body.data.companies[0].annualRevenue, undefined)
    assert.equal((await mktSession.agent.get(`/api/companies/${coRep1._id}`)).status, 403)
    assert.equal((await mktSession.agent.post('/api/companies').set('X-CSRF-Token', mktSession.csrf).send({ companyName: 'Mkt Co' })).status, 403)

    // Sales Rep company details exposes only their assigned leads/tasks (not other reps' leads/tasks on same company)
    await Lead.create({ companyId: coRep1._id, assignedToUserId: rep1._id, status: 'New' })
    await Lead.create({ companyId: coRep1._id, assignedToUserId: rep2._id, status: 'Qualified' })
    const futureDue = new Date(Date.now() + 86400000).toISOString()
    await Task.create({ title: 'Rep1 Task', assignedToUserId: rep1._id, companyId: coRep1._id, dueAt: futureDue })
    await Task.create({ title: 'Rep2 Task', assignedToUserId: rep2._id, companyId: coRep1._id, dueAt: futureDue })

    const rep1CoDetails = await rep1Session.agent.get(`/api/companies/${coRep1._id}`)
    assert.equal(rep1CoDetails.status, 200)
    assert.equal(rep1CoDetails.body.data.leads.length, 1)
    assert.equal(String(rep1CoDetails.body.data.leads[0].assignedToUserId._id), String(rep1._id))
    assert.equal(rep1CoDetails.body.data.tasks.length, 1)
    assert.equal(String(rep1CoDetails.body.data.tasks[0].assignedToUserId._id), String(rep1._id))
  })

  it('4. Contacts enforce role boundaries, team/rep scoping, and cross-company transfer restrictions', async () => {
    const contactRep1 = await Contact.create({ firstName: 'Asha', lastName: 'Rao', companyId: coRep1._id })
    const contactTeam2 = await Contact.create({ firstName: 'Vikram', lastName: 'Sen', companyId: coOtherTeam._id })

    // Marketing Manager blocked from all contact endpoints
    assert.equal((await mktSession.agent.get('/api/contacts')).status, 403)
    assert.equal((await mktSession.agent.get(`/api/contacts/${contactRep1._id}`)).status, 403)
    assert.equal((await mktSession.agent.post('/api/contacts').set('X-CSRF-Token', mktSession.csrf).send({ firstName: 'X', lastName: 'Y', companyId: coRep1._id })).status, 403)

    // Manager 1 scoped to Team 1; contact deletion is Admin-only
    const mgr1List = await mgr1Session.agent.get('/api/contacts')
    assert.equal(mgr1List.status, 200)
    assert.deepEqual(mgr1List.body.data.contacts.map((c) => String(c._id)), [String(contactRep1._id)])
    assert.equal((await mgr1Session.agent.get(`/api/contacts?companyId=${coOtherTeam._id}`)).status, 403)
    assert.equal((await mgr1Session.agent.get(`/api/contacts/${contactTeam2._id}`)).status, 403)
    assert.equal((await mgr1Session.agent.patch(`/api/contacts/${contactRep1._id}`).set('X-CSRF-Token', mgr1Session.csrf).send({ companyId: coOtherTeam._id })).status, 403)
    assert.equal((await mgr1Session.agent.delete(`/api/contacts/${contactRep1._id}`).set('X-CSRF-Token', mgr1Session.csrf)).status, 403)
    assert.equal((await mgr1Session.agent.delete(`/api/contacts/${contactTeam2._id}`).set('X-CSRF-Token', mgr1Session.csrf)).status, 403)

    // Sales Rep 1 can create/edit contacts on assigned company, cannot delete; Rep 2 cannot access Rep 1's contact
    const rep1CreateContact = await rep1Session.agent.post('/api/contacts').set('X-CSRF-Token', rep1Session.csrf).send({ firstName: 'Neha', lastName: 'Jain', companyId: coRep1._id })
    assert.equal(rep1CreateContact.status, 201)
    assert.equal((await rep2Session.agent.get(`/api/contacts/${contactRep1._id}`)).status, 403)
    assert.equal((await rep2Session.agent.post('/api/contacts').set('X-CSRF-Token', rep2Session.csrf).send({ firstName: 'No', lastName: 'Access', companyId: coRep1._id })).status, 403)
    assert.equal((await rep1Session.agent.delete(`/api/contacts/${contactRep1._id}`).set('X-CSRF-Token', rep1Session.csrf)).status, 403)
    assert.equal((await adminSession.agent.delete(`/api/contacts/${contactRep1._id}`).set('X-CSRF-Token', adminSession.csrf)).status, 200)
  })

  it('5. Leads enforce team/rep scoping, assignment authority, and note restrictions', async () => {
    const leadRep1 = await Lead.create({ companyId: coRep1._id, assignedToUserId: rep1._id, status: 'New', estimatedValue: 10000 })
    const leadTeam2 = await Lead.create({ companyId: coOtherTeam._id, assignedToUserId: otherTeamRep._id, status: 'Qualified', estimatedValue: 20000 })

    // Marketing Manager blocked from leads
    assert.equal((await mktSession.agent.get('/api/leads')).status, 403)
    assert.equal((await mktSession.agent.get(`/api/leads/${leadRep1._id}`)).status, 403)

    // Manager 1 sees only Team 1's lead and cannot touch Team 2's lead or assign to Team 2 rep
    const mgr1List = await mgr1Session.agent.get('/api/leads')
    assert.equal(mgr1List.status, 200)
    assert.deepEqual(mgr1List.body.data.leads.map((l) => String(l._id)), [String(leadRep1._id)])
    assert.equal((await mgr1Session.agent.get(`/api/leads?assignedToUserId=${otherTeamRep._id}`)).status, 403)
    assert.equal((await mgr1Session.agent.get(`/api/leads/${leadTeam2._id}`)).status, 403)
    assert.equal((await mgr1Session.agent.put(`/api/leads/${leadRep1._id}`).set('X-CSRF-Token', mgr1Session.csrf).send({ assignedToUserId: otherTeamRep._id })).status, 403)
    assert.equal((await mgr1Session.agent.post('/api/leads').set('X-CSRF-Token', mgr1Session.csrf).send({ companyId: coOtherTeam._id, assignedToUserId: otherTeamRep._id })).status, 403)

    // Rep 1 cannot assign lead to Rep 2, cannot read/update/note Rep 2/Team 2 lead, cannot reassign
    assert.equal((await rep1Session.agent.post('/api/leads').set('X-CSRF-Token', rep1Session.csrf).send({ companyId: coRep1._id, assignedToUserId: rep2._id })).status, 403)
    assert.equal((await rep1Session.agent.post('/api/leads').set('X-CSRF-Token', rep1Session.csrf).send({ companyId: coRep2._id })).status, 403)
    assert.equal((await rep2Session.agent.get(`/api/leads/${leadRep1._id}`)).status, 403)
    assert.equal((await rep2Session.agent.put(`/api/leads/${leadRep1._id}`).set('X-CSRF-Token', rep2Session.csrf).send({ status: 'Contacted' })).status, 403)
    assert.equal((await rep2Session.agent.post(`/api/leads/${leadRep1._id}/notes`).set('X-CSRF-Token', rep2Session.csrf).send({ text: 'Unauthorized note' })).status, 403)
    assert.equal((await rep1Session.agent.put(`/api/leads/${leadRep1._id}`).set('X-CSRF-Token', rep1Session.csrf).send({ assignedToUserId: rep2._id })).status, 403)
  })

  it('6. Activities enforce role scoping and visitor-association boundaries', async () => {
    await Activity.create({ companyId: coRep1._id, eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's1', pointsAwarded: 5 })
    await Activity.create({ companyId: coOtherTeam._id, eventType: 'Pricing Page Visit', visitedPage: '/pricing', sessionId: 's2', pointsAwarded: 20 })
    await Activity.create({ visitorId: 'vis-99', eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's3', pointsAwarded: 5 })

    // Marketing Manager blocked from reading/recording activities directly
    assert.equal((await mktSession.agent.get('/api/activities')).status, 403)
    assert.equal((await mktSession.agent.post('/api/activities').set('X-CSRF-Token', mktSession.csrf).send({ companyId: coRep1._id, eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's4' })).status, 403)

    // Manager 1 sees only Team 1's activities; visitor-only association is Admin-only
    const mgr1Acts = await mgr1Session.agent.get('/api/activities')
    assert.equal(mgr1Acts.status, 200)
    assert.equal(mgr1Acts.body.data.activities.length, 1)
    assert.equal(String(mgr1Acts.body.data.activities[0].companyId._id), String(coRep1._id))
    assert.equal((await mgr1Session.agent.get(`/api/activities?companyId=${coOtherTeam._id}`)).status, 403)
    assert.equal((await mgr1Session.agent.post('/api/activities/associate-visitor').set('X-CSRF-Token', mgr1Session.csrf).send({ visitorId: 'vis-99', companyId: coRep1._id })).status, 403)

    // Rep 2 cannot view/record/associate activities; Admin can associate visitor-only activities
    assert.equal((await rep2Session.agent.get(`/api/activities?companyId=${coRep1._id}`)).status, 403)
    assert.equal((await rep2Session.agent.post('/api/activities').set('X-CSRF-Token', rep2Session.csrf).send({ companyId: coRep1._id, eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's5' })).status, 403)
    assert.equal((await rep1Session.agent.post('/api/activities/associate-visitor').set('X-CSRF-Token', rep1Session.csrf).send({ visitorId: 'vis-99', companyId: coRep1._id })).status, 403)
    assert.equal((await adminSession.agent.post('/api/activities/associate-visitor').set('X-CSRF-Token', adminSession.csrf).send({ visitorId: 'vis-99', companyId: coRep1._id })).status, 200)
  })

  it('7. Campaigns allow Marketing Manager/Admin management and deny Sales Manager and Sales Rep with 403', async () => {
    const campRes = await mktSession.agent
      .post('/api/campaigns')
      .set('X-CSRF-Token', mktSession.csrf)
      .send({
        campaignName: 'Q4 Jewellery Campaign',
        targetIndustry: 'Jewellery',
        createdByUserId: admin._id, // attempted spoof must be ignored
      })
    assert.equal(campRes.status, 201)
    assert.equal(String(campRes.body.data.campaign.createdByUserId), String(marketer._id))
    const campaignId = campRes.body.data.campaign._id

    await CampaignAccount.create({ campaignId, companyId: coRep1._id })
    await CampaignAccount.create({ campaignId, companyId: coOtherTeam._id })

    // Both Sales Representative and Sales Manager receive 403 on all campaign endpoints
    for (const { agent, csrf } of [rep1Session, mgr1Session]) {
      assert.equal((await agent.get('/api/campaigns')).status, 403)
      assert.equal((await agent.get(`/api/campaigns/${campaignId}`)).status, 403)
      assert.equal((await agent.post('/api/campaigns').set('X-CSRF-Token', csrf).send({ campaignName: 'Blocked Camp' })).status, 403)
      assert.equal((await agent.put(`/api/campaigns/${campaignId}`).set('X-CSRF-Token', csrf).send({ status: 'Active' })).status, 403)
      assert.equal((await agent.post(`/api/campaigns/${campaignId}/accounts`).set('X-CSRF-Token', csrf).send({ companyIds: [coRep1._id] })).status, 403)
      assert.equal((await agent.delete(`/api/campaigns/${campaignId}`).set('X-CSRF-Token', csrf)).status, 403)
    }

    // Marketing Manager can read campaign details
    const mktCampDetails = await mktSession.agent.get(`/api/campaigns/${campaignId}`)
    assert.equal(mktCampDetails.status, 200)
    assert.equal(mktCampDetails.body.data.accounts.length, 2)
  })

  it('8. Tasks and Notifications enforce team/assignee/owner isolation', async () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    const taskRep1 = await Task.create({ title: 'Call Rep1 Co', assignedToUserId: rep1._id, companyId: coRep1._id, dueAt: futureDate })
    const taskTeam2 = await Task.create({ title: 'Call Team2 Co', assignedToUserId: otherTeamRep._id, companyId: coOtherTeam._id, dueAt: futureDate })

    // Marketing Manager blocked from tasks
    assert.equal((await mktSession.agent.get('/api/tasks')).status, 403)
    assert.equal((await mktSession.agent.post('/api/tasks').set('X-CSRF-Token', mktSession.csrf).send({ title: 'X', companyId: coRep1._id, dueAt: futureDate })).status, 403)

    // Manager 1 scoped to Team 1 tasks and cannot assign outside team or attach outside team
    const mgr1Tasks = await mgr1Session.agent.get('/api/tasks')
    assert.equal(mgr1Tasks.status, 200)
    assert.deepEqual(mgr1Tasks.body.data.tasks.map((t) => String(t._id)), [String(taskRep1._id)])
    assert.equal((await mgr1Session.agent.post('/api/tasks').set('X-CSRF-Token', mgr1Session.csrf).send({ title: 'Bad Assignee', assignedToUserId: otherTeamRep._id, companyId: coRep1._id, dueAt: futureDate })).status, 403)
    assert.equal((await mgr1Session.agent.post('/api/tasks').set('X-CSRF-Token', mgr1Session.csrf).send({ title: 'Bad Company', assignedToUserId: rep1._id, companyId: coOtherTeam._id, dueAt: futureDate })).status, 403)
    assert.equal((await mgr1Session.agent.patch(`/api/tasks/${taskTeam2._id}`).set('X-CSRF-Token', mgr1Session.csrf).send({ status: 'Completed' })).status, 403)
    assert.equal((await mgr1Session.agent.delete(`/api/tasks/${taskTeam2._id}`).set('X-CSRF-Token', mgr1Session.csrf)).status, 403)

    // Rep 1 cannot assign tasks to Rep 2, cannot attach tasks to Rep 2's company, cannot delete manager-created task, and Rep 2 cannot modify/delete Rep 1's task
    const mgrCreatedTask = await Task.create({ title: 'Mgr Assigned', assignedToUserId: rep1._id, createdByUserId: mgr1._id, companyId: coRep1._id, dueAt: futureDate })
    assert.equal((await rep1Session.agent.delete(`/api/tasks/${mgrCreatedTask._id}`).set('X-CSRF-Token', rep1Session.csrf)).status, 403)
    const repCreatedTask = await Task.create({ title: 'Rep Own', assignedToUserId: rep1._id, createdByUserId: rep1._id, companyId: coRep1._id, dueAt: futureDate })
    assert.equal((await rep1Session.agent.delete(`/api/tasks/${repCreatedTask._id}`).set('X-CSRF-Token', rep1Session.csrf)).status, 200)
    assert.equal((await rep1Session.agent.post('/api/tasks').set('X-CSRF-Token', rep1Session.csrf).send({ title: 'Reassign', assignedToUserId: rep2._id, companyId: coRep1._id, dueAt: futureDate })).status, 403)
    assert.equal((await rep1Session.agent.post('/api/tasks').set('X-CSRF-Token', rep1Session.csrf).send({ title: 'Other Co', companyId: coRep2._id, dueAt: futureDate })).status, 403)
    assert.equal((await rep2Session.agent.patch(`/api/tasks/${taskRep1._id}`).set('X-CSRF-Token', rep2Session.csrf).send({ status: 'Completed' })).status, 403)
    assert.equal((await rep2Session.agent.delete(`/api/tasks/${taskRep1._id}`).set('X-CSRF-Token', rep2Session.csrf)).status, 403)

    // Notifications belong strictly to recipient
    const notifRep1 = await Notification.create({ userId: rep1._id, type: 'HighIntentCompany', message: 'Alert' })
    const rep2Notifs = await rep2Session.agent.get('/api/notifications')
    assert.equal(rep2Notifs.body.data.notifications.length, 0)
    assert.equal((await rep2Session.agent.patch(`/api/notifications/${notifRep1._id}/read`).set('X-CSRF-Token', rep2Session.csrf)).status, 403)
  })

  it('9. Dashboard Analytics enforces Admin, Manager-team, Rep-assigned, and Marketing Manager scoping', async () => {
    const campaign = await Campaign.create({ campaignName: 'Analytics Camp', status: 'Active', createdByUserId: marketer._id })
    await Contact.create({ firstName: 'C1', lastName: 'One', companyId: coRep1._id })
    await Contact.create({ firstName: 'C2', lastName: 'Two', companyId: coOtherTeam._id })
    await Lead.create({ companyId: coRep1._id, assignedToUserId: rep1._id, status: 'Qualified', estimatedValue: 50000 })
    await Lead.create({ companyId: coOtherTeam._id, assignedToUserId: otherTeamRep._id, campaignId: campaign._id, status: 'Converted', estimatedValue: 75000 })

    const adminDash = await adminSession.agent.get('/api/analytics/dashboard')
    assert.equal(adminDash.status, 200)
    assert.equal(adminDash.body.data.metrics.totalCompanies.value, 4)
    assert.equal(adminDash.body.data.metrics.totalContacts.value, 2)
    assert.equal(adminDash.body.data.metrics.totalLeads.value, 2)
    assert.equal(adminDash.body.data.metrics.revenuePipeline.value, 50000)

    const mgr1Dash = await mgr1Session.agent.get('/api/analytics/dashboard')
    assert.equal(mgr1Dash.status, 200)
    assert.equal(mgr1Dash.body.data.metrics.totalCompanies.value, 2)
    assert.equal(mgr1Dash.body.data.metrics.totalContacts.value, 1)
    assert.equal(mgr1Dash.body.data.metrics.totalLeads.value, 1)
    assert.equal(mgr1Dash.body.data.metrics.convertedLeads.value, 0)
    assert.equal(mgr1Dash.body.data.metrics.activeCampaigns.value, 0)
    assert.deepEqual(mgr1Dash.body.data.campaignPerformance.data, [])

    const mgr2Dash = await mgr2Session.agent.get('/api/analytics/dashboard')
    assert.equal(mgr2Dash.status, 200)
    assert.equal(mgr2Dash.body.data.metrics.totalCompanies.value, 1)
    assert.equal(mgr2Dash.body.data.metrics.totalContacts.value, 1)
    assert.equal(mgr2Dash.body.data.metrics.totalLeads.value, 1)
    assert.equal(mgr2Dash.body.data.metrics.convertedLeads.value, 1)

    const rep1Dash = await rep1Session.agent.get('/api/analytics/dashboard')
    assert.equal(rep1Dash.status, 200)
    assert.equal(rep1Dash.body.data.metrics.totalCompanies.value, 1)
    assert.equal(rep1Dash.body.data.metrics.totalLeads.value, 1)
    assert.equal(rep1Dash.body.data.metrics.activeCampaigns.value, 0)
    assert.deepEqual(rep1Dash.body.data.campaignPerformance.data, [])

    const mktDash = await mktSession.agent.get('/api/analytics/dashboard')
    assert.equal(mktDash.status, 200)
    assert.equal(mktDash.body.data.metrics.totalContacts.value, 0)
    assert.equal(mktDash.body.data.metrics.revenuePipeline.value, 0)
    assert.equal(mktDash.body.data.metrics.totalLeads.value, 1)
    assert.equal(mktDash.body.data.metrics.activeCampaigns.value, 1)
    assert.deepEqual(mktDash.body.data.salesRepresentativePerformance.data, [])
  })
})
