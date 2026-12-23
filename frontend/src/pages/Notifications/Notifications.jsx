import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./Notifications.module.css";

import { answerRequest } from "../../services/FriendStorage.js";
import { getInitial } from "../../services/ProfileStorage.js";
import {
  loadNotifications,
  subscribeNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearNotifications,
} from "../../services/NotificationStorage.js";

const TYPES = {
  friend_request: { icon: "👤", label: "Invitations", text: "vous a envoyé une invitation" },
  friend_accept: { icon: "✓", label: "Acceptations", text: "a accepté votre invitation" },
  reply: { icon: "↩", label: "Réponses", text: "a répondu à votre commentaire sur" },
  like: { icon: "♥", label: "J'aime", text: "a aimé votre idée" },
  comment: { icon: "✎", label: "Commentaires", text: "a commenté votre idée" },
  save: {
    icon: "★",
    label: "Favoris",
    text: "a ajouté votre idée à ses favoris",
  },
};

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function timeAgo(timestamp, now) {
  const diff = Math.max(0, now - timestamp);
  if (diff < MINUTE) return "à l'instant";
  if (diff < HOUR) return `il y a ${Math.floor(diff / MINUTE)} min`;
  if (diff < DAY) return `il y a ${Math.floor(diff / HOUR)} h`;
  if (diff < 2 * DAY) return "hier";
  if (diff < 7 * DAY) return `il y a ${Math.floor(diff / DAY)} jours`;
  return new Date(timestamp).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function groupLabel(timestamp, now) {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const t = startOfToday.getTime();

  if (timestamp >= t) return "Aujourd'hui";
  if (timestamp >= t - DAY) return "Hier";
  if (timestamp >= t - 6 * DAY) return "Cette semaine";
  return "Plus ancien";
}

const GROUP_ORDER = ["Aujourd'hui", "Hier", "Cette semaine", "Plus ancien"];

function Notifications() {
  const [items, setItems] = useState(loadNotifications);
  const [tab, setTab] = useState("all"); // all | unread
  const [type, setType] = useState("all"); // all | like | comment | save
  const [confirmClear, setConfirmClear] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    return subscribeNotifications(() => setItems(loadNotifications()));
  }, []);

  // keeps "il y a 5 min" up to date
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(timer);
  }, []);

  const unread = items.filter((n) => !n.read).length;

  const visible = useMemo(
    () =>
      items.filter(
        (n) =>
          (tab === "all" || !n.read) && (type === "all" || n.type === type)
      ),
    [items, tab, type]
  );

  const groups = useMemo(() => {
    const map = {};
    visible.forEach((n) => {
      (map[groupLabel(n.createdAt, now)] ||= []).push(n);
    });
    return GROUP_ORDER.filter((g) => map[g]).map((g) => ({
      label: g,
      list: map[g],
    }));
  }, [visible, now]);

  const countByType = (t) => items.filter((n) => n.type === t).length;

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link to="/acceuil" className={styles.back}>
          ← Retour à l'accueil
        </Link>

        <div className={styles.titleRow}>
          <div>
            <h1>Notifications</h1>
            <p>
              {unread > 0
                ? `${unread} notification${unread > 1 ? "s" : ""} non lue${
                    unread > 1 ? "s" : ""
                  }`
                : "Vous êtes à jour."}
            </p>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.ghost}
              disabled={unread === 0}
              onClick={() => markAllAsRead()}
            >
              ✓ Tout marquer comme lu
            </button>

            {confirmClear ? (
              <span className={styles.confirm}>
                Tout effacer ?
                <button
                  type="button"
                  className={styles.danger}
                  onClick={() => {
                    clearNotifications();
                    setConfirmClear(false);
                  }}
                >
                  Oui
                </button>
                <button
                  type="button"
                  className={styles.ghost}
                  onClick={() => setConfirmClear(false)}
                >
                  Annuler
                </button>
              </span>
            ) : (
              <button
                type="button"
                className={styles.ghost}
                disabled={items.length === 0}
                onClick={() => setConfirmClear(true)}
              >
                🗑 Tout effacer
              </button>
            )}
          </div>
        </div>
      </header>

      <main className={styles.content}>
        <div className={styles.toolbar}>
          <div className={styles.tabs} role="group" aria-label="Affichage">
            <button
              type="button"
              className={tab === "all" ? styles.tabOn : ""}
              aria-pressed={tab === "all"}
              onClick={() => setTab("all")}
            >
              Toutes <span>{items.length}</span>
            </button>
            <button
              type="button"
              className={tab === "unread" ? styles.tabOn : ""}
              aria-pressed={tab === "unread"}
              onClick={() => setTab("unread")}
            >
              Non lues <span>{unread}</span>
            </button>
          </div>

          <div className={styles.chips} role="group" aria-label="Type">
            <button
              type="button"
              className={type === "all" ? styles.chipOn : ""}
              aria-pressed={type === "all"}
              onClick={() => setType("all")}
            >
              Tous
            </button>
            {Object.entries(TYPES).map(([id, t]) => (
              <button
                key={id}
                type="button"
                className={type === id ? styles.chipOn : ""}
                aria-pressed={type === id}
                onClick={() => setType(id)}
              >
                {t.icon} {t.label} <span>{countByType(id)}</span>
              </button>
            ))}
          </div>
        </div>

        {items.length === 0 ? (
          <div className={styles.empty}>
            <span aria-hidden="true">🔔</span>
            <strong>Aucune notification pour l'instant</strong>
            <p>
              Vous serez prévenu quand quelqu'un aime, commente ou ajoute
              une de vos idées à ses favoris.
            </p>
          </div>
        ) : visible.length === 0 ? (
          <div className={styles.empty}>
            <span aria-hidden="true">✓</span>
            <strong>Rien à afficher avec ce filtre</strong>
            <p>Essayez « Toutes » ou un autre type de notification.</p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.label} className={styles.group}>
              <h2>{group.label}</h2>

              <ul className={styles.list}>
                {group.list.map((n) => {
                  const meta = TYPES[n.type] || TYPES.like;

                  return (
                    <li
                      key={n.id}
                      className={`${styles.item} ${
                        n.read ? "" : styles.unread
                      }`}
                    >
                      <button
                        type="button"
                        className={styles.main}
                        onClick={() => markAsRead(n.id)}
                        title={n.read ? "" : "Marquer comme lue"}
                      >
                        <span className={styles.who}>
                          <span className={styles.avatar}>
                            {n.fromAvatar ? (
                              <img src={n.fromAvatar} alt="" />
                            ) : (
                              getInitial(n.fromName)
                            )}
                          </span>
                          <span
                            className={`${styles.kind} ${styles[n.type] || ""}`}
                            aria-hidden="true"
                          >
                            {meta.icon}
                          </span>
                        </span>

                        <span className={styles.body}>
                          <span className={styles.line}>
                            <strong>{n.fromName}</strong> {meta.text}{" "}
                            {n.ideaTitle && <em>« {n.ideaTitle} »</em>}
                          </span>

                          {n.text && (
                            <span className={styles.quote}>« {n.text} »</span>
                          )}

                          <span className={styles.time}>
                            {timeAgo(n.createdAt, now)}
                          </span>
                        </span>

                        {!n.read && (
                          <span
                            className={styles.dot}
                            role="img"
                            aria-label="Non lue"
                          />
                        )}
                      </button>

                      {n.type === "friend_request" &&
                        ["accept", "refuse"].map((action) => (
                          <button
                            key={action}
                            type="button"
                            className={styles.view}
                            onClick={() =>
                              answerRequest(n.fromKey, action)
                                .then(() => deleteNotification(n.id))
                                .catch((err) => window.alert(err.message))
                            }
                          >
                            {action === "accept" ? "Accepter" : "Refuser"}
                          </button>
                        ))}

                      <Link
                        to="/profile"
                        className={styles.view}
                        onClick={() => markAsRead(n.id)}
                      >
                        Voir
                      </Link>

                      <button
                        type="button"
                        className={styles.remove}
                        aria-label="Supprimer cette notification"
                        title="Supprimer"
                        onClick={() => deleteNotification(n.id)}
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </main>
    </div>
  );
}

export default Notifications;
