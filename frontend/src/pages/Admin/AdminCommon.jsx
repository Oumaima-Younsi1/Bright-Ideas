import React from "react";
import styles from "./Admin.module.css";

/* Boîte de confirmation avant une action sensible */
export function ConfirmModal({ title, message, confirmLabel, danger, onConfirm, onCancel }) {
  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className={styles.modalActions}>
          <button className={styles.btnGhost} onClick={onCancel}>
            Annuler
          </button>
          <button
            className={danger ? styles.btnDanger : styles.btnPrimary}
            onClick={onConfirm}
          >
            {confirmLabel || "Confirmer"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Feedback({ loading, error, notice, empty }) {
  return (
    <>
      {error && <div className={`${styles.alert} ${styles.alertError}`}>{error}</div>}
      {notice && <div className={`${styles.alert} ${styles.alertSuccess}`}>{notice}</div>}
      {loading && <p className={styles.muted}>Chargement…</p>}
      {!loading && !error && empty && <p className={styles.muted}>{empty}</p>}
    </>
  );
}
