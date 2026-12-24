import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./IdeePost.module.css";
import {
  toggleLike,
  toggleSave,
  addComment,
  formatDate,
} from "../../services/IdeeStorage";
import { getInitial } from "../../services/ProfileStorage";

/* Photo, or the first letter of the name when there is no photo */
function Avatar({ src, name, className }) {
  if (src) return <img className={className} src={src} alt="" />;
  return (
    <span
      className={ `${className} ${styles["avatar-fallback"]}` }
      aria-hidden="true"
    >
      {getInitial(name)}
    </span>
  );
}

const EMOJIS = ["😀", "😂", "😍", "😊", "😉", "😎", "🤔", "😮", "😢", "👍", "👏", "🙏", "💪", "❤️", "🔥", "🎉", "💡", "✨", "🚀", "✅"];

/*
  One idee, shown like a social-media post.
  - me:           key (email) of the logged-in user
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
  readOnly = false,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState(null); // commentaire auquel on répond

  const isMine = idee.authorKey === me;
  const liked = idee.likedBy.includes(me);
  const saved = idee.savedBy.includes(me);
  const count = idee.comments.length;

  const [emojiOpen, setEmojiOpen] = useState(false);
  const inputRef = useRef(null);

  // insère l'emoji à la position du curseur
  const addEmoji = (emoji) => {
    const input = inputRef.current;
    const start = input?.selectionStart ?? draft.length;
    const end = input?.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + emoji + draft.slice(end);
    if (next.length > 300) return;
    setDraft(next);
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const submitComment = (event) => {
    setEmojiOpen(false);
    event.preventDefault();
    if (!draft.trim()) return;
    // les réponses restent sur un seul niveau, sous le commentaire principal
    addComment(idee.id, draft, replyTo ? replyTo.parentId || replyTo.id : null);
    setDraft("");
    setReplyTo(null);
  };

  return (
    <article id={`idee-${idee.id}`} className={styles["post"]}>
      <header className={styles["post-head"]}>
        <Link
          to={isMine ? "/profile" : `/profile/${encodeURIComponent(idee.authorKey)}`}
          title={`Voir le profil de ${authorName}`}
          style={{ display: "contents", color: "inherit", textDecoration: "none" }}
        >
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
        </Link>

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

      {!readOnly && (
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
      )}

      {commentsOpen && (
        <div className={styles["comments"]}>
          {idee.comments
            .filter((c) => !c.parentId || !idee.comments.some((p) => p.id === c.parentId))
            .flatMap((c) => [c, ...idee.comments.filter((r) => r.parentId === c.id)])
            .map((c) => (
              <div
                className={styles["comment"]}
                key={c.id}
                style={c.parentId ? { marginLeft: 40 } : undefined}
              >
                <Avatar
                  src={c.authorKey === me ? viewerAvatar : ""}
                  name={c.authorName}
                  className={styles["comment-avatar"]}
                />
                <div className={styles["comment-text"]}>
                  <strong>{c.authorName}</strong>
                  <span>{c.text}</span>
                  {!readOnly && !String(c.id).startsWith("tmp") && (
                    <button type="button" onClick={() => setReplyTo(c)}>
                      Répondre
                    </button>
                  )}
                </div>
              </div>
            ))}

          {replyTo && (
            <p>
              Réponse à <strong>{replyTo.authorName}</strong>{" "}
              <button type="button" onClick={() => setReplyTo(null)}>Annuler</button>
            </p>
          )}

          {readOnly ? (
            <p>Créez un compte ou connectez-vous pour réagir et commenter.</p>
          ) : (
          <>
          <form className={styles["comment-form"]} onSubmit={submitComment}>
            <button
              type="button"
              onClick={() => setEmojiOpen((open) => !open)}
              aria-label="Ajouter un emoji"
              aria-expanded={emojiOpen}
            >
              😊
            </button>
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Écrire un commentaire..."
              aria-label="Écrire un commentaire"
              maxLength={300}
            />
            <button type="submit">Publier</button>
          </form>
          {emojiOpen && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, padding: "6px 0" }}>
              {EMOJIS.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => addEmoji(emoji)}
                  style={{ border: "none", background: "transparent", fontSize: 22, cursor: "pointer" }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
          </>
          )}
        </div>
      )}
    </article>
  );
}

export default IdeePost;