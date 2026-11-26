import axios from 'axios';
import toast from 'react-hot-toast';
import { tokenStorage } from '../utils/tokenStorage';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Endpoints where a 401 should NOT force a logout/redirect — the caller
// handles the failure inline (e.g. login form showing "invalid credentials").
const SILENT_401_PATHS = ['/auth/login', '/auth/register', '/auth/password'];

let isRedirecting = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const message = error.response?.data?.message || error.message || 'Something went wrong';

    if (status === 401 && !SILENT_401_PATHS.some((p) => url.includes(p))) {
      tokenStorage.clear();
      if (!isRedirecting && window.location.pathname !== '/login') {
        isRedirecting = true;
        toast.error('Your session expired. Please log in again.');
        window.location.href = '/login';
      }
    }

    return Promise.reject({ status, message, data: error.response?.data, raw: error });
  }
);

export default api;
