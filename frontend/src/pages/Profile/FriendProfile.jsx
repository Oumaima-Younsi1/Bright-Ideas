import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./Profile.module.css";
import IdeePost from "../../components/IdeePost/IdeePost";
import { loadIdees, subscribeIdees } from "../../services/IdeeStorage.js";
import {
  getProfileByKey,
  getDisplayName,
  getInitial,
  getCurrentKey,
} from "../../services/ProfileStorage.js";
import { api } from "../../services/api";

// Profil d'un ami, en lecture seule.
function FriendProfile() {
  const key = useParams().email.trim().toLowerCase();
  const [ideas, setIdeas] = useState(loadIdees);
  useEffect(() => subscribeIdees(() => setIdeas(loadIdees())), []);

  const navigate = useNavigate();
  const [tab, setTab] = useState("idees");
  const [sort, setSort] = useState("recent");
  // la liste des profils ne contient pas la couverture : on charge le profil complet
  const [full, setFull] = useState(null);
  useEffect(() => {
    api(`/social/profile?email=${encodeURIComponent(key)}`)
      .then(setFull)
      .catch((err) => console.error("Profil non chargé :", err.message));
  }, [key]);
  const cached = getProfileByKey(key);
  const profile = full?.email?.toLowerCase() === key ? { ...cached, banner: full.banner || "" } : cached;
  const me = getCurrentKey();
  const name = getDisplayName(profile);
  const myProfile = getProfileByKey(me);
  const theirs = ideas.filter((i) => i.authorKey === key);
  const posts = (tab === "idees" ? theirs : ideas.filter((i) => i.savedBy.includes(key)))
    .slice()
    .sort((a, b) => (sort === "recent" ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));

  return (
    <div className={styles["profile-layout"]}>
      <main className={styles["profile-main"]}>
        <header className={styles["topbar"]}>
          <button type="button" className={styles["menu-button"]} aria-label="Retour" onClick={() => navigate(-1)}>
            ←
          </button>
          <div className={styles["brand"]}>
            <span className={styles["brand-icon"]}>💡</span>
            <span className={styles["brand-name"]}>BRIGHT IDEA</span>
          </div>
          <div className={styles["top-user"]}>
            {myProfile.avatar ? (
              <img className={styles["top-avatar"]} src={myProfile.avatar} alt="" />
            ) : (
              <span className={`${styles["top-avatar"]} ${styles["avatar-fallback"]}`}>
                {getInitial(getDisplayName(myProfile))}
              </span>
            )}
            <strong>{getDisplayName(myProfile)}</strong>
          </div>
        </header>

        <section className={styles["profile-card"]}>
          <div
            className={`${styles["cover"]} ${profile.banner ? styles["cover-image"] : ""}`}
            style={profile.banner ? { backgroundImage: `url(${profile.banner})` } : undefined}
          />
          <div className={styles["profile-body"]}>
            <div className={styles["avatar-wrap"]}>
              {profile.avatar ? (
                <img className={styles["profile-avatar"]} src={profile.avatar} alt="" />
              ) : (
                <span className={`${styles["profile-avatar"]} ${styles["avatar-fallback"]}`}>
                  {getInitial(name)}
                </span>
              )}
            </div>
            <div className={styles["profile-info"]}>
              <h1 className={styles["profile-name"]}>{name}</h1>
              {profile.alias && <p className={styles["profile-alias"]}>@{profile.alias}</p>}
              {profile.role && <p className={styles["profile-role"]}>{profile.role}</p>}
              {profile.bio && <p className={styles["profile-bio"]}>{profile.bio}</p>}
              <ul className={styles["stats"]}>
                <li>
                  <strong>{theirs.length}</strong> idées
                </li>
              </ul>
            </div>
          </div>
        </section>

        <div className={styles["profile-tabs"]}>
          <button className={tab === "idees" ? styles["selected"] : ""} onClick={() => setTab("idees")}>
            💡 Ses idées
          </button>
          <button className={tab === "favorites" ? styles["selected"] : ""} onClick={() => setTab("favorites")}>
            ☆ Ses favoris
          </button>
        </div>

        <div className={styles["profile-content"]}>
          <section className={styles["feed"]}>
            <div className={styles["section-heading"]}>
              <h2>{tab === "idees" ? "Ses idées" : "Ses idées favorites"}</h2>
              <div className={styles["heading-actions"]}>
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Trier les idées">
                  <option value="recent">Les plus récentes</option>
                  <option value="old">Les plus anciennes</option>
                </select>
              </div>
            </div>
            {posts.length === 0 && <div className={styles["empty"]}>Aucune idée à afficher.</div>}
          <div className={styles["posts"]}>
            {posts.map((idee) => (
              <IdeePost
                key={idee.id}
                idee={idee}
                me={me}
                authorName={name}
                authorAvatar={profile.avatar}
                viewerAvatar={getProfileByKey(me).avatar}
              />
            ))}
          </div>
          </section>

          <aside className={styles["profile-aside"]}>
            <div className={styles["about-card"]}>
              <div className={styles["about-head"]}>
                <h3>♙ À propos</h3>
              </div>
              <p className={styles["about-text"]}>{profile.about || "Rien à afficher pour l'instant."}</p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default FriendProfile;
