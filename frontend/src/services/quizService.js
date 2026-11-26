import api from './api';

export const quizService = {
  getQuizByCourse: (courseId) => api.get(`/quizzes/${courseId}`).then((r) => r.data.quiz),
  getQuizzesByCourse: (courseId) => api.get(`/quizzes/${courseId}/all`).then((r) => r.data.quizzes),
  getQuizById: (quizId) => api.get(`/quizzes/id/${quizId}`).then((r) => r.data.quiz),
  getQuizzesByVersion: (versionId) => api.get(`/quizzes/version/${versionId}/all`).then((r) => r.data.quizzes),
  getQuizByVersion: (versionId, quizId) => api.get(`/quizzes/version/${versionId}/${quizId}`).then((r) => r.data.quiz),
  submitQuiz: (quizId, answers) =>
    api.post(`/quizzes/${quizId}/submit`, { answers }).then((r) => r.data.data),
  submitVersionQuiz: (versionId, quizId, answers) =>
    api.post(`/quizzes/version/${versionId}/${quizId}/submit`, { answers }).then((r) => r.data.data),
  createQuiz: (courseId, payload) => api.post(`/quizzes/${courseId}`, payload).then((r) => r.data.data),
  updateQuiz: (quizId, payload) => api.put(`/quizzes/${quizId}`, payload).then((r) => r.data.data),
  deleteQuiz: (quizId) => api.delete(`/quizzes/${quizId}`).then((r) => r.data),
  getMyQuizzes: (params = {}) => api.get('/quizzes/instructor/my-quizzes', { params }).then((r) =>
    Object.keys(params).length ? r.data : r.data.quizzes
  ),
};
