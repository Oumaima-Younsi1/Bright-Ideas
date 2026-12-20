// Notifications : stockées dans MongoDB (collection "notifications").
// Elles sont créées automatiquement par le backend quand quelqu'un aime, met en
// favori ou commente une de vos idées. Un cache en mémoire, rempli par
// hydrateNotifications(), permet de les lire de façon synchrone ; chaque action
// (lue, supprimée…) est affichée tout de suite puis envoyée au backend.
import { useSyncExternalStore } from "react";
import { api, getToken } from "./api";
import { getProfileByKey, getDisplayName } from "./ProfileStorage";

const EVENT = "bright-ideas-notifications-changed";

let cache = []; // mes notifications, les plus récentes d'abord
let inflight = 0; // nombre de modifications en cours d'envoi

const toMs = (value) => (value ? new Date(value).getTime() : Date.now());

const normalize = (n) => ({
  ...n,
  text: n.text || "",
  createdAt: toMs(n.createdAt),
  read: Boolean(n.read),
});

function setCache(list) {
  cache = list;
  window.dispatchEvent(new Event(EVENT)); // prévient toutes les pages
}

/* ---------- chargement depuis MongoDB ---------- */

export async function hydrateNotifications() {
  if (!getToken()) return;
  const list = await api("/social/notifications");
  if (inflight > 0) return; // on ne remplace pas une modification en cours
  const next = (list || []).map(normalize);
  if (JSON.stringify(next) !== JSON.stringify(cache)) setCache(next);
}

// envoie une modification au backend ; en cas d'erreur, on recharge l'état réel
function send(request) {
  inflight += 1;
  request()
    .catch(() => {})
    .finally(() => {
      inflight -= 1;
      hydrateNotifications().catch(() => {});
    });
}

// vide le cache à la déconnexion
export function clearNotificationsCache() {
  cache = [];
}

/* ---------- lecture ---------- */

// mes notifications, les plus récentes d'abord, avec le nom et la photo de l'expéditeur
export function loadNotifications() {
  return cache.map((n) => {
    const from = getProfileByKey(n.fromKey);
    return {
      ...n,
      fromName: from.name || from.alias ? getDisplayName(from) : n.fromName || getDisplayName(from),
      fromAvatar: from.avatar,
    };
  });
}

export function countUnread() {
  return cache.filter((n) => !n.read).length;
}

export function subscribeNotifications(callback) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

// nombre de notifications non lues, tenu à jour (utilisé par les menus)
export function useUnreadCount() {
  return useSyncExternalStore(subscribeNotifications, countUnread);
}

/* ---------- actions sur mes notifications ---------- */

export function markAsRead(id) {
  const target = cache.find((n) => n.id === id);
  if (!target || target.read) return true;
  setCache(cache.map((n) => (n.id === id ? { ...n, read: true } : n)));
  send(() => api(`/social/notifications/${id}/read`, { method: "POST" }));
  return true;
}

export function markAllAsRead() {
  if (!cache.some((n) => !n.read)) return true;
  setCache(cache.map((n) => (n.read ? n : { ...n, read: true })));
  send(() => api("/social/notifications/read-all", { method: "POST" }));
  return true;
}

export function deleteNotification(id) {
  if (!cache.some((n) => n.id === id)) return true;
  setCache(cache.filter((n) => n.id !== id));
  send(() => api(`/social/notifications/${id}`, { method: "DELETE" }));
  return true;
}

export function clearNotifications() {
  if (cache.length === 0) return true;
  setCache([]);
  send(() => api("/social/notifications", { method: "DELETE" }));
  return true;
}
