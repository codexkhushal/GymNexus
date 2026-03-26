import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080/api';

// 1. Create the base axios instance
const api = axios.create({
  baseURL: API_BASE_URL
});

// 2. The Request Interceptor (The "Bouncer")
// This automatically grabs the token and adds it to every Spring Boot call
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 3. The Response Interceptor (Error Handler)
// If the token is invalid or expired (401), kick the user to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;
