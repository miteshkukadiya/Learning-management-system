import api from './api';

export const notificationService = {
  getNotifications: (params = {}) => api.get('/notifications', { params }).then((r) => r.data),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data.notification),
  markAllAsRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};