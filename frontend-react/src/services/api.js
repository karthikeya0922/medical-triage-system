import axios from 'axios';

// Set VITE_API_URL when deploying, e.g. https://my-backend.onrender.com
export const API_ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '');
export const API_BASE_URL = `${API_ROOT}/api/v1`;
export const WS_BASE_URL = API_ROOT.replace(/^http/, 'ws') + '/api/v1';

const TOKEN_KEY = 'triage_token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// AuthContext registers this so an expired or invalid token logs the user out
let onUnauthorized = null;
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !isLoginRequest && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  }
);

// Readable message from an API error
export const getErrorMessage = (error, fallback = 'Something went wrong') => {
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(', ');
  return error.message || fallback;
};

// Auth API
export const authAPI = {
  // The login endpoint expects form fields (OAuth2 password flow)
  login: (username, password) =>
    api.post('/auth/login', new URLSearchParams({ username, password }), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }),
  me: () => api.get('/auth/me'),
  listUsers: () => api.get('/auth/users'),
  createUser: (user) => api.post('/auth/users', user),
  updateUser: (id, changes) => api.patch(`/auth/users/${id}`, changes),
};

// Patient API
export const patientAPI = {
  create: (patientData) => api.post('/patients/', patientData),
  get: (id) => api.get(`/patients/${id}`),
  list: (skip = 0, limit = 100) => api.get(`/patients?skip=${skip}&limit=${limit}`),
  updateVitals: (id, vitals) => api.put(`/patients/${id}/vitals`, vitals),
};

// Triage API
export const triageAPI = {
  assess: (patientId) => api.post('/triage/assess', { patient_id: patientId }),
  getQueue: () => api.get('/triage/queue'),
  getStatistics: () => api.get('/triage/statistics'),
  getAlerts: () => api.get('/triage/alerts'),
  acknowledgeAlert: (alertId) => api.post(`/triage/alerts/${alertId}/acknowledge`),
  startTreatment: (patientId) => api.post(`/triage/queue/${patientId}/start-treatment`),
  completeTreatment: (patientId) => api.post(`/triage/queue/${patientId}/complete-treatment`),
  dischargePatient: (patientId) => api.post(`/triage/queue/${patientId}/discharge`),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
};

// Health check
export const healthCheck = () => api.get('/health');

export default api;
