import api from './api';

export const enrollmentService = {
  enrollFree: (courseId) => api.post(`/enrollments/${courseId}`).then((r) => r.data.data),
  getMyEnrollments: (params = {}) => api.get('/enrollments/my-courses', { params }).then((r) =>
    Object.keys(params).length ? r.data : r.data.enrollments
  ),
  checkEnrollment: (courseId) =>
    api.get(`/enrollments/check/${courseId}`).then((r) => r.data),
  getEnrollmentByCourse: (courseId) =>
    api.get(`/enrollments/course/${courseId}`).then((r) => r.data.enrollment),
  updateProgress: (courseId, lessonId, completed) =>
    api.put(`/enrollments/${courseId}/progress`, { lessonId, completed }).then((r) => r.data.data),
  getCourseStudents: (courseId, params = {}) =>
    api.get(`/enrollments/course/${courseId}/students`, { params }).then((r) => r.data),
};
