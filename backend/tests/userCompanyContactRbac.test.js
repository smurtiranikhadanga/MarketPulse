import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import bcrypt from 'bcryptjs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'
import { app } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/db.js'
import { env } from '../src/config/env.js'
import {
  Activity,
  Company,
  Contact,
  Lead,
  Task,
  User,
} from '../src/models/index.js'
import {
  DENY_ALL_FILTER,
  assertContactAccess,
  getContactScopeFilter,
} from '../src/services/scopeService.js'

let mongoServer

function extractCsrfFromSetCookie(setCookieHeaders = []) {
  for (const cookie of setCookieHeaders) {
    if (cookie.startsWith(`${env.csrfCookieName}=`)) {
      return cookie.split(';')[0].split('=')[1]
    }
  }
  return ''
}

async function createSeededUser({ name, email, role, managerId = null, isActive = true }) {
  const passwordHash = await bcrypt.hash('Password123!', 10)
  return User.create({ name, email, passwordHash, role, managerId, isActive })
}

async function signInAgent(email) {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ email, password: 'Password123!' })
  assert.equal(res.status, 200)
  return {
    agent,
    csrf: extractCsrfFromSetCookie(res.headers['set-cookie']),
  }
}

async function seedRbacFixtures() {
  const admin = await createSeededUser({ name: 'Admin Root', email: 'admin@rbac.test', role: 'Admin' })
  const managerA = await createSeededUser({ name: 'Manager A', email: 'managera@rbac.test', role: 'Sales Manager' })
  const managerB = await createSeededUser({ name: 'Manager B', email: 'managerb@rbac.test', role: 'Sales Manager' })
  const repA = await createSeededUser({
    name: 'Rep A',
    email: 'repa@rbac.test',
    role: 'Sales Representative',
    managerId: managerA._id,
  })
  const repB = await createSeededUser({
    name: 'Rep B',
    email: 'repb@rbac.test',
    role: 'Sales Representative',
    managerId: managerA._id,
  })
  const repC = await createSeededUser({
    name: 'Rep C',
    email: 'repc@rbac.test',
    role: 'Sales Representative',
    managerId: managerB._id,
  })
  const marketer = await createSeededUser({
    name: 'Marketing User',
    email: 'marketing@rbac.test',
    role: 'Marketing Manager',
  })

  const [companyA1, companyA2, companyB1, companyUnassigned] = await Promise.all([
    Company.create({
      companyName: 'Royal Gems Mumbai',
      industry: 'Jewellery Manufacturing',
      location: 'Mumbai',
      companySize: 'Large',
      annualRevenue: 5000000,
      employeeCount: 120,
      status: 'Prospect',
      intentScore: 75,
      intentClassification: 'High Intent',
      assignedSalesRepId: repA._id,
    }),
    Company.create({
      companyName: 'Jaipur Heritage Gold',
      industry: 'Wholesale',
      location: 'Jaipur',
      companySize: 'Medium',
      annualRevenue: 2200000,
      status: 'Prospect',
      assignedSalesRepId: repB._id,
    }),
    Company.create({
      companyName: 'Surat Diamond House',
      industry: 'Diamond Trading',
      location: 'Surat',
      companySize: 'Large',
      annualRevenue: 9000000,
      status: 'Customer',
      assignedSalesRepId: repC._id,
    }),
    Company.create({
      companyName: 'Unassigned Jewels',
      industry: 'Retail',
      location: 'Delhi',
      companySize: 'Small',
      status: 'Prospect',
      assignedSalesRepId: null,
    }),
  ])

  const [contactA1, contactA2, contactB1, contactUnassigned] = await Promise.all([
    Contact.create({
      firstName: 'Asha',
      lastName: 'Mehta',
      email: 'asha@royalgems.test',
      designation: 'Buyer',
      companyId: companyA1._id,
    }),
    Contact.create({
      firstName: 'Vikram',
      lastName: 'Rao',
      email: 'vikram@jaipurgold.test',
      designation: 'Director',
      companyId: companyA2._id,
    }),
    Contact.create({
      firstName: 'Kiran',
      lastName: 'Patel',
      email: 'kiran@suratdiamond.test',
      designation: 'VP',
      companyId: companyB1._id,
    }),
    Contact.create({
      firstName: 'Neha',
      lastName: 'Kapoor',
      email: 'neha@unassigned.test',
      designation: 'Owner',
      companyId: companyUnassigned._id,
    }),
  ])

  return {
    users: { admin, managerA, managerB, repA, repB, repC, marketer },
    companies: { companyA1, companyA2, companyB1, companyUnassigned },
    contacts: { contactA1, contactA2, contactB1, contactUnassigned },
  }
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

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Contact.deleteMany({}),
    Lead.deleteMany({}),
    Task.deleteMany({}),
    Activity.deleteMany({}),
  ])
})

test('Users RBAC: Admin full access, Sales Manager team isolation, and protection against privilege escalation', async () => {
  const { users } = await seedRbacFixtures()
  const { agent: adminAgent, csrf: adminCsrf } = await signInAgent(users.admin.email)
  const { agent: mgrAAgent, csrf: mgrACsrf } = await signInAgent(users.managerA.email)
  const { agent: repAAgent, csrf: repACsrf } = await signInAgent(users.repA.email)
  const { agent: mktAgent, csrf: mktCsrf } = await signInAgent(users.marketer.email)

  // Missing authentication returns 401
  const unauthRes = await request(app).get('/api/users')
  assert.equal(unauthRes.status, 401)

  // Sales Rep and Marketing Manager receive 403
  assert.equal((await repAAgent.get('/api/users')).status, 403)
  assert.equal((await mktAgent.get('/api/users')).status, 403)
  assert.equal(
    (await mktAgent.put(`/api/users/${users.repA._id}`).set('X-CSRF-Token', mktCsrf).send({ isActive: false })).status,
    403,
  )
  assert.equal(
    (await repAAgent.patch(`/api/users/${users.repA._id}`).set('X-CSRF-Token', repACsrf).send({ name: 'Hacked' })).status,
    403,
  )

  // Admin lists all 7 users and can create a user
  const adminList = await adminAgent.get('/api/users')
  assert.equal(adminList.status, 200)
  assert.equal(adminList.body.data.users.length, 7)

  const adminCreate = await adminAgent
    .post('/api/users')
    .set('X-CSRF-Token', adminCsrf)
    .send({
      name: 'Rep D',
      email: 'repd@rbac.test',
      password: 'Password123!',
      role: 'Sales Representative',
      managerId: users.managerB._id,
    })
  assert.equal(adminCreate.status, 201)

  // Sales Manager A sees ONLY Rep A and Rep B (never Manager B's reps or Admin)
  const mgrList = await mgrAAgent.get('/api/users?role=Admin')
  assert.equal(mgrList.status, 200)
  const mgrUserIds = mgrList.body.data.users.map((u) => String(u._id)).sort()
  assert.deepEqual(mgrUserIds, [String(users.repA._id), String(users.repB._id)].sort())

  // Sales Manager A cannot create or delete users
  const mgrCreate = await mgrAAgent
    .post('/api/users')
    .set('X-CSRF-Token', mgrACsrf)
    .send({
      name: 'Rogue Rep',
      email: 'rogue@rbac.test',
      password: 'Password123!',
      role: 'Sales Representative',
    })
  assert.equal(mgrCreate.status, 403)

  const mgrDelete = await mgrAAgent
    .delete(`/api/users/${users.repA._id}`)
    .set('X-CSRF-Token', mgrACsrf)
  assert.equal(mgrDelete.status, 403)

  // Sales Manager A can update Rep A's active status
  const mgrUpdateOwnRep = await mgrAAgent
    .patch(`/api/users/${users.repA._id}`)
    .set('X-CSRF-Token', mgrACsrf)
    .send({ isActive: false })
  assert.equal(mgrUpdateOwnRep.status, 200)
  assert.equal(mgrUpdateOwnRep.body.data.user.isActive, false)

  // Sales Manager A cannot modify Rep C (Manager B's team) or self or Admin
  assert.equal(
    (await mgrAAgent.patch(`/api/users/${users.repC._id}`).set('X-CSRF-Token', mgrACsrf).send({ isActive: false })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.patch(`/api/users/${users.managerA._id}`).set('X-CSRF-Token', mgrACsrf).send({ name: 'Self' })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.patch(`/api/users/${users.admin._id}`).set('X-CSRF-Token', mgrACsrf).send({ isActive: false })).status,
    403,
  )

  // Sales Manager A cannot promote Rep B or change managerId or mass-assign protected fields
  assert.equal(
    (await mgrAAgent.patch(`/api/users/${users.repB._id}`).set('X-CSRF-Token', mgrACsrf).send({ role: 'Admin' })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.patch(`/api/users/${users.repB._id}`).set('X-CSRF-Token', mgrACsrf).send({ managerId: users.managerB._id })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.patch(`/api/users/${users.repB._id}`).set('X-CSRF-Token', mgrACsrf).send({ tokenVersion: 99 })).status,
    403,
  )
})

test('Companies RBAC: team isolation, rep assignment guards, Marketing Manager projection, and scoped company details', async () => {
  const { users, companies } = await seedRbacFixtures()

  // Seed leads and tasks across reps on companyA1 to verify Decision 4 nested detail scoping
  await Promise.all([
    Lead.create({ companyId: companies.companyA1._id, assignedToUserId: users.repA._id, status: 'New' }),
    Lead.create({ companyId: companies.companyA1._id, assignedToUserId: users.repB._id, status: 'Contacted' }),
    Lead.create({ companyId: companies.companyA1._id, assignedToUserId: users.repC._id, status: 'Qualified' }),
    Lead.create({ companyId: companies.companyA1._id, assignedToUserId: null, status: 'New' }),
    Task.create({
      title: 'Rep A Follow-up',
      assignedToUserId: users.repA._id,
      createdByUserId: users.repA._id,
      companyId: companies.companyA1._id,
      dueAt: new Date(Date.now() + 86400000),
    }),
    Task.create({
      title: 'Rep B Follow-up',
      assignedToUserId: users.repB._id,
      createdByUserId: users.managerA._id,
      companyId: companies.companyA1._id,
      dueAt: new Date(Date.now() + 86400000),
    }),
    Task.create({
      title: 'Rep C Follow-up',
      assignedToUserId: users.repC._id,
      createdByUserId: users.managerB._id,
      companyId: companies.companyA1._id,
      dueAt: new Date(Date.now() + 86400000),
    }),
  ])

  const { agent: adminAgent, csrf: adminCsrf } = await signInAgent(users.admin.email)
  const { agent: mgrAAgent, csrf: mgrACsrf } = await signInAgent(users.managerA.email)
  const { agent: repAAgent, csrf: repACsrf } = await signInAgent(users.repA.email)
  const { agent: mktAgent, csrf: mktCsrf } = await signInAgent(users.marketer.email)

  // Admin sees all 4 companies including unassigned
  const adminList = await adminAgent.get('/api/companies')
  assert.equal(adminList.status, 200)
  assert.equal(adminList.body.data.companies.length, 4)

  // Sales Manager A sees ONLY companyA1 and companyA2 (no companyB1, no unassigned)
  const mgrList = await mgrAAgent.get('/api/companies')
  assert.equal(mgrList.status, 200)
  const mgrCompanyIds = mgrList.body.data.companies.map((c) => String(c._id)).sort()
  assert.deepEqual(mgrCompanyIds, [String(companies.companyA1._id), String(companies.companyA2._id)].sort())

  // Sales Manager A cannot read or edit unassigned or Manager B's company
  assert.equal((await mgrAAgent.get(`/api/companies/${companies.companyUnassigned._id}`)).status, 403)
  assert.equal((await mgrAAgent.get(`/api/companies/${companies.companyB1._id}`)).status, 403)
  assert.equal(
    (await mgrAAgent.patch(`/api/companies/${companies.companyB1._id}`).set('X-CSRF-Token', mgrACsrf).send({ industry: 'Tampered' })).status,
    403,
  )

  // Sales Manager A cannot create an unassigned company or assign outside their team
  assert.equal(
    (await mgrAAgent.post('/api/companies').set('X-CSRF-Token', mgrACsrf).send({ companyName: 'No Rep Co' })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.post('/api/companies').set('X-CSRF-Token', mgrACsrf).send({ companyName: 'Cross Team Co', assignedSalesRepId: users.repC._id })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.patch(`/api/companies/${companies.companyA1._id}`).set('X-CSRF-Token', mgrACsrf).send({ assignedSalesRepId: users.repC._id })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.patch(`/api/companies/${companies.companyA1._id}`).set('X-CSRF-Token', mgrACsrf).send({ assignedSalesRepId: null })).status,
    403,
  )

  // Sales Manager A company details restrict nested leads/tasks to team
  const mgrDetail = await mgrAAgent.get(`/api/companies/${companies.companyA1._id}`)
  assert.equal(mgrDetail.status, 200)
  assert.equal(mgrDetail.body.data.leads.length, 2)
  assert.equal(mgrDetail.body.data.tasks.length, 2)

  // Sales Rep A sees ONLY companyA1, cannot read companyA2/B1/unassigned, cannot create/update/delete
  const repList = await repAAgent.get('/api/companies')
  assert.equal(repList.status, 200)
  assert.deepEqual(repList.body.data.companies.map((c) => String(c._id)), [String(companies.companyA1._id)])

  assert.equal((await repAAgent.get(`/api/companies/${companies.companyA2._id}`)).status, 403)
  assert.equal((await repAAgent.get(`/api/companies/${companies.companyUnassigned._id}`)).status, 403)
  assert.equal(
    (await repAAgent.post('/api/companies').set('X-CSRF-Token', repACsrf).send({ companyName: 'Rep Blocked' })).status,
    403,
  )
  assert.equal(
    (await repAAgent.patch(`/api/companies/${companies.companyA1._id}`).set('X-CSRF-Token', repACsrf).send({ assignedSalesRepId: users.repB._id })).status,
    403,
  )

  // Sales Rep A company details expose ONLY Rep A's assigned leads and tasks
  const repDetail = await repAAgent.get(`/api/companies/${companies.companyA1._id}`)
  assert.equal(repDetail.status, 200)
  assert.equal(repDetail.body.data.leads.length, 1)
  assert.equal(String(repDetail.body.data.leads[0].assignedToUserId._id), String(users.repA._id))
  assert.equal(repDetail.body.data.tasks.length, 1)
  assert.equal(repDetail.body.data.tasks[0].title, 'Rep A Follow-up')

  // Marketing Manager receives ONLY allowlisted company metadata, and is blocked from details & mutations
  const mktList = await mktAgent.get('/api/companies')
  assert.equal(mktList.status, 200)
  assert.equal(mktList.body.data.companies.length, 4)
  const firstCo = mktList.body.data.companies[0]
  const allowedKeys = new Set(['_id', 'companyName', 'industry', 'location', 'companySize', 'intentScore', 'intentClassification'])
  for (const key of Object.keys(firstCo)) {
    assert.ok(allowedKeys.has(key), `Unexpected field exposed to Marketing Manager: ${key}`)
  }
  assert.equal(firstCo.assignedSalesRepId, undefined)
  assert.equal(firstCo.annualRevenue, undefined)
  assert.equal(firstCo.status, undefined)

  assert.equal((await mktAgent.get(`/api/companies/${companies.companyA1._id}`)).status, 403)
  assert.equal(
    (await mktAgent.post('/api/companies').set('X-CSRF-Token', mktCsrf).send({ companyName: 'Mkt Blocked' })).status,
    403,
  )
  assert.equal(
    (await mktAgent.patch(`/api/companies/${companies.companyA1._id}`).set('X-CSRF-Token', mktCsrf).send({ industry: 'X' })).status,
    403,
  )
  assert.equal(
    (await adminAgent.delete(`/api/companies/${companies.companyUnassigned._id}`).set('X-CSRF-Token', adminCsrf)).status,
    409, // has linked contact
  )
})

test('Contacts RBAC: Admin delete-only, manager team boundary, rep assigned-company editing, and Marketing Manager 403', async () => {
  const { users, companies, contacts } = await seedRbacFixtures()
  const { agent: adminAgent, csrf: adminCsrf } = await signInAgent(users.admin.email)
  const { agent: mgrAAgent, csrf: mgrACsrf } = await signInAgent(users.managerA.email)
  const { agent: repAAgent, csrf: repACsrf } = await signInAgent(users.repA.email)
  const { agent: mktAgent, csrf: mktCsrf } = await signInAgent(users.marketer.email)

  // Scope service unit checks for contacts
  assert.equal(await getContactScopeFilter(null), DENY_ALL_FILTER)
  assert.equal(await getContactScopeFilter(users.marketer), DENY_ALL_FILTER)
  await assert.rejects(() => assertContactAccess(contacts.contactB1._id, users.repA), { statusCode: 403 })
  await assert.rejects(() => assertContactAccess(contacts.contactUnassigned._id, users.managerA), { statusCode: 403 })

  // Marketing Manager receives 403 on all contact endpoints
  assert.equal((await mktAgent.get('/api/contacts')).status, 403)
  assert.equal((await mktAgent.get(`/api/contacts/${contacts.contactA1._id}`)).status, 403)
  assert.equal(
    (await mktAgent.post('/api/contacts').set('X-CSRF-Token', mktCsrf).send({ firstName: 'X', lastName: 'Y', companyId: companies.companyA1._id })).status,
    403,
  )
  assert.equal(
    (await mktAgent.delete(`/api/contacts/${contacts.contactA1._id}`).set('X-CSRF-Token', mktCsrf)).status,
    403,
  )

  // Sales Manager A sees only contacts on team companies (A1, A2)
  const mgrContacts = await mgrAAgent.get('/api/contacts')
  assert.equal(mgrContacts.status, 200)
  assert.deepEqual(
    mgrContacts.body.data.contacts.map((c) => String(c._id)).sort(),
    [String(contacts.contactA1._id), String(contacts.contactA2._id)].sort(),
  )

  // Sales Manager A cannot filter/create/access/delete across teams or unassigned
  assert.equal((await mgrAAgent.get(`/api/contacts?companyId=${companies.companyB1._id}`)).status, 403)
  assert.equal((await mgrAAgent.get(`/api/contacts/${contacts.contactB1._id}`)).status, 403)
  assert.equal(
    (await mgrAAgent.post('/api/contacts').set('X-CSRF-Token', mgrACsrf).send({ firstName: 'Bad', lastName: 'Co', companyId: companies.companyB1._id })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.patch(`/api/contacts/${contacts.contactA1._id}`).set('X-CSRF-Token', mgrACsrf).send({ companyId: companies.companyB1._id })).status,
    403,
  )
  assert.equal(
    (await mgrAAgent.delete(`/api/contacts/${contacts.contactA1._id}`).set('X-CSRF-Token', mgrACsrf)).status,
    403,
  )

  // Sales Rep A can read, create, and edit contacts on companyA1 only
  const repContacts = await repAAgent.get('/api/contacts')
  assert.equal(repContacts.status, 200)
  assert.deepEqual(repContacts.body.data.contacts.map((c) => String(c._id)), [String(contacts.contactA1._id)])

  const repCreate = await repAAgent
    .post('/api/contacts')
    .set('X-CSRF-Token', repACsrf)
    .send({ firstName: 'Sonia', lastName: 'Jain', email: 'sonia@royalgems.test', companyId: companies.companyA1._id })
  assert.equal(repCreate.status, 201)

  const repUpdate = await repAAgent
    .patch(`/api/contacts/${repCreate.body.data.contact._id}`)
    .set('X-CSRF-Token', repACsrf)
    .send({ designation: 'Head Buyer' })
  assert.equal(repUpdate.status, 200)

  // Sales Rep A cannot access other rep's contact, move contact to companyA2, or delete contacts
  assert.equal((await repAAgent.get(`/api/contacts/${contacts.contactA2._id}`)).status, 403)
  assert.equal(
    (await repAAgent.patch(`/api/contacts/${contacts.contactA1._id}`).set('X-CSRF-Token', repACsrf).send({ companyId: companies.companyA2._id })).status,
    403,
  )
  assert.equal(
    (await repAAgent.delete(`/api/contacts/${contacts.contactA1._id}`).set('X-CSRF-Token', repACsrf)).status,
    403,
  )

  // Admin can delete contacts
  const adminDelete = await adminAgent
    .delete(`/api/contacts/${contacts.contactUnassigned._id}`)
    .set('X-CSRF-Token', adminCsrf)
  assert.equal(adminDelete.status, 200)
})
