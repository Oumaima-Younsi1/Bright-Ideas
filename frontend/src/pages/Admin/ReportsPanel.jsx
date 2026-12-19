import React, { useState } from "react";
import styles from "./Admin.module.css";
import { ConfirmModal, Feedback } from "./AdminCommon";
import { useAdminList } from "./useAdminList";
import { getReports, treatReport, formatAdminDate } from "../../services/adminService";

// Cas d'utilisation : Traiter un signalement
// (supprimer le contenu signalé ou rejeter le signalement)
function ReportsPanel({ onChanged }) {
  const { items, loading, error, notice, perform } = useAdminList(getReports);
  const [filter, setFilter] = useState("EN_ATTENTE");
  const [pending, setPending] = useState(null); // { report, action }

  const filtered = items.filter((r) => filter === "all" || r.status === filter);

  const confirm = async () => {
    const { report, action } = pending;
    setPending(null);
    await perform(
      () => treatReport(report.id, action),
      action === "SUPPRIMER" ? "Contenu supprimé, signalement traité." : "Signalement rejeté."
    );
    onChanged();
  };

  return (
    <section>
      <div className={styles.toolbar}>
        <select
          className={styles.select}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="EN_ATTENTE">En attente</option>
          <option value="TRAITE">Traités</option>
          <option value="all">Tous</option>
        </select>
      </div>

      <Feedback
        loading={loading}
        error={error}
        notice={notice}
        empty={filtered.length === 0 ? "Aucun signalement." : ""}
      />

      <div className={styles.cards}>
        {filtered.map((r) => (
          <article key={r.id} className={styles.card}>
            <div className={styles.cardHead}>
              <h4>{r.targetType === "IDEA" ? "Idée signalée" : "Commentaire signalé"}</h4>
              <span className={r.status === "TRAITE" ? styles.badgeActive : styles.badgeBlocked}>
                {r.status === "TRAITE" ? "Traité" : "En attente"}
              </span>
            </div>
            {r.targetPreview && <p className={styles.cardText}>« {r.targetPreview} »</p>}
            <p className={styles.cardText}>
              <strong>Motif :</strong> {r.reason}
            </p>
            <div className={styles.cardMeta}>
              Signalé par {r.reporterName || "Anonyme"} · {formatAdminDate(r.createdAt)}
            </div>
            {r.status === "TRAITE" ? (
              <div className={styles.cardMeta}>
                {r.decision} · {formatAdminDate(r.treatedAt)}
              </div>
            ) : (
              <div className={styles.actions}>
                <button
                  className={styles.btnDanger}
                  onClick={() => setPending({ report: r, action: "SUPPRIMER" })}
                >
                  Supprimer le contenu
                </button>
                <button
                  className={styles.btnGhost}
                  onClick={() => setPending({ report: r, action: "IGNORER" })}
                >
                  Ignorer
                </button>
              </div>
            )}
          </article>
        ))}
      </div>

      {pending && (
        <ConfirmModal
          title={pending.action === "SUPPRIMER" ? "Supprimer le contenu signalé" : "Ignorer le signalement"}
          message={
            pending.action === "SUPPRIMER"
              ? "Le contenu signalé sera supprimé définitivement."
              : "Le signalement sera marqué comme traité sans supprimer le contenu."
          }
          confirmLabel={pending.action === "SUPPRIMER" ? "Supprimer" : "Ignorer"}
          danger={pending.action === "SUPPRIMER"}
          onConfirm={confirm}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  );
}

export default ReportsPanel;
