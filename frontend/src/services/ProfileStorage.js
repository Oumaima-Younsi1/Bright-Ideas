// Profils des utilisateurs : stockés dans MongoDB (collection "users").
// Les fonctions gardent les mêmes noms qu'avant ; un cache en mémoire,
// rempli par hydrateProfiles(), permet de les utiliser de façon synchrone.
import {
  api,
  clearSession,
  getSessionEmail,
  getToken,
  saveSession,
} from "./api";
import { clearFriends } from "./FriendStorage";
import { clearNotificationsCache } from "./NotificationStorage";

const GUEST = "guest"; // utilisé quand personne n'est connecté

export const emptyProfile = {
  name: "",
  alias: "",
  email: "",
  role: "",
  bio: "",
  about: "",
  avatar: "",
  banner: "",
};

const normalize = (email) => (email || "").trim().toLowerCase();

let profiles = {}; // clé (email) -> profil
let saveTimer = null;

function currentKey() {
  return normalize(getSessionEmail()) || GUEST;
}

/* ---------- chargement depuis MongoDB ---------- */

export async function hydrateProfiles() {
  if (!getToken()) return;
  const [all, me] = await Promise.all([
    api("/social/profiles"),
    api("/social/me"),
  ]);

  const next = {};
  (all || []).forEach((p) => {
    next[normalize(p.email)] = { ...emptyProfile, ...clean(p) };
  });

  const key = currentKey();
  // on ne remplace pas mon profil si une modification n'est pas encore envoyée
  next[key] = saveTimer
    ? { ...emptyProfile, ...(profiles[key] || {}) }
    : { ...emptyProfile, ...clean(me) };
  profiles = next;
}

// enlève les valeurs null envoyées par le serveur
function clean(profile) {
  const out = {};
  Object.entries(profile || {}).forEach(([k, v]) => {
    out[k] = v ?? "";
  });
  return out;
}

/* ---------- lire / modifier le profil de l'utilisateur connecté ---------- */

export function loadProfile() {
  return { ...emptyProfile, ...(profiles[currentKey()] || {}) };
}

async function pushProfile(profile, keepalive = false) {
  try {
    await api("/social/me", {
      method: "PUT",
      keepalive,
      body: {
        name: profile.name,
        alias: profile.alias,
        role: profile.role,
        bio: profile.bio,
        about: profile.about,
        avatar: profile.avatar,
        banner: profile.banner,
      },
    });
  } catch (err) {
    console.error("Profil non enregistré :", err.message);
  }
}

// fusionne les champs donnés dans le profil et les enregistre dans MongoDB
export function saveStoredProfile(changes) {
  const key = currentKey();
  if (key === GUEST) return false;

  const current = { ...emptyProfile, ...(profiles[key] || {}) };
  const next = { ...current, ...changes };
  const same = Object.keys(next).every((k) => next[k] === current[k]);
  if (same) return true;

  profiles[key] = next;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    pushProfile(profiles[key]);
  }, 600); // regroupe les modifications rapprochées
  return true;
}

/* ---------- inscription / connexion / déconnexion ---------- */

// Le compte est déjà créé dans MongoDB par /api/auth/register
export function signUpProfile({ fullName, alias, email }) {
  const key = normalize(email);
  profiles[key] = {
    ...emptyProfile,
    ...(profiles[key] || {}),
    name: (fullName || "").trim(),
    alias: (alias || "").trim(),
    email: (email || "").trim(),
  };
}

// Connexion : { email, fullName, alias, token } (token reçu du backend)
export function logInProfile({ email, fullName, alias, token }) {
  const key = normalize(email);
  saveSession(token, key);
  const existing = profiles[key] || {};
  profiles[key] = {
    ...emptyProfile,
    ...existing,
    email: (email || "").trim(),
    name: fullName || existing.name || key.split("@")[0],
    alias: alias || existing.alias || "",
  };
}

// Envoie tout de suite une modification de profil encore en attente
// (appelée à la déconnexion et quand la page se ferme).
export function flushProfile() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  const profile = profiles[currentKey()];
  if (profile) pushProfile(profile, true);
}

// Déconnexion : les données en attente sont enregistrées dans MongoDB,
// puis la session est fermée côté serveur (date de déconnexion enregistrée).
export function logOutProfile() {
  flushProfile();
  if (getToken()) {
    api("/social/logout", { method: "POST", keepalive: true }).catch(() => {});
  }
  clearSession();
  clearFriends();
  clearNotificationsCache();
  profiles = {};
}

/* ---------- qui est qui ---------- */

// la clé de l'utilisateur connecté (son email, ou "guest")
export function getCurrentKey() {
  return currentKey();
}

// le profil de n'importe quel utilisateur (pour afficher l'auteur d'une idée)
export function getProfileByKey(key) {
  return { ...emptyProfile, ...(profiles[key] || {}) };
}

/* ---------- petites fonctions utiles ---------- */

export function getDisplayName(profile) {
  return profile.name || profile.alias || "Nouvel utilisateur";
}

export function getInitial(name) {
  return (name || "").trim().charAt(0).toUpperCase() || "?";
}

// Réduit une photo avant l'enregistrement (retourne une data URL)
export function resizeImage(file, maxSize = 800, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image illisible"));
    };
    img.src = url;
  });
}
