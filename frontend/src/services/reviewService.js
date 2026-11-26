import api from './api';

export const reviewService = {
  getCourseReviews: (courseId) =>
    api.get(`/reviews/course/${courseId}`).then((r) => r.data.reviews),
  getMyReview: (courseId) => api.get(`/reviews/my-review/${courseId}`).then((r) => r.data.review),
  addReview: (courseId, payload) => api.post(`/reviews/${courseId}`, payload).then((r) => r.data.data),
  updateReview: (reviewId, payload) => api.put(`/reviews/${reviewId}`, payload).then((r) => r.data.data),
  deleteReview: (reviewId) => api.delete(`/reviews/${reviewId}`).then((r) => r.data),
};
