import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL
});

// Server ka address (uploads yahin se aate hain)
export const API_ORIGIN = API_URL.replace(/\/api\/?$/, '');

// "/uploads/abc.png" ko poora link bana deta hai
export function fileUrl(u) {
  return u && u.startsWith('/uploads/') ? API_ORIGIN + u : u;
}

// Har request ke saath token khud lag jaye
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = 'Bearer ' + token;
  return config;
});

// Token galat ya expire ho to saaf karo aur login page par bhejo
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
