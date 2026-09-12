import axios from 'axios';
import { auth } from '../config/firebase';

// Dynamically resolve the backend host so the dashboard works on any network
const BASE_URL = `http://${window.location.hostname}:3000/api/v1`;

const api = axios.create({ baseURL: BASE_URL });

// Automatically attach the Firebase JWT to every request
api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
