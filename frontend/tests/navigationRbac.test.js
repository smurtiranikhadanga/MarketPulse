import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getNavigationForRole } from '../src/config/navigation.js'
import { roles } from '../src/config/roles.js'

describe('Role-based navigation visibility', () => {
  it('grants Admin all 13 application sections', () => {
    const paths = getNavigationForRole(roles.ADMIN).map((item) => item.path)
    assert.deepEqual(paths, [
      '/dashboard',
      '/companies',
      '/contacts',
      '/leads',
      '/activities',
      '/campaigns',
      '/tasks',
      '/notifications',
      '/analytics',
      '/reports',
      '/users',
      '/settings',
      '/profile',
    ])
  })

  it('omits Campaigns for Sales Manager per approved RBAC', () => {
    const paths = getNavigationForRole(roles.SALES_MANAGER).map((item) => item.path)
    assert.equal(paths.includes('/campaigns'), false)
    assert.equal(paths.includes('/users'), true)
    assert.equal(paths.includes('/analytics'), true)
    assert.equal(paths.includes('/reports'), true)
  })

  it('omits Campaigns and User Management for Sales Representative', () => {
    const paths = getNavigationForRole(roles.SALES_REPRESENTATIVE).map((item) => item.path)
    assert.equal(paths.includes('/campaigns'), false)
    assert.equal(paths.includes('/users'), false)
    assert.equal(paths.includes('/companies'), true)
    assert.equal(paths.includes('/contacts'), true)
    assert.equal(paths.includes('/leads'), true)
    assert.equal(paths.includes('/activities'), true)
    assert.equal(paths.includes('/tasks'), true)
  })

  it('restricts Marketing Manager to Dashboard, Companies, Campaigns, Notifications, Analytics, Reports, Settings, and Profile', () => {
    const paths = getNavigationForRole(roles.MARKETING_MANAGER).map((item) => item.path)
    assert.deepEqual(paths, [
      '/dashboard',
      '/companies',
      '/campaigns',
      '/notifications',
      '/analytics',
      '/reports',
      '/settings',
      '/profile',
    ])
  })
})
