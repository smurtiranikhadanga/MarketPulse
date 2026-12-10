import { ProtectedRoute } from '../components/ProtectedRoute.jsx'
import { roles } from '../config/roles.js'
import { AppLayout } from '../layouts/AppLayout.jsx'
import { ActivitiesPage } from '../pages/ActivitiesPage.jsx'
import { AnalyticsPage } from '../pages/AnalyticsPage.jsx'
import { CampaignDetailsPage } from '../pages/CampaignDetailsPage.jsx'
import { CampaignsPage } from '../pages/CampaignsPage.jsx'
import { ConnectedCompaniesPage } from '../pages/ConnectedCompaniesPage.jsx'
import { ConnectedCompanyDetailsPage } from '../pages/ConnectedCompanyDetailsPage.jsx'
import { ConnectedContactsPage } from '../pages/ConnectedContactsPage.jsx'
import { ConnectedDashboardPage } from '../pages/ConnectedDashboardPage.jsx'
import { ConnectedLeadsPage } from '../pages/ConnectedLeadsPage.jsx'
import { ErpDemoPage } from '../pages/ErpDemoPage.jsx'
import { LandingPage } from '../pages/LandingPage.jsx'
import { LoginPage } from '../pages/LoginPage.jsx'
import { NotFoundPage } from '../pages/NotFoundPage.jsx'
import { NotificationsPage } from '../pages/NotificationsPage.jsx'
import { ProfilePage } from '../pages/ProfilePage.jsx'
import { RegisterPage } from '../pages/RegisterPage.jsx'
import { ReportsPage } from '../pages/ReportsPage.jsx'
import { SettingsPage } from '../pages/SettingsPage.jsx'
import { TasksPage } from '../pages/TasksPage.jsx'
import { UnauthorizedPage } from '../pages/UnauthorizedPage.jsx'
import { UsersPage } from '../pages/UsersPage.jsx'

const allRoles = Object.values(roles)
const crmSalesRoles = [roles.ADMIN, roles.SALES_MANAGER, roles.SALES_REPRESENTATIVE]
const campaignRoles = [roles.ADMIN, roles.MARKETING_MANAGER]
const managementRoles = [roles.ADMIN, roles.SALES_MANAGER]

export const routeConfig = [
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/erp-demo', element: <ErpDemoPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute allowedRoles={allRoles}>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <ConnectedDashboardPage /> },
      { path: 'companies', element: <ConnectedCompaniesPage /> },
      {
        path: 'companies/:companyId',
        element: (
          <ProtectedRoute allowedRoles={crmSalesRoles}>
            <ConnectedCompanyDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'contacts',
        element: (
          <ProtectedRoute allowedRoles={crmSalesRoles}>
            <ConnectedContactsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'leads',
        element: (
          <ProtectedRoute allowedRoles={crmSalesRoles}>
            <ConnectedLeadsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'activities',
        element: (
          <ProtectedRoute allowedRoles={crmSalesRoles}>
            <ActivitiesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'campaigns',
        element: (
          <ProtectedRoute allowedRoles={campaignRoles}>
            <CampaignsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'campaigns/:campaignId',
        element: (
          <ProtectedRoute allowedRoles={campaignRoles}>
            <CampaignDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'tasks',
        element: (
          <ProtectedRoute allowedRoles={crmSalesRoles}>
            <TasksPage />
          </ProtectedRoute>
        ),
      },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'analytics', element: <AnalyticsPage /> },
      { path: 'reports', element: <ReportsPage /> },
      {
        path: 'users',
        element: (
          <ProtectedRoute allowedRoles={managementRoles}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'unauthorized', element: <UnauthorizedPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
