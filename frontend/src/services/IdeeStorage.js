// Idées, likes, sauvegardes et commentaires : stockés dans MongoDB.
// Les fonctions gardent les mêmes noms qu'avant. Un cache en mémoire (rempli par
// hydrateIdees()) permet de les utiliser de façon synchrone ; chaque modification
// est affichée tout de suite puis envoyée au backend.
import { getCurrentKey, loadProfile, getDisplayName } from "./ProfileStorage";
import { api, getToken } from "./api";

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

let cache = [];
let inflight = 0; // nombre de modifications en cours d'envoi

// Mode visiteur : pas de token = lecture seule
const isMember = () => Boolean(getToken());

const toMs = (value) => (value ? new Date(value).getTime() : null);

function normalizeIdee(idee) {
  return {
    ...idee,
    image: idee.image || "",
    createdAt: toMs(idee.createdAt),
    updatedAt: toMs(idee.updatedAt),
    likedBy: idee.likedBy || [],
    savedBy: idee.savedBy || [],
    comments: (idee.comments || []).map((c) => ({
      ...c,
      createdAt: toMs(c.createdAt),
    })),
  };
}

const sorted = (list) => [...list].sort((a, b) => b.createdAt - a.createdAt);

function setCache(list) {
  cache = sorted(list);
  window.dispatchEvent(new Event(EVENT)); // prévient toutes les pages
}

const tempId = () => "tmp-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const isTemp = (id) => String(id).startsWith("tmp-");

/* ---------- chargement depuis MongoDB ---------- */

export async function hydrateIdees() {
  const list = await api("/social/feed");
  if (inflight > 0) return; // on ne remplace pas une modification en cours
  const next = sorted((list || []).map(normalizeIdee));
  if (JSON.stringify(next) !== JSON.stringify(cache)) setCache(next);
}

async function refreshAfterError(message) {
  try {
    await hydrateIdees();
  } catch {
    /* ignore */
  }
  // pas d'alerte pour un visiteur
  if (message && isMember()) window.alert(message);
}

// envoie une modification au backend, puis exécute onDone(résultat)
function send(request, onDone, errorMessage) {
  inflight += 1;
  request()
    .then((result) => {
      inflight -= 1;
      if (onDone) onDone(result);
    })
    .catch((err) => {
      inflight -= 1;
      refreshAfterError(`${errorMessage} (${err.message})`);
    });
}

/* ---------- lecture ---------- */

// toutes les idées, les plus récentes d'abord
export function loadIdees() {
  return cache;
}

// appelle callback à chaque changement des idées
export function subscribeIdees(callback) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

/* ---------- ajouter / modifier / supprimer (ses propres idées) ---------- */

export function addIdee({ title, category, description, image }) {
  if (!isMember()) return null;

  const me = getCurrentKey();
  const idee = {
    id: tempId(),
    authorKey: me,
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
  setCache([idee, ...cache]);

  send(
    () =>
      api("/social/ideas", {
        method: "POST",
        body: { title: idee.title, category, description: idee.description, image: idee.image },
      }),
    (saved) => {
      const real = normalizeIdee(saved);
      setCache(cache.map((i) => (i.id === idee.id ? real : i)));
    },
    "L'idée n'a pas pu être enregistrée"
  );
  return idee;
}

export function updateIdee(id, { title, category, description, image }) {
  if (!isMember()) return false;

  const idee = cache.find((i) => i.id === id);
  if (!idee || idee.authorKey !== getCurrentKey() || isTemp(id)) return false;

  const changes = {
    title: title.trim(),
    category,
    description: description.trim(),
    image: image || "",
  };
  setCache(cache.map((i) => (i.id === id ? { ...i, ...changes, updatedAt: Date.now() } : i)));

  send(
    () => api(`/social/ideas/${id}`, { method: "PUT", body: changes }),
    null,
    "L'idée n'a pas pu être modifiée"
  );
  return true;
}

export function deleteIdee(id) {
  if (!isMember()) return false;

  const idee = cache.find((i) => i.id === id);
  if (!idee || idee.authorKey !== getCurrentKey() || isTemp(id)) return false;

  setCache(cache.filter((i) => i.id !== id));
  send(
    () => api(`/social/ideas/${id}`, { method: "DELETE" }),
    null,
    "L'idée n'a pas pu être supprimée"
  );
  return true;
}

/* ---------- likes, idées sauvegardées, commentaires (membres) ---------- */

function toggleIn(id, field, route) {
  if (!isMember() || isTemp(id)) return false;

  const me = getCurrentKey();
  setCache(
    cache.map((idee) => {
      if (idee.id !== id) return idee;
      const has = idee[field].includes(me);
      return {
        ...idee,
        [field]: has ? idee[field].filter((k) => k !== me) : [...idee[field], me],
      };
    })
  );
  send(() => api(`/social/ideas/${id}/${route}`, { method: "POST" }), null, "Action impossible");
  return true;
}

export const toggleLike = (id) => toggleIn(id, "likedBy", "like");
export const toggleSave = (id) => toggleIn(id, "savedBy", "save");

export function addComment(id, text, parentId = null) {
  if (!isMember() || isTemp(id)) return false;

  const comment = {
    id: tempId(),
    authorKey: getCurrentKey(),
    authorName: getDisplayName(loadProfile()),
    text: text.trim(),
    parentId,
    createdAt: Date.now(),
  };
  setCache(
    cache.map((idee) =>
      idee.id === id ? { ...idee, comments: [...idee.comments, comment] } : idee
    )
  );

  send(
    () => api(`/social/ideas/${id}/comments`, { method: "POST", body: { text: comment.text, parentId } }),
    (saved) => {
      const real = { ...saved, createdAt: toMs(saved.createdAt) };
      setCache(
        cache.map((idee) =>
          idee.id === id
            ? { ...idee, comments: idee.comments.map((c) => (c.id === comment.id ? real : c)) }
            : idee
        )
      );
    },
    "Le commentaire n'a pas pu être enregistré"
  );
  return true;
}

/* ---------- aide ---------- */

export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}