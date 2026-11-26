import api from './api';

export const authService = {
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (resettoken, password) =>
    api.put(`/auth/reset-password/${resettoken}`, { password }).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  updateProfileImage: (file) => {
    const form = new FormData();
    form.append('image', file);
    return api
      .put('/auth/profile-image', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data);
  },
  updatePassword: (payload) => api.put('/auth/password', payload).then((r) => r.data),
  requestInstructor: () => api.post('/auth/request-instructor').then((r) => r.data),
  getWishlist: () => api.get('/auth/wishlist').then((r) => r.data),
  addToWishlist: (courseId) => api.post(`/auth/wishlist/${courseId}`).then((r) => r.data),
  removeFromWishlist: (courseId) => api.delete(`/auth/wishlist/${courseId}`).then((r) => r.data),
};
