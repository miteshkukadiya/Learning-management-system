import api from './api';

export const discussionService = {
  getLessonDiscussions: (courseId, lessonId) =>
    api.get(`/discussions/course/${courseId}/lesson/${lessonId}`).then((r) => r.data.data),
  createQuestion: (courseId, lessonId, question) =>
    api
      .post(`/discussions/course/${courseId}/lesson/${lessonId}/questions`, { question })
      .then((r) => r.data.data),
  replyToQuestion: (discussionId, reply) =>
    api.post(`/discussions/${discussionId}/replies`, { reply }).then((r) => r.data.data),
};