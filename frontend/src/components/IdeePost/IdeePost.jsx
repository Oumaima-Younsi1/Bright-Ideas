import React, { useState } from "react";
import { Link } from "react-router-dom";
import styles from "./IdeePost.module.css";
import {
  toggleLike,
  toggleSave,
  addComment,
  formatDate,
} from "../../services/IdeeStorage";
import { getInitial } from "../../services/ProfileStorage";
import { isLoggedIn } from "../../services/authService";

/* Photo, or the first letter of the name when there is no photo */
function Avatar({ src, name, className }) {
  if (src) return <img className={className} src={src} alt="" />;
  return (
    <span
      className={`${className} ${styles["avatar-fallback"]}`}
      aria-hidden="true"
    >
      {getInitial(name)}
    </span>
  );
}

/*
  One idee, shown like a social-media post.
  - me:           key (email) of the logged-in user (vide pour un visiteur)
  - onEdit/onDelete: only used when the idee belongs to the logged-in user
*/
function IdeePost({
  idee,
  me,
  authorName,
  authorAvatar,
  viewerAvatar,
  onEdit,
  onDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draft, setDraft] = useState("");

  // Mode visiteur : lecture seule
  const loggedIn = isLoggedIn();

  const isMine = loggedIn && idee.authorKey === me;
  const liked = loggedIn && idee.likedBy.includes(me);
  const saved = loggedIn && idee.savedBy.includes(me);
  const count = idee.comments.length;

  const submitComment = (event) => {
    event.preventDefault();
    if (!loggedIn || !draft.trim()) return;
    addComment(idee.id, draft);
    setDraft("");
  };

  return (
    <article className={styles["post"]}>
      <header className={styles["post-head"]}>
        <Avatar
          src={authorAvatar}
          name={authorName}
          className={styles["post-avatar"]}
        />
        <div className={styles["post-author"]}>
          <strong>{authorName}</strong>
          <span>
            {formatDate(idee.createdAt)} · {idee.category}
            {idee.updatedAt ? " · modifiée" : ""}
          </span>
        </div>

        {isMine && (onEdit || onDelete) && (
          <div className={styles["post-menu-wrap"]}>
            <button
              type="button"
              className={styles["post-menu"]}
              aria-label="Options"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              ⋯
            </button>
            {menuOpen && (
              <div className={styles["menu-dropdown"]}>
                {onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(idee);
                    }}
                  >
                    ✎ Modifier
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(idee);
                    }}
                  >
                    🗑️ Supprimer
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </header>

      <div className={styles["post-text"]}>
        <h3>{idee.title}</h3>
        <p>{idee.description}</p>
      </div>

      {idee.image && (
        <img className={styles["post-image"]} src={idee.image} alt={idee.title} />
      )}

      <div className={styles["post-stats"]}>
        <span>♥️ {idee.likedBy.length}</span>
        <button type="button" onClick={() => setCommentsOpen(!commentsOpen)}>
          {count} commentaire{count > 1 ? "s" : ""}
        </button>
      </div>

      {loggedIn ? (
        <div className={styles["post-actions"]}>
          <button
            type="button"
            className={liked ? styles["on"] : ""}
            aria-pressed={liked}
            onClick={() => toggleLike(idee.id)}
          >
            {liked ? "♥️" : "♡"} J'aime
          </button>
          <button type="button" onClick={() => setCommentsOpen(!commentsOpen)}>
            ✎ Commenter
          </button>
          <button
            type="button"
            className={saved ? styles["on"] : ""}
            aria-pressed={saved}
            onClick={() => toggleSave(idee.id)}
          >
            {saved ? "★" : "☆"} Sauvegarder
          </button>
        </div>
      ) : (
        <p className={styles["visitor-note"]}>
          <Link to="/">Connectez-vous</Link> pour aimer, commenter ou sauvegarder
          cette idée.
        </p>
      )}

      {commentsOpen && (
        <div className={styles["comments"]}>
          {idee.comments.map((c) => (
            <div className={styles["comment"]} key={c.id}>
              <Avatar
                src={loggedIn && c.authorKey === me ? viewerAvatar : ""}
                name={c.authorName}
                className={styles["comment-avatar"]}
              />
              <div className={styles["comment-text"]}>
                <strong>{c.authorName}</strong>
                <span>{c.text}</span>
              </div>
            </div>
          ))}

          {loggedIn && (
            <form className={styles["comment-form"]} onSubmit={submitComment}>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Écrire un commentaire..."
                aria-label="Écrire un commentaire"
                maxLength={300}
              />
              <button type="submit">Publier</button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

export default IdeePost;