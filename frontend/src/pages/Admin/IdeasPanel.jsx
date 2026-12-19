import React, { useState } from "react";
import styles from "./Admin.module.css";
import { ConfirmModal, Feedback } from "./AdminCommon";
import { useAdminList } from "./useAdminList";
import { getIdeas, deleteIdea, formatAdminDate } from "../../services/adminService";

// Cas d'utilisation : Modérer les idées (consulter, supprimer)
function IdeasPanel({ onChanged }) {
  const { items, loading, error, notice, perform } = useAdminList(getIdeas);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(null);

  const filtered = items.filter((i) =>
    `${i.title} ${i.category} ${i.authorName}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const confirm = async () => {
    const idea = pending;
    setPending(null);
    await perform(() => deleteIdea(idea.id), "L'idée a été supprimée.");
    onChanged();
  };

  return (
    <section>
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="Rechercher une idée, une catégorie ou un auteur…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Feedback
        loading={loading}
        error={error}
        notice={notice}
        empty={filtered.length === 0 ? "Aucune idée à modérer." : ""}
      />

      <div className={styles.cards}>
        {filtered.map((i) => (
          <article key={i.id} className={styles.card}>
            <div className={styles.cardHead}>
              <h4>{i.title}</h4>
              {i.category && <span className={styles.tag}>{i.category}</span>}
            </div>
            <p className={styles.cardText}>{i.description}</p>
            <div className={styles.cardMeta}>
              Par {i.authorName || "Inconnu"} · {formatAdminDate(i.createdAt)} · ♥ {i.likes} · 💬{" "}
              {i.commentsCount}
            </div>
            <button className={styles.btnDanger} onClick={() => setPending(i)}>
              Supprimer l'idée
            </button>
          </article>
        ))}
      </div>

      {pending && (
        <ConfirmModal
          title="Supprimer l'idée"
          message={`« ${pending.title} » et tous ses commentaires seront supprimés définitivement.`}
          confirmLabel="Supprimer"
          danger
          onConfirm={confirm}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  );
}

export default IdeasPanel;
