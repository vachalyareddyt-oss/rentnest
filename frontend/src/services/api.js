import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const MEDIA_URL = import.meta.env.VITE_MEDIA_URL || 'http://localhost:5000';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 45000,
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
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ERR_NETWORK' || err?.message === 'Network Error') {
    const isLocalhostApi = API_URL.includes('localhost') || API_URL.includes('127.0.0.1');
    const isDeployed =
      typeof window !== 'undefined' &&
      !['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (isLocalhostApi && isDeployed) {
      return 'Backend server is not connected yet. Set VITE_API_URL in Vercel to your live Render backend URL.';
    }
    return 'Cannot reach the backend server right now. If it is hosted on Render free tier, please wait 30 seconds for it to wake up and try again.';
  }
  return err?.message || fallback;
}
