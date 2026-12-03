import axios from 'axios';
import { tokenActual, cerrarSocket } from '../socket';

const apiUrl = import.meta.env.VITE_API_URL || 'https://crm-odontologia.onrender.com/api';

const api = axios.create({
  baseURL: apiUrl,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = tokenActual();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('usuario');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('usuario');
      cerrarSocket();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
