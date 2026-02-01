import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const API_BASE_URL = baseURL;
export const api = axios.create({ baseURL });

export function getSocketBaseUrl() {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL.replace(/\/$/, '');
  }
  try {
    const url = new URL(baseURL);
    url.pathname = '';
    return url.toString().replace(/\/$/, '');
  } catch (error) {
    return 'http://localhost:5000';
  }
}

const TOKEN_STORAGE_KEY = 'gymplanner_token';

function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token) {
  if (typeof window !== 'undefined') {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

export function loadAuthToken() {
  const token = getStoredToken();
  if (token) setAuthToken(token);
  return token;
}

export function clearAuthToken() {
  setAuthToken(null);
}

api.interceptors.request.use((config) => {
  if (!config.headers.Authorization) {
    const token = getStoredToken();
    if (token) {
      // eslint-disable-next-line no-param-reassign
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      clearAuthToken();
    }
    return Promise.reject(error);
  }
);


