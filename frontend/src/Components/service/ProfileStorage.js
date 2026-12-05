const PROFILES_KEY = "bright-ideas-profiles";
const CURRENT_KEY = "bright-ideas-current-user";
const GUEST = "guest"; // used when nobody is logged in (testing without login)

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

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(PROFILES_KEY)) || {};
  } catch {
    return {};
  }
}

function writeAll(all) {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(all));
    return true;
  } catch {
    return false; // storage full or unavailable
  }
}

function currentKey() {
  try {
    return localStorage.getItem(CURRENT_KEY) || GUEST;
  } catch {
    return GUEST;
  }
}

function setCurrent(key) {
  try {
    localStorage.setItem(CURRENT_KEY, key);
  } catch {
    /* ignore */
  }
}

/* ---------- read / update the current user's profile ---------- */

export function loadProfile() {
  return { ...emptyProfile, ...(readAll()[currentKey()] || {}) };
}

// merges the given fields into the current user's profile
export function saveStoredProfile(changes) {
  const all = readAll();
  const key = currentKey();
  all[key] = { ...emptyProfile, ...(all[key] || {}), ...changes };
  return writeAll(all);
}

/* ---------- sign up / log in / log out ---------- */

// Sign-up form: { fullName, alias, email }
export function signUpProfile({ fullName, alias, email }) {
  const key = normalize(email);
  const all = readAll();
  all[key] = {
    ...emptyProfile,
    ...(all[key] || {}),
    name: (fullName || "").trim(),
    alias: (alias || "").trim(),
    email: (email || "").trim(),
  };
  writeAll(all);
  setCurrent(key);
}

// Login form: { email } (+ fullName / alias if your backend returns them)
export function logInProfile({ email, fullName, alias }) {
  const key = normalize(email);
  const all = readAll();
  const existing = all[key] || {};
  all[key] = {
    ...emptyProfile,
    ...existing,
    email: (email || "").trim(),
    name: fullName || existing.name || key.split("@")[0],
    alias: alias || existing.alias || "",
  };
  writeAll(all);
  setCurrent(key);
}

export function logOutProfile() {
  try {
    localStorage.removeItem(CURRENT_KEY);
  } catch {
    /* ignore */
  }
}


/* ---------- who is who ---------- */

// the key of the logged-in user (their email, or "guest")
export function getCurrentKey() {
  return currentKey();
}

// the profile of any user (used to show the author of an idee)
export function getProfileByKey(key) {
  return { ...emptyProfile, ...(readAll()[key] || {}) };
}

/* ---------- small helpers ---------- */

export function getDisplayName(profile) {
  return profile.name || profile.alias || "Nouvel utilisateur";
}

export function getInitial(name) {
  return (name || "").trim().charAt(0).toUpperCase() || "?";
}

// Shrinks a photo so it can be saved in the browser (returns a data URL)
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