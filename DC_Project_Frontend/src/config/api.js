import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:8080/api';
const SHARDER_API_BASE_URL = import.meta.env.VITE_SERVER_SHARDER_API || 'http://orchestrator';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Orchestrator API instance for file operations
const orchestratorApi = axios.create({
  baseURL: SHARDER_API_BASE_URL,
});

// Request interceptor — attach JWT token to auth API
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Request interceptor — attach JWT token to orchestrator API
orchestratorApi.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 for auth API
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Response interceptor — handle 401 for orchestrator API
orchestratorApi.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
export { orchestratorApi, API_BASE_URL, SHARDER_API_BASE_URL };
