// Service de l'espace administrateur : session + appels à /api/admin/**
const API_URL = "http://localhost:8080/api/admin";
const SESSION_KEY = "bright-ideas-admin-session";

/* ---------- session de l'admin (sessionStorage : fermée avec l'onglet) ---------- */

export function saveAdminSession({ email, token }) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email, token }));
  } catch {
    /* ignore */
  }
}

export function getAdminSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY));
    return session && session.token ? session : null;
  } catch {
    return null;
  }
}

export function clearAdminSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

/* ---------- appels API ---------- */

async function request(path, options = {}) {
  const session = getAdminSession();

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        "X-Admin-Token": session ? session.token : "",
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error("Impossible de contacter le serveur Backend.");
  }

  if (response.status === 401) {
    clearAdminSession();
    window.location.href = "/";
    throw new Error("Session expirée. Veuillez vous reconnecter.");
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Une erreur est survenue.");
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

// Gérer les utilisateurs
export const getStats = () => request("/stats");
export const getUsers = () => request("/users");
export const blockUser = (id) => request(`/users/${id}/block`, { method: "PUT" });
export const unblockUser = (id) => request(`/users/${id}/unblock`, { method: "PUT" });
export const deleteUser = (id) => request(`/users/${id}`, { method: "DELETE" });

// Modérer les idées
export const getIdeas = () => request("/ideas");
export const deleteIdea = (id) => request(`/ideas/${id}`, { method: "DELETE" });

// Modérer les commentaires
export const getComments = () => request("/comments");
export const deleteComment = (id) => request(`/comments/${id}`, { method: "DELETE" });

// Traiter un signalement  (action : "SUPPRIMER" ou "IGNORER")
export const getReports = () => request("/reports");
export const treatReport = (id, action, note = "") =>
  request(`/reports/${id}/treat`, {
    method: "PUT",
    body: JSON.stringify({ action, note }),
  });

export async function adminLogout() {
  try {
    await request("/logout", { method: "POST" });
  } catch {
    /* ignore */
  } finally {
    clearAdminSession();
  }
}

export function formatAdminDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
