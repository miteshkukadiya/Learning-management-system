import api from './api';

export const adminService = {
  getStats: () => api.get('/admin/stats').then((r) => r.data.data),
  getUsers: (params) =>
    api.get('/admin/users', { params }).then((r) => ({
      items: r.data.users,
      total: r.data.total,
      page: r.data.page,
      pages: r.data.pages,
    })),
  getUser: (id) => api.get(`/admin/users/${id}`).then((r) => r.data.data),
  updateUser: (id, payload) => api.put(`/admin/users/${id}`, payload).then((r) => r.data.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then((r) => r.data),
  updateInstructorStatus: (id, status) =>
    api.put(`/admin/instructors/${id}/status`, { status }).then((r) => r.data.data),
  getAllCourses: (params) =>
    api.get('/admin/courses', { params }).then((r) => ({
      items: r.data.courses,
      total: r.data.total,
      page: r.data.page,
      pages: r.data.pages,
    })),
  updateCourseStatus: (id, status) =>
    api.put(`/admin/courses/${id}/status`, { status }).then((r) => r.data.data),
  getRevenue: (period) => api.get('/admin/revenue', { params: { period } }).then((r) => r.data.data),
  getActivity: () => api.get('/admin/activity').then((r) => r.data.data),
  getCategories: () => api.get('/admin/categories').then((r) => r.data.data),
  createCategory: (payload) => api.post('/admin/categories', payload).then((r) => r.data.data),
  getAllPayments: () =>
    api.get('/payments').then((r) => ({
      items: r.data.payments,
      totalAmount: r.data.totalAmount,
      totalPayments: r.data.totalPayments,
    })),
};
