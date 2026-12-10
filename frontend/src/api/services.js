import { apiClient, DEMO_TRACKING_KEY } from './client.js'

export const authApi = {
  getProviders: () => apiClient.get('/auth/providers').then((r) => r.data?.data),
  getMe: () => apiClient.get('/auth/me').then((r) => r.data?.data),
  updateProfile: (payload) => apiClient.patch('/auth/me', payload).then((r) => r.data?.data),
  changePassword: (payload) => apiClient.patch('/auth/password', payload).then((r) => r.data),
}

export const analyticsApi = {
  getDashboard: (params = {}) => apiClient.get('/analytics/dashboard', { params }).then((r) => r.data?.data),
  getReports: (params = {}) => apiClient.get('/analytics/reports', { params }).then((r) => r.data?.data),
}

export const companiesApi = {
  list: (params = {}) => apiClient.get('/companies', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/companies/${id}`).then((r) => r.data?.data),
  create: (payload) => apiClient.post('/companies', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/companies/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/companies/${id}`).then((r) => r.data),
}

export const contactsApi = {
  list: (params = {}) => apiClient.get('/contacts', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/contacts/${id}`).then((r) => r.data?.data),
  create: (payload) => apiClient.post('/contacts', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/contacts/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/contacts/${id}`).then((r) => r.data),
}

export const leadsApi = {
  list: (params = {}) => apiClient.get('/leads', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/leads/${id}`).then((r) => r.data?.data),
  create: (payload) => apiClient.post('/leads', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/leads/${id}`, payload).then((r) => r.data),
  addNote: (id, text) => apiClient.post(`/leads/${id}/notes`, { text }).then((r) => r.data),
}

export const activitiesApi = {
  list: (params = {}) => apiClient.get('/activities', { params }).then((r) => r.data),
  record: (payload, { useDemoKey = false } = {}) => {
    const headers = useDemoKey && DEMO_TRACKING_KEY ? { 'X-Demo-Tracking-Key': DEMO_TRACKING_KEY } : {}
    return apiClient.post('/activities/track', payload, { headers }).then((r) => r.data)
  },
  associateVisitor: (payload) => apiClient.post('/activities/associate-visitor', payload).then((r) => r.data),
}

export const campaignsApi = {
  list: (params = {}) => apiClient.get('/campaigns', { params }).then((r) => r.data),
  getById: (id) => apiClient.get(`/campaigns/${id}`).then((r) => r.data?.data),
  create: (payload) => apiClient.post('/campaigns', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/campaigns/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/campaigns/${id}`).then((r) => r.data),
  addAccounts: (id, payload) => apiClient.post(`/campaigns/${id}/accounts`, payload).then((r) => r.data),
  removeAccount: (id, companyId) => apiClient.delete(`/campaigns/${id}/accounts/${companyId}`).then((r) => r.data),
}

export const tasksApi = {
  list: (params = {}) => apiClient.get('/tasks', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/tasks', payload).then((r) => r.data),
  update: (id, payload) => apiClient.patch(`/tasks/${id}`, payload).then((r) => r.data),
  remove: (id) => apiClient.delete(`/tasks/${id}`).then((r) => r.data),
}

export const notificationsApi = {
  list: (params = {}) => apiClient.get('/notifications', { params }).then((r) => r.data),
  markRead: (id) => apiClient.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => apiClient.patch('/notifications/read-all').then((r) => r.data),
}

export const usersApi = {
  list: (params = {}) => apiClient.get('/users', { params }).then((r) => r.data),
  create: (payload) => apiClient.post('/users', payload).then((r) => r.data),
  update: (id, payload) => apiClient.put(`/users/${id}`, payload).then((r) => r.data),
  deactivate: (id) => apiClient.delete(`/users/${id}`).then((r) => r.data),
}
