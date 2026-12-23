// Liste d'amis : stockée dans MongoDB (champ "friends" de l'utilisateur).
// Un cache en mémoire, rempli par hydrateFriends(), permet de lire la liste
// de façon synchrone ; chaque modification est envoyée au backend.
import { api, getToken } from "./api";

const EVENT = "bright-ideas-friends-changed";

let friends = []; // mes amis (profils publics)
let suggestions = []; // les autres utilisateurs que je peux ajouter

const normalize = (email) => (email || "").trim().toLowerCase();

function setLists(nextFriends, nextSuggestions) {
  friends = nextFriends;
  suggestions = nextSuggestions;
  window.dispatchEvent(new Event(EVENT));
}

// charge les amis et les suggestions depuis MongoDB
export async function hydrateFriends() {
  if (!getToken()) return;
  const [mine, all, sent] = await Promise.all([
    api("/social/friends"),
    api("/social/friends/suggestions"),
    api("/social/friends/sent"),
  ]);
  const others = (all || []).map((p) => ({
    ...p,
    requested: (sent || []).includes(normalize(p.email)),
  }));
  const next = JSON.stringify([mine, others]);
  if (next !== JSON.stringify([friends, suggestions])) {
    setLists(mine || [], others || []);
  }
}

export const loadFriends = () => friends;
export const loadSuggestions = () => suggestions;

export const isFriend = (email) =>
  friends.some((f) => normalize(f.email) === normalize(email));

export function subscribeFriends(callback) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

const query = (email) => `?email=${encodeURIComponent(email)}`;

// envoie une invitation : l'amitié n'existe qu'après acceptation
export async function addFriend(email) {
  await api(`/social/friends${query(email)}`, { method: "POST" });
  await hydrateFriends();
}

// répond à une invitation reçue (action = "accept" ou "refuse")
export async function answerRequest(email, action) {
  await api(`/social/friends/${action}${query(email)}`, { method: "POST" });
  await hydrateFriends();
}

// retire un ami
export async function removeFriend(email) {
  const person = friends.find((f) => normalize(f.email) === normalize(email));
  if (person) {
    setLists(
      friends.filter((f) => f !== person),
      [...suggestions, person]
    );
  }
  try {
    await api(`/social/friends${query(email)}`, { method: "DELETE" });
  } catch (err) {
    await hydrateFriends().catch(() => {});
    throw err;
  }
}

// vide le cache à la déconnexion
export function clearFriends() {
  friends = [];
  suggestions = [];
}
