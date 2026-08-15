import axios from 'axios';

// Detect local backend API base URL
const getBaseURL = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  // In development/local network mode, use relative '/api' or host location
  const hostname = window.location.hostname || 'localhost';
  const port = 8000;
  return `http://${hostname}:${port}/api`;
};

export const API_BASE_URL = getBaseURL();

// Create Axios Instance
const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token & Device ID
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mw_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach Device Metadata
    let deviceId = localStorage.getItem('mw_device_id');
    if (!deviceId) {
      deviceId = 'DEV-' + Math.random().toString(36).substring(2, 9).toUpperCase();
      localStorage.setItem('mw_device_id', deviceId);
    }
    config.headers['X-Device-ID'] = deviceId;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Token Refresh & API Errors
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('mw_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/accounts/token/refresh/`, {
            refresh: refreshToken,
          });
          const newAccessToken = res.data.access;
          localStorage.setItem('mw_access_token', newAccessToken);
          client.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          return client(originalRequest);
        } catch (refreshError) {
          localStorage.removeItem('mw_access_token');
          localStorage.removeItem('mw_refresh_token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default client;
