import React, { useEffect, useRef, useState } from "react";
import styles from "./IdeeForm.module.css";
import { CATEGORIES, addIdee, updateIdee } from "../../services/IdeeStorage";
import { resizeImage } from "../../services/ProfileStorage";

const MAX_IMAGE_MB = 5;

/*
  Form to add an idee (idee = null) or edit one of your idees (idee = the idee).
  It saves by itself, then calls onClose().
*/
function IdeeForm({ idee = null, onClose }) {
  const editing = Boolean(idee);

  const [title, setTitle] = useState(idee?.title || "");
  const [category, setCategory] = useState(idee?.category || CATEGORIES[0]);
  const [description, setDescription] = useState(idee?.description || "");
  const [image, setImage] = useState(idee?.image || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  const categories = CATEGORIES.includes(category)
    ? CATEGORIES
    : [category, ...CATEGORIES];

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choisis un fichier image (JPG, PNG, WebP…).");
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setError(`L'image doit faire moins de ${MAX_IMAGE_MB} Mo.`);
      return;
    }

    setError("");
    setBusy(true);
    try {
      setImage(await resizeImage(file, 1000, 0.78));
    } catch {
      setError("Impossible de lire cette image.");
    }
    setBusy(false);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError("Le titre et la description sont obligatoires.");
      return;
    }

    const data = { title, category, description, image };
    const saved = editing ? updateIdee(idee.id, data) : addIdee(data);

    if (!saved) {
      setError(
        "Impossible d'enregistrer : l'espace de stockage du navigateur est plein. Essaie avec une image plus petite ou supprime d'anciennes idées."
      );
      return;
    }
    onClose();
  };

  return (
    <div className={styles["backdrop"]} onClick={onClose}>
      <form
        className={styles["modal"]}
        role="dialog"
        aria-modal="true"
        aria-labelledby="idee-form-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <h2 id="idee-form-title">
          {editing ? "Modifier mon idée" : "Partager une idée"}
        </h2>

        <label>
          Titre
          <input
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : Une ville plus verte grâce aux technologies"
            autoFocus
            required
          />
        </label>

        <label>
          Catégorie
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Description
          <textarea
            rows={5}
            value={description}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explique ton idée en quelques phrases..."
            required
          />
          <span className={styles["count"]}>{description.length}/500</span>
        </label>

        <div className={styles["image-field"]}>
          <span className={styles["field-label"]}>Image (facultatif)</span>

          {image && (
            <img className={styles["preview"]} src={image} alt="Aperçu" />
          )}

          <div className={styles["image-buttons"]}>
            <button
              type="button"
              className={styles["ghost"]}
              onClick={() => fileInput.current?.click()}
              disabled={busy}
            >
              📷 {image ? "Changer l'image" : "Ajouter une image"}
            </button>
            {image && (
              <button
                type="button"
                className={styles["ghost"]}
                onClick={() => setImage("")}
              >
                Retirer
              </button>
            )}
          </div>

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={handleFile}
          />
        </div>

        {error && (
          <p className={styles["error"]} role="alert">
            {error}
          </p>
        )}

        <div className={styles["buttons"]}>
          <button type="submit" disabled={busy}>
            {editing ? "Enregistrer" : "Publier"}
          </button>
          <button type="button" className={styles["ghost"]} onClick={onClose}>
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
}

/* Small "are you sure?" window, used before deleting an idee */
export function ConfirmDialog({
  title,
  text,
  confirmLabel = "Supprimer",
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div className={styles["backdrop"]} onClick={onCancel}>
      <div
        className={`${styles["modal"]} ${styles["small"]}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title">{title}</h2>
        <p className={styles["confirm-text"]}>{text}</p>
        <div className={styles["buttons"]}>
          <button type="button" className={styles["danger"]} onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className={styles["ghost"]} onClick={onCancel}>
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

export default IdeeForm;