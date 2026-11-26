import api from './api';

// Normalizes list responses (courses/total/page/pages) into a consistent shape.
export const courseService = {
  getCourses: (params = {}) =>
    api.get('/courses', { params }).then((r) => ({
      items: r.data.courses,
      total: r.data.total,
      page: r.data.page,
      pages: r.data.pages,
    })),
  getCourse: (id) => api.get(`/courses/${id}`).then((r) => r.data.course),
  getCategories: () => api.get('/courses/categories').then((r) => r.data.data),
  getInstructorCourses: (params = {}) =>
    api.get('/courses/instructor/my-courses', { params }).then((r) =>
      Object.keys(params).length ? r.data : r.data.courses
    ),
  createCourse: (payload) => api.post('/courses', payload).then((r) => r.data.data),
  updateCourse: (id, payload) => api.put(`/courses/${id}`, payload).then((r) => r.data.data),
  deleteCourse: (id) => api.delete(`/courses/${id}`).then((r) => r.data),
  uploadThumbnail: (id, file) => {
    const form = new FormData();
    form.append('thumbnail', file);
    return api
      .put(`/courses/${id}/thumbnail`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data);
  },
  addLesson: (id, payload) => api.post(`/courses/${id}/lessons`, payload).then((r) => r.data.data),
  updateLesson: (id, lessonId, payload) =>
    api.put(`/courses/${id}/lessons/${lessonId}`, payload).then((r) => r.data.data),
  deleteLesson: (id, lessonId) =>
    api.delete(`/courses/${id}/lessons/${lessonId}`).then((r) => r.data.data),
  uploadLessonVideo: (id, lessonId, file, onProgress) => {
    const form = new FormData();
    form.append('video', file);
    return api
      .post(`/courses/${id}/lessons/${lessonId}/video`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: onProgress,
      })
      .then((r) => r.data.data);
  },
  getAnalytics: (id) => api.get(`/courses/${id}/analytics`).then((r) => r.data.data),
  publishCourse: (id) => api.put(`/courses/${id}/publish`).then((r) => r.data.data),
};
