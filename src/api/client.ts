// src/api/client.ts
import axios from 'axios';

const baseURL = import.meta.env.PROD 
  ? 'https://api-shop.me-inelect-online.cm' 
  : 'http://127.0.0.1:8000';

export const apiClient = axios.create({
  baseURL: baseURL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
  timeout: 60000, 
});

apiClient.interceptors.request.use((config) => {
  // ⭐ Ne PAS ajouter de token sur les routes de login/register
  const url = config.url || '';
  const isAuthRoute = 
    url.includes('/api/auth/login/') || 
    url.includes('/api/auth/registration/') ||
    url.includes('/api/auth/logout/');

  if (!isAuthRoute) {
    const token = localStorage.getItem('access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Token ${token}`;
    }
  }
  return config;
});