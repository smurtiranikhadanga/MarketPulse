import { roles } from './roles.js'

const dashboard = { label: 'Dashboard', path: '/dashboard', section: 'Workspace' }
const companies = { label: 'Companies', path: '/companies', section: 'Workspace' }
const contacts = { label: 'Contacts', path: '/contacts', section: 'Workspace' }
const leads = { label: 'Leads', path: '/leads', section: 'Workspace' }
const campaigns = { label: 'Campaigns', path: '/campaigns', section: 'Marketing' }
const tasks = { label: 'Tasks', path: '/tasks', section: 'Work management' }
const notifications = { label: 'Notifications', path: '/notifications', section: 'Work management' }
const users = { label: 'User management', path: '/users', section: 'Administration' }
const profile = { label: 'Profile', path: '/profile', section: 'Account' }

// This list controls presentation only. Backend authorization remains authoritative.
export const navigationByRole = {
  [roles.ADMIN]: [dashboard, companies, contacts, leads, campaigns, tasks, notifications, users, profile],
  [roles.SALES_MANAGER]: [dashboard, companies, contacts, leads, campaigns, tasks, notifications, users, profile],
  [roles.SALES_REPRESENTATIVE]: [dashboard, companies, contacts, leads, tasks, notifications, profile],
  [roles.MARKETING_MANAGER]: [dashboard, companies, contacts, campaigns, notifications, profile],
}

export function getNavigationForRole(role) {
  return navigationByRole[role] ?? []
}
