import api from './api';

export const subscriptionService = {
  getPlans: () => api.get('/subscriptions/plans').then((r) => r.data.plans),
  getCurrentSubscription: () => api.get('/subscriptions/current').then((r) => r.data.data),
  getMyPayments: (params = {}) => api.get('/subscriptions/my/payments', { params }).then((r) =>
    Object.keys(params).length ? r.data : r.data.payments
  ),
  createOrder: (planId, type = 'purchase') =>
    api.post('/subscriptions/orders', { planId, type }).then((r) => r.data.data),
  renew: (planId) => api.post('/subscriptions/renew', { planId }).then((r) => r.data.data),
  verifyPayment: (payload) => api.post('/subscriptions/verify', payload).then((r) => r.data.data),
  getAdminPlans: () => api.get('/subscriptions/admin/plans').then((r) => r.data.plans),
  createPlan: (payload) => api.post('/subscriptions/admin/plans', payload).then((r) => r.data.data),
  updatePlan: (id, payload) => api.put(`/subscriptions/admin/plans/${id}`, payload).then((r) => r.data.data),
  deletePlan: (id) => api.delete(`/subscriptions/admin/plans/${id}`).then((r) => r.data),
  getAdminSubscriptions: (params = {}) =>
    api.get('/subscriptions/admin/subscriptions', { params }).then((r) => ({
      items: r.data.subscriptions,
      total: r.data.total,
      page: r.data.page,
      pages: r.data.pages,
    })),
  updateSubscriptionStatus: (id, status) =>
    api.put(`/subscriptions/admin/subscriptions/${id}/status`, { status }).then((r) => r.data.data),
  getAdminPayments: (params = {}) =>
    api.get('/subscriptions/admin/payments', { params }).then((r) => ({
      items: r.data.payments,
      total: r.data.total,
      page: r.data.page,
      pages: r.data.pages,
      totalAmount: r.data.totalAmount,
      totalPayments: r.data.totalPayments,
    })),
};