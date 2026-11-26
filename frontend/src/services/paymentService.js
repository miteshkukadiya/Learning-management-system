import api from './api';

export const paymentService = {
  createOrder: (courseId) =>
    api.post(`/payments/create-order/${courseId}`).then((r) => r.data.data),
  verifyPayment: (payload) => api.post('/payments/verify', payload).then((r) => r.data.data),
  getMyPayments: (params = {}) => api.get('/payments/my-payments', { params }).then((r) =>
    Object.keys(params).length ? r.data : r.data.payments
  ),
  getPayment: (id) => api.get(`/payments/${id}`).then((r) => r.data.payment),
  getAllPayments: (params = {}) =>
    api.get('/payments', { params }).then((r) => ({
      items: r.data.payments,
      total: r.data.total,
      page: r.data.page,
      pages: r.data.pages,
      totalAmount: r.data.totalAmount,
      totalPayments: r.data.totalPayments,
    })),
};
