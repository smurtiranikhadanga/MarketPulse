import { roles } from './roles.js'

const dashboard = { label: 'Dashboard', path: '/dashboard', section: 'Core' }
const companies = { label: 'Companies', path: '/companies', section: 'Core' }
const contacts = { label: 'Contacts', path: '/contacts', section: 'Core' }
const leads = { label: 'Leads', path: '/leads', section: 'Core' }
const activities = { label: 'Activities', path: '/activities', section: 'Core' }
const campaigns = { label: 'Campaigns', path: '/campaigns', section: 'Core' }
const tasks = { label: 'Tasks', path: '/tasks', section: 'Core' }
const notifications = { label: 'Notifications', path: '/notifications', section: 'Core' }
const analytics = { label: 'Analytics', path: '/analytics', section: 'Intelligence' }
const reports = { label: 'Reports', path: '/reports', section: 'Intelligence' }
const users = { label: 'User Management', path: '/users', section: 'System' }
const settings = { label: 'Settings', path: '/settings', section: 'System' }
const profile = { label: 'Profile', path: '/profile', section: 'System' }

// Presentation navigation only; backend RBAC remains authoritative.
export const navigationByRole = {
  [roles.ADMIN]: [
    dashboard, companies, contacts, leads, activities, campaigns, tasks, notifications,
    analytics, reports, users, settings, profile,
  ],
  [roles.SALES_MANAGER]: [
    dashboard, companies, contacts, leads, activities, tasks, notifications,
    analytics, reports, users, settings, profile,
  ],
  [roles.SALES_REPRESENTATIVE]: [
    dashboard, companies, contacts, leads, activities, tasks, notifications,
    analytics, reports, settings, profile,
  ],
  [roles.MARKETING_MANAGER]: [
    dashboard, companies, campaigns, notifications,
    analytics, reports, settings, profile,
  ],
}

export function getNavigationForRole(role) {
  return navigationByRole[role] ?? []
}
