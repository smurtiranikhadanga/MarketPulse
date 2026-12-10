import { ProtectedRoute } from '../components/ProtectedRoute.jsx'
import { roles } from '../config/roles.js'
import { AppLayout } from '../layouts/AppLayout.jsx'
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
import { TasksPage } from '../pages/TasksPage.jsx'
import { UnauthorizedPage } from '../pages/UnauthorizedPage.jsx'
import { UsersPage } from '../pages/UsersPage.jsx'

const allRoles = Object.values(roles)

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
      { path: 'companies/:companyId', element: <ConnectedCompanyDetailsPage /> },
      { path: 'contacts', element: <ConnectedContactsPage /> },
      {
        path: 'leads',
        element: (
          <ProtectedRoute allowedRoles={[roles.ADMIN, roles.SALES_MANAGER, roles.SALES_REPRESENTATIVE]}>
            <ConnectedLeadsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'campaigns',
        element: (
          <ProtectedRoute allowedRoles={[roles.ADMIN, roles.MARKETING_MANAGER, roles.SALES_MANAGER]}>
            <CampaignsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'campaigns/:campaignId',
        element: (
          <ProtectedRoute allowedRoles={[roles.ADMIN, roles.MARKETING_MANAGER, roles.SALES_MANAGER]}>
            <CampaignDetailsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'tasks',
        element: (
          <ProtectedRoute allowedRoles={[roles.ADMIN, roles.SALES_MANAGER, roles.SALES_REPRESENTATIVE]}>
            <TasksPage />
          </ProtectedRoute>
        ),
      },
      { path: 'notifications', element: <NotificationsPage /> },
      {
        path: 'users',
        element: (
          <ProtectedRoute allowedRoles={[roles.ADMIN, roles.SALES_MANAGER]}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'unauthorized', element: <UnauthorizedPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
