import React, { useState } from "react";
import styles from "./Admin.module.css";
import { ConfirmModal, Feedback } from "./AdminCommon";
import { useAdminList } from "./useAdminList";
import { getComments, deleteComment, formatAdminDate } from "../../services/adminService";

// Cas d'utilisation : Modérer les commentaires (consulter, supprimer)
function CommentsPanel({ onChanged }) {
  const { items, loading, error, notice, perform } = useAdminList(getComments);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(null);

  const filtered = items.filter((c) =>
    `${c.text} ${c.authorName} ${c.ideaTitle}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const confirm = async () => {
    const comment = pending;
    setPending(null);
    await perform(() => deleteComment(comment.id), "Le commentaire a été supprimé.");
    onChanged();
  };

  return (
    <section>
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="Rechercher dans les commentaires…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Feedback
        loading={loading}
        error={error}
        notice={notice}
        empty={filtered.length === 0 ? "Aucun commentaire à modérer." : ""}
      />

      {filtered.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Auteur</th>
                <th>Commentaire</th>
                <th>Idée</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>{c.authorName || "Inconnu"}</td>
                  <td className={styles.wrap}>{c.text}</td>
                  <td>{c.ideaTitle}</td>
                  <td>{formatAdminDate(c.createdAt)}</td>
                  <td>
                    <button className={styles.btnDanger} onClick={() => setPending(c)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pending && (
        <ConfirmModal
          title="Supprimer le commentaire"
          message={`Le commentaire de ${pending.authorName || "cet utilisateur"} sera supprimé définitivement.`}
          confirmLabel="Supprimer"
          danger
          onConfirm={confirm}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  );
}

export default CommentsPanel;
