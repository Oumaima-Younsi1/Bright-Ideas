import { getCurrentKey, loadProfile, getDisplayName } from "./ProfileStorage";

const KEY = "bright-ideas-ideas";
const EVENT = "bright-ideas-changed";

export const CATEGORIES = [
  "Environnement",
  "Technologie",
  "Innovation",
  "Éducation",
  "Santé",
  "Société",
  "Autre",
];

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    return false; // storage full or unavailable
  }
  window.dispatchEvent(new Event(EVENT)); // tells every page to refresh
  return true;
}

const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- read ---------- */

// all idees, newest first
export function loadIdees() {
  return read().sort((a, b) => b.createdAt - a.createdAt);
}

// calls callback whenever idees change (in this page or another tab)
export function subscribeIdees(callback) {
  const onStorage = (e) => {
    if (e.key === KEY || e.key === null) callback();
  };
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

/* ---------- add / edit / delete (own idees only) ---------- */

export function addIdee({ title, category, description, image }) {
  const idee = {
    id: newId(),
    authorKey: getCurrentKey(),
    title: title.trim(),
    category,
    description: description.trim(),
    image: image || "",
    createdAt: Date.now(),
    updatedAt: null,
    likedBy: [],
    savedBy: [],
    comments: [],
  };
  return write([idee, ...read()]) ? idee : null;
}

export function updateIdee(id, { title, category, description, image }) {
  const list = read();
  const index = list.findIndex((i) => i.id === id);
  if (index === -1 || list[index].authorKey !== getCurrentKey()) return false;

  list[index] = {
    ...list[index],
    title: title.trim(),
    category,
    description: description.trim(),
    image: image || "",
    updatedAt: Date.now(),
  };
  return write(list);
}

export function deleteIdee(id) {
  const list = read();
  const idee = list.find((i) => i.id === id);
  if (!idee || idee.authorKey !== getCurrentKey()) return false;
  return write(list.filter((i) => i.id !== id));
}

/* ---------- likes, saved idees, comments (anyone can do these) ---------- */

function toggleIn(id, field) {
  const me = getCurrentKey();
  const list = read().map((idee) => {
    if (idee.id !== id) return idee;
    const has = idee[field].includes(me);
    return {
      ...idee,
      [field]: has ? idee[field].filter((k) => k !== me) : [...idee[field], me],
    };
  });
  return write(list);
}

export const toggleLike = (id) => toggleIn(id, "likedBy");
export const toggleSave = (id) => toggleIn(id, "savedBy");

export function addComment(id, text) {
  const comment = {
    id: newId(),
    authorKey: getCurrentKey(),
    authorName: getDisplayName(loadProfile()),
    text: text.trim(),
    createdAt: Date.now(),
  };
  const list = read().map((idee) =>
    idee.id === id ? { ...idee, comments: [...idee.comments, comment] } : idee
  );
  return write(list);
}

/* ---------- helper ---------- */

export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}