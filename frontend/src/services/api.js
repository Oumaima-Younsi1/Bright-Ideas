// Accès à l'API du backend (les données sont stockées dans MongoDB)
export const API_ROOT = "http://localhost:8080/api";

const TOKEN_KEY = "bright-ideas-token";
const CURRENT_KEY = "bright-ideas-current-user";

/* ---------- session (token + email de l'utilisateur connecté) ---------- */

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function saveSession(token, email) {
  try {
    localStorage.setItem(TOKEN_KEY, token || "");
    localStorage.setItem(CURRENT_KEY, email);
  } catch {
    /* ignore */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CURRENT_KEY);
  } catch {
    /* ignore */
  }
}

export function getSessionEmail() {
  try {
    return localStorage.getItem(CURRENT_KEY) || "";
  } catch {
    return "";
  }
}

/* ---------- requêtes ---------- */

export async function api(path, { method = "GET", body, keepalive = false } = {}) {
  let response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-User-Token": getToken(),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive, // permet à la requête de partir même si la page se ferme
    });
  } catch {
    throw new Error("Impossible de contacter le serveur Backend.");
  }

  // session expirée / compte bloqué → retour à la page de connexion
  if (response.status === 401) {
    // Un visiteur n'a pas de token : on ne le renvoie pas à la connexion
    if (!getToken()) {
      throw new Error("Connexion requise.");
    }
    clearSession();
    window.location.href = "/login";
    throw new Error("Session expirée. Veuillez vous reconnecter.");
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Une erreur est survenue.");
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}