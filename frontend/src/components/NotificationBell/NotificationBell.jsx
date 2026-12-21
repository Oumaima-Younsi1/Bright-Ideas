import { Link } from "react-router-dom";
import styles from "./NotificationBell.module.css";
import { useUnreadCount } from "../../services/NotificationStorage.js";

// Cloche de la barre du haut : mène à la page Notifications et affiche
// le nombre de notifications non lues (mis à jour automatiquement).
function NotificationBell() {
  const unreadCount = useUnreadCount();

  const label =
    unreadCount > 0
      ? `Notifications (${unreadCount} non lue${unreadCount > 1 ? "s" : ""})`
      : "Notifications";

  return (
    <Link
      to="/notifications"
      className={styles["bell"]}
      aria-label={label}
      title={label}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </svg>

      {unreadCount > 0 && (
        <span className={styles["badge"]} aria-hidden="true">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </Link>
  );
}

export default NotificationBell;
