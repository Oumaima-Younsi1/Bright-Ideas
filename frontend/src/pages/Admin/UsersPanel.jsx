import React, { useState } from "react";
import styles from "./Admin.module.css";
import { ConfirmModal, Feedback } from "./AdminCommon";
import { useAdminList } from "./useAdminList";
import {
  getUsers,
  blockUser,
  unblockUser,
  deleteUser,
  formatAdminDate,
} from "../../services/adminService";

// Cas d'utilisation : Gérer les utilisateurs
// (consulter la liste, bloquer, débloquer, supprimer)
function UsersPanel({ onChanged }) {
  const { items, loading, error, notice, perform } = useAdminList(getUsers);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [pending, setPending] = useState(null); // { type, user }

  const filtered = items.filter((u) => {
    const text = `${u.name} ${u.alias} ${u.email}`.toLowerCase();
    const matchText = text.includes(search.trim().toLowerCase());
    const matchStatus =
      status === "all" || (status === "blocked" ? u.blocked : !u.blocked);
    return matchText && matchStatus;
  });

  const confirm = async () => {
    const { type, user } = pending;
    setPending(null);
    if (type === "block") {
      await perform(() => blockUser(user.id), `${user.name} a été bloqué.`);
    } else if (type === "unblock") {
      await perform(() => unblockUser(user.id), `${user.name} a été débloqué.`);
    } else {
      await perform(() => deleteUser(user.id), `${user.name} a été supprimé.`);
    }
    onChanged();
  };

  const texts = {
    block: ["Bloquer l'utilisateur", "Il ne pourra plus se connecter tant qu'il n'est pas débloqué.", "Bloquer"],
    unblock: ["Débloquer l'utilisateur", "Il pourra de nouveau se connecter.", "Débloquer"],
    delete: ["Supprimer l'utilisateur", "Son compte, ses idées et ses commentaires seront supprimés définitivement.", "Supprimer"],
  };

  return (
    <section>
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="Rechercher par nom, alias ou email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={styles.select}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">Tous</option>
          <option value="active">Actifs</option>
          <option value="blocked">Bloqués</option>
        </select>
      </div>

      <Feedback
        loading={loading}
        error={error}
        notice={notice}
        empty={filtered.length === 0 ? "Aucun utilisateur trouvé." : ""}
      />

      {filtered.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Alias</th>
                <th>Email</th>
                <th>Inscrit le</th>
                <th>Idées</th>
                <th>Comm.</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.alias}</td>
                  <td>{u.email}</td>
                  <td>{formatAdminDate(u.createdAt)}</td>
                  <td>{u.ideasCount}</td>
                  <td>{u.commentsCount}</td>
                  <td>
                    <span className={u.blocked ? styles.badgeBlocked : styles.badgeActive}>
                      {u.blocked ? "Bloqué" : "Actif"}
                    </span>
                  </td>
                  <td>
                    <div className={styles.actions}>
                      {u.blocked ? (
                        <button
                          className={styles.btnPrimary}
                          onClick={() => setPending({ type: "unblock", user: u })}
                        >
                          Débloquer
                        </button>
                      ) : (
                        <button
                          className={styles.btnWarn}
                          onClick={() => setPending({ type: "block", user: u })}
                        >
                          Bloquer
                        </button>
                      )}
                      <button
                        className={styles.btnDanger}
                        onClick={() => setPending({ type: "delete", user: u })}
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pending && (
        <ConfirmModal
          title={texts[pending.type][0]}
          message={`${pending.user.name} (${pending.user.email}) — ${texts[pending.type][1]}`}
          confirmLabel={texts[pending.type][2]}
          danger={pending.type === "delete"}
          onConfirm={confirm}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  );
}

export default UsersPanel;
