import { AppLayout } from '../layouts/AppLayout.jsx'
import { DashboardPage } from '../pages/DashboardPage.jsx'
import { CompaniesPage } from '../pages/CompaniesPage.jsx'
import { CompanyDetailsPage } from '../pages/CompanyDetailsPage.jsx'
import { FoundationPage } from '../pages/FoundationPage.jsx'
import { NotFoundPage } from '../pages/NotFoundPage.jsx'

const destinations = [
  { path: '/', title: 'Dashboard', description: 'Your account-based sales and marketing workspace.' },
  { path: '/companies', title: 'Companies', description: 'Company accounts connect people, opportunities, activity, intent, and campaigns.' },
  { path: '/companies/:companyId', title: 'Company details', description: 'A company context for its contacts, leads, activities, and campaign membership.' },
  { path: '/contacts', title: 'Contacts', description: 'People and their associated company context.' },
  { path: '/leads', title: 'Leads', description: 'Sales opportunities associated with companies and, where applicable, contacts.' },
  { path: '/campaigns', title: 'Campaigns', description: 'Marketing campaigns and their selected company audiences.' },
  { path: '/campaigns/:campaignId', title: 'Campaign details', description: 'Campaign configuration, target companies, and supported performance context.' },
  { path: '/tasks', title: 'Tasks', description: 'Track work associated with a company or lead.' },
  { path: '/notifications', title: 'Notifications', description: 'A destination for persistent notifications and related record context.' },
  { path: '/users', title: 'User management', description: 'A foundation destination for account and role management.' },
  { path: '/profile', title: 'Profile', description: 'A foundation destination for the current user profile.' },
  { path: '/login', title: 'Sign in', description: 'Authentication behavior is outside this frontend foundation.' },
  { path: '/register', title: 'Register', description: 'Registration availability and authentication behavior remain unresolved.' },
]

export const routeConfig = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      ...destinations.map(({ path, title, description }) => ({
        path: path === '/' ? undefined : path.slice(1),
        index: path === '/',
        element: path === '/'
          ? <DashboardPage />
          : path === '/companies'
            ? <CompaniesPage />
            : path === '/companies/:companyId'
              ? <CompanyDetailsPage />
              : <FoundationPage title={title} description={description} />,
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
