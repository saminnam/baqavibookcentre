// api/axiosInstance.js
import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "https://e-commerce-app-backend1.vercel.app/api",
  // baseURL: "http://localhost:5000/api",
  timeout: 15000, // fail fast instead of hanging requests on slow networks
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosInstance;