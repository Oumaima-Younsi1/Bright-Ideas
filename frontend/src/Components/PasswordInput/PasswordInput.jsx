import React, { useState } from "react";
import styles from "./PasswordInput.module.css";

// Champ mot de passe avec un bouton œil pour afficher / cacher le texte.
// Accepte les mêmes propriétés qu'un <input> (id, value, onChange, className, placeholder, required…).
function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.wrapper}>
      <input
        {...props}
        type={visible ? "text" : "password"}
        style={{ ...props.style, paddingRight: 46 }}
      />

      <button
        type="button"
        className={styles.toggle}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Cacher le mot de passe" : "Afficher le mot de passe"}
        title={visible ? "Cacher le mot de passe" : "Afficher le mot de passe"}
      >
        {visible ? (
          /* œil barré : le mot de passe est visible, clic pour le cacher */
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C5 20 1 12 1 12a18.5 18.5 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          /* œil ouvert : le mot de passe est caché, clic pour l'afficher */
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

export default PasswordInput;
