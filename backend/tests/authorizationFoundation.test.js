import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'

process.env.NODE_ENV = 'test'

const { connectDatabase, disconnectDatabase } = await import('../src/config/db.js')
const { ROLES } = await import('../src/constants/enums.js')
const { authorizeRoles } = await import('../src/middleware/authorizeRoles.js')
const { Activity, Company, Lead, Task, User } = await import('../src/models/index.js')
const {
  DENY_ALL_FILTER,
  assertCompanyAccess,
  assertLeadAccess,
  assertManagedRepresentative,
  assertTaskAccess,
  getActivityScopeFilter,
  getCompanyScopeFilter,
  getLeadScopeFilter,
  getSalesManagerTeamRepIds,
  getTaskScopeFilter,
  getUserScopeFilter,
} = await import('../src/services/scopeService.js')

let mongoServer

function invokeMiddleware(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (err) => resolve(err ?? null))
  })
}

async function seedUser({ name, email, role, managerId = null, isActive = true }) {
  const passwordHash = await bcrypt.hash('TestPassword123!', 10)
  return User.create({ name, email, passwordHash, role, managerId, isActive })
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

describe('Task 12B.1 — Role Authorization Middleware (authorizeRoles)', () => {
  it('throws at setup time when given no roles or an unknown role', () => {
    assert.throws(() => authorizeRoles(), /at least one allowed role/i)
    assert.throws(() => authorizeRoles([]), /at least one allowed role/i)
    assert.throws(() => authorizeRoles('SuperAdmin'), /invalid role/i)
  })

  it('returns 401 when req.user is missing', async () => {
    const middleware = authorizeRoles(ROLES.ADMIN)
    const err = await invokeMiddleware(middleware, { body: { role: ROLES.ADMIN }, query: { role: ROLES.ADMIN } })
    assert.ok(err)
    assert.equal(err.statusCode, 401)
  })

  it('allows permitted roles (both array and variadic arguments) and ignores body/query role tampering', async () => {
    const middleware = authorizeRoles([ROLES.ADMIN, ROLES.SALES_MANAGER])
    const errAdmin = await invokeMiddleware(middleware, { user: { role: ROLES.ADMIN } })
    assert.equal(errAdmin, null)

    const variadicMiddleware = authorizeRoles(ROLES.SALES_MANAGER, ROLES.SALES_REPRESENTATIVE)
    const errRep = await invokeMiddleware(variadicMiddleware, { user: { role: ROLES.SALES_REPRESENTATIVE } })
    assert.equal(errRep, null)

    // Client-supplied body/query role cannot escalate an unprivileged user
    const errSpoof = await invokeMiddleware(middleware, {
      user: { role: ROLES.SALES_REPRESENTATIVE },
      body: { role: ROLES.ADMIN },
      query: { role: ROLES.ADMIN },
    })
    assert.ok(errSpoof)
    assert.equal(errSpoof.statusCode, 403)
  })

  it('returns 403 for disallowed, missing, or unknown user roles', async () => {
    const middleware = authorizeRoles(ROLES.MARKETING_MANAGER)

    for (const user of [
      { role: ROLES.SALES_MANAGER },
      { role: ROLES.SALES_REPRESENTATIVE },
      { role: ROLES.ADMIN }, // Admin must be explicitly listed to be allowed
      { role: undefined },
      { role: null },
      { role: 'UnknownRole' },
    ]) {
      const err = await invokeMiddleware(middleware, { user })
      assert.ok(err, `Expected 403 for role ${String(user.role)}`)
      assert.equal(err.statusCode, 403)
    }
  })
})

describe('Task 12B.1 — Reusable Record Scope Service (scopeService)', () => {
  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Company.deleteMany({}),
      Lead.deleteMany({}),
      Task.deleteMany({}),
      Activity.deleteMany({}),
    ])
  })

  it('enforces deny-by-default filters when user identity or role is missing or invalid', async () => {
    for (const badUser of [null, undefined, {}, { _id: 'not-an-id', role: ROLES.ADMIN }, { _id: new mongoose.Types.ObjectId(), role: 'Bogus' }]) {
      assert.deepEqual(getUserScopeFilter(badUser), DENY_ALL_FILTER)
      assert.deepEqual(await getCompanyScopeFilter(badUser), DENY_ALL_FILTER)
      assert.deepEqual(await getLeadScopeFilter(badUser), DENY_ALL_FILTER)
      assert.deepEqual(await getTaskScopeFilter(badUser), DENY_ALL_FILTER)
      assert.deepEqual(await getActivityScopeFilter(badUser), DENY_ALL_FILTER)
    }

    await assert.rejects(() => assertCompanyAccess(new mongoose.Types.ObjectId(), null), (err) => err.statusCode === 401)
    await assert.rejects(() => assertLeadAccess(new mongoose.Types.ObjectId(), undefined), (err) => err.statusCode === 401)
    await assert.rejects(() => assertTaskAccess(new mongoose.Types.ObjectId(), { role: ROLES.ADMIN }), (err) => err.statusCode === 401)
  })

  it('scopes Sales Manager strictly by managerId and excludes other teams and unassigned records', async () => {
    const admin = await seedUser({ name: 'Admin', email: 'admin@scope.test', role: ROLES.ADMIN })
    const managerA = await seedUser({ name: 'Mgr A', email: 'mgra@scope.test', role: ROLES.SALES_MANAGER })
    const managerB = await seedUser({ name: 'Mgr B', email: 'mgrb@scope.test', role: ROLES.SALES_MANAGER })
    const repA = await seedUser({ name: 'Rep A', email: 'repa@scope.test', role: ROLES.SALES_REPRESENTATIVE, managerId: managerA._id })
    const repB = await seedUser({ name: 'Rep B', email: 'repb@scope.test', role: ROLES.SALES_REPRESENTATIVE, managerId: managerB._id })
    const repUnassigned = await seedUser({ name: 'Rep U', email: 'repu@scope.test', role: ROLES.SALES_REPRESENTATIVE, managerId: null })
    const marketer = await seedUser({ name: 'Marketer', email: 'mkt@scope.test', role: ROLES.MARKETING_MANAGER })

    // Team rep lookup
    const teamAIds = await getSalesManagerTeamRepIds(managerA)
    assert.deepEqual(teamAIds.map(String), [String(repA._id)])

    // User scope filter
    const mgrAUsers = await User.find(getUserScopeFilter(managerA)).select('_id').lean()
    assert.deepEqual(mgrAUsers.map((u) => String(u._id)), [String(repA._id)])

    // Companies: team A, team B, and unassigned
    const coA = await Company.create({ companyName: 'Team A Jewels', assignedSalesRepId: repA._id })
    const coB = await Company.create({ companyName: 'Team B Jewels', assignedSalesRepId: repB._id })
    const coUnassigned = await Company.create({ companyName: 'Unassigned Jewels', assignedSalesRepId: null })

    const mgrACompanies = await Company.find(await getCompanyScopeFilter(managerA)).select('_id').lean()
    assert.deepEqual(mgrACompanies.map((c) => String(c._id)), [String(coA._id)])

    const repACompanies = await Company.find(await getCompanyScopeFilter(repA)).select('_id').lean()
    assert.deepEqual(repACompanies.map((c) => String(c._id)), [String(coA._id)])

    const mktCompanies = await Company.find(await getCompanyScopeFilter(marketer)).select('_id').lean()
    assert.equal(mktCompanies.length, 0)

    const adminCompanies = await Company.find(await getCompanyScopeFilter(admin)).select('_id').lean()
    assert.equal(adminCompanies.length, 3)

    // Leads: team A, team B, unassigned
    const leadA = await Lead.create({ companyId: coA._id, assignedToUserId: repA._id })
    const leadB = await Lead.create({ companyId: coB._id, assignedToUserId: repB._id })
    const leadUnassigned = await Lead.create({ companyId: coUnassigned._id, assignedToUserId: null })

    const mgrALeads = await Lead.find(await getLeadScopeFilter(managerA)).select('_id').lean()
    assert.deepEqual(mgrALeads.map((l) => String(l._id)), [String(leadA._id)])

    const repALeads = await Lead.find(await getLeadScopeFilter(repA)).select('_id').lean()
    assert.deepEqual(repALeads.map((l) => String(l._id)), [String(leadA._id)])

    // Activities: visitor-only (companyId: null) is Admin-only
    const actA = await Activity.create({ companyId: coA._id, eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's1' })
    const actB = await Activity.create({ companyId: coB._id, eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's2' })
    const actVisitor = await Activity.create({ companyId: null, visitorId: 'anon-1', eventType: 'Homepage Visit', visitedPage: '/', sessionId: 's3' })

    const mgrAActivities = await Activity.find(await getActivityScopeFilter(managerA)).select('_id').lean()
    assert.deepEqual(mgrAActivities.map((a) => String(a._id)), [String(actA._id)])

    const repAActivities = await Activity.find(await getActivityScopeFilter(repA)).select('_id').lean()
    assert.deepEqual(repAActivities.map((a) => String(a._id)), [String(actA._id)])

    const adminActivities = await Activity.find(await getActivityScopeFilter(admin)).select('_id').lean()
    assert.equal(adminActivities.length, 3)

    // Record ID checks distinguish 400 (invalid), 404 (missing), and 403 (forbidden)
    await assert.rejects(() => assertCompanyAccess('bad-id', managerA), (err) => err.statusCode === 400)
    await assert.rejects(() => assertCompanyAccess(new mongoose.Types.ObjectId(), managerA), (err) => err.statusCode === 404)
    await assert.rejects(() => assertCompanyAccess(coB._id, managerA), (err) => err.statusCode === 403)
    await assert.rejects(() => assertCompanyAccess(coUnassigned._id, managerA), (err) => err.statusCode === 403)
    await assert.rejects(() => assertCompanyAccess(coA._id, marketer), (err) => err.statusCode === 403)
    assert.equal(String((await assertCompanyAccess(coA._id, managerA))._id), String(coA._id))
    assert.equal(String((await assertCompanyAccess(coUnassigned._id, admin))._id), String(coUnassigned._id))

    await assert.rejects(() => assertLeadAccess(leadB._id, managerA), (err) => err.statusCode === 403)
    await assert.rejects(() => assertLeadAccess(leadUnassigned._id, managerA), (err) => err.statusCode === 403)
    await assert.rejects(() => assertLeadAccess(leadB._id, repA), (err) => err.statusCode === 403)
    assert.equal(String((await assertLeadAccess(leadA._id, repA))._id), String(leadA._id))

    await assert.rejects(() => assertManagedRepresentative(repB._id, managerA), (err) => err.statusCode === 403)
    await assert.rejects(() => assertManagedRepresentative(repUnassigned._id, managerA), (err) => err.statusCode === 403)
    assert.equal(String((await assertManagedRepresentative(repA._id, managerA))._id), String(repA._id))
  })

  it('scopes Tasks by team/rep and restricts Rep deletion to tasks they created', async () => {
    const managerA = await seedUser({ name: 'Mgr A', email: 'mgra-t@scope.test', role: ROLES.SALES_MANAGER })
    const managerB = await seedUser({ name: 'Mgr B', email: 'mgrb-t@scope.test', role: ROLES.SALES_MANAGER })
    const repA = await seedUser({ name: 'Rep A', email: 'repa-t@scope.test', role: ROLES.SALES_REPRESENTATIVE, managerId: managerA._id })
    const repB = await seedUser({ name: 'Rep B', email: 'repb-t@scope.test', role: ROLES.SALES_REPRESENTATIVE, managerId: managerB._id })

    const coA = await Company.create({ companyName: 'Task Co A', assignedSalesRepId: repA._id })
    const coB = await Company.create({ companyName: 'Task Co B', assignedSalesRepId: repB._id })

    const dueAt = new Date(Date.now() + 86400000)
    const mgrCreatedTaskForRepA = await Task.create({
      title: 'Manager assigned',
      assignedToUserId: repA._id,
      companyId: coA._id,
      dueAt,
      createdByUserId: managerA._id,
    })
    const repCreatedTask = await Task.create({
      title: 'Rep self task',
      assignedToUserId: repA._id,
      companyId: coA._id,
      dueAt,
      createdByUserId: repA._id,
    })
    const teamBTask = await Task.create({
      title: 'Team B task',
      assignedToUserId: repB._id,
      companyId: coB._id,
      dueAt,
      createdByUserId: managerB._id,
    })

    const mgrATasks = await Task.find(await getTaskScopeFilter(managerA)).select('_id').lean()
    assert.deepEqual(
      mgrATasks.map((t) => String(t._id)).sort(),
      [String(mgrCreatedTaskForRepA._id), String(repCreatedTask._id)].sort(),
    )

    // Rep can access both tasks assigned to them, but can delete ONLY the task they created
    assert.equal(String((await assertTaskAccess(mgrCreatedTaskForRepA._id, repA))._id), String(mgrCreatedTaskForRepA._id))
    await assert.rejects(
      () => assertTaskAccess(mgrCreatedTaskForRepA._id, repA, { requireCreatorForRepDelete: true }),
      (err) => err.statusCode === 403,
    )
    assert.equal(
      String((await assertTaskAccess(repCreatedTask._id, repA, { requireCreatorForRepDelete: true }))._id),
      String(repCreatedTask._id),
    )

    // Cross-team task blocked with 403
    await assert.rejects(() => assertTaskAccess(teamBTask._id, managerA), (err) => err.statusCode === 403)
    await assert.rejects(() => assertTaskAccess(teamBTask._id, repA), (err) => err.statusCode === 403)
  })
})
