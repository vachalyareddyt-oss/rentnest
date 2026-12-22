import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const MEDIA_URL = import.meta.env.VITE_MEDIA_URL || 'http://localhost:5000';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('rentnest_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hasToken = Boolean(localStorage.getItem('rentnest_token'));
      const isAuthEndpoint = error.config?.url?.includes('/auth/login');
      if (hasToken && !isAuthEndpoint) {
        localStorage.removeItem('rentnest_token');
        localStorage.removeItem('rentnest_user');
        window.dispatchEvent(new CustomEvent('rentnest:auth-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export function resolveMediaUrl(url) {
  if (!url) return '/images/apartment-ext-1.jpg';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/')) return `${MEDIA_URL}${url}`;
  return url;
}

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}
