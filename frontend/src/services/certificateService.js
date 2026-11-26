import api from './api';

export const certificateService = {
  generate: (courseId) => api.post(`/certificates/generate/${courseId}`).then((r) => r.data.data),
  getMyCertificates: (params = {}) => api.get('/certificates/my-certificates', { params }).then((r) =>
    Object.keys(params).length ? r.data : r.data.certificates
  ),
  getCertificate: (id) => api.get(`/certificates/${id}`).then((r) => r.data.data),
  verify: (certificateId) => api.get(`/certificates/verify/${certificateId}`).then((r) => r.data),
};
