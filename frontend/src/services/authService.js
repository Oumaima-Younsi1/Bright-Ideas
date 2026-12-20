import axios from "axios";
import {
  getToken,
  getSessionEmail,
  saveSession as saveApiSession,
  clearSession,
} from "./api";

const API_URL = "http://localhost:8080/api/auth";

// Appelée par Login.jsx : garde la session dans le même endroit que api.js
export const saveSession = (data) => {
  if (data?.token) {
    saveApiSession(data.token, data.email);
  }
};

export const login = async (email, password) => {
  const response = await axios.post(`${API_URL}/login`, { email, password });
  saveSession(response.data);
  return response.data;
};

export const getCurrentUser = () => {
  const token = getToken();
  return token ? { email: getSessionEmail(), token } : null;
};

export const isLoggedIn = () => Boolean(getToken());

export const logout = async () => {
  const email = getSessionEmail();

  try {
    await axios.post(`${API_URL}/logout`, { email });
  } catch (error) {
    // La déconnexion locale doit toujours fonctionner
  } finally {
    clearSession();
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  }
};