import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./Admin.module.css";
import logo from "../../assets/logo.png";
import UsersPanel from "./UsersPanel";
import IdeasPanel from "./IdeasPanel";
import CommentsPanel from "./CommentsPanel";
import ReportsPanel from "./ReportsPanel";
import { adminLogout, getAdminSession, getStats } from "../../services/adminService";

const TABS = [
  { key: "users", label: "Gérer les utilisateurs", icon: "👥" },
  { key: "ideas", label: "Modérer les idées", icon: "💡" },
  { key: "comments", label: "Modérer les commentaires", icon: "💬" },
  { key: "reports", label: "Signalements", icon: "🚩" },
];

// Interface spécialisée pour l'administrateur
function AdminDashboard() {
  const navigate = useNavigate();
  const session = getAdminSession();
  const [tab, setTab] = useState("users");
  const [stats, setStats] = useState(null);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await getStats());
    } catch {
      /* l'erreur est affichée par les panneaux */
    }
  }, []);

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await adminLogout();
    navigate("/", { replace: true });
  };

  const statCards = stats
    ? [
        ["Utilisateurs", stats.users],
        ["Bloqués", stats.blockedUsers],
        ["Idées", stats.ideas],
        ["Commentaires", stats.comments],
        ["Signalements en attente", stats.pendingReports],
      ]
    : [];

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <img src={logo} alt="Bright Ideas" />
          <span>Espace Admin</span>
        </div>

        <nav className={styles.nav}>
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`${styles.navItem} ${tab === t.key ? styles.navActive : ""}`}
              onClick={() => setTab(t.key)}
            >
              <span>{t.icon}</span> {t.label}
            </button>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <small>{session ? session.email : ""}</small>
          <button className={styles.logoutBtn} onClick={handleLogout}>
            Déconnexion
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <h1>{TABS.find((t) => t.key === tab).label}</h1>

        <div className={styles.stats}>
          {statCards.map(([label, value]) => (
            <div key={label} className={styles.statCard}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>

        {/* key = tab : le panneau est rechargé à chaque changement d'onglet */}
        {tab === "users" && <UsersPanel key="users" onChanged={refreshStats} />}
        {tab === "ideas" && <IdeasPanel key="ideas" onChanged={refreshStats} />}
        {tab === "comments" && <CommentsPanel key="comments" onChanged={refreshStats} />}
        {tab === "reports" && <ReportsPanel key="reports" onChanged={refreshStats} />}
      </main>
    </div>
  );
}

export default AdminDashboard;
