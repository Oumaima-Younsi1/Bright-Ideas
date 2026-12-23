import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./Home.module.css";
import logo from "../../assets/logo.png";

import {
  loadProfile,
  logOutProfile,
  getDisplayName,
  getInitial,
  getCurrentKey,
  getProfileByKey,
} from "../../services/ProfileStorage.js";

import {
  loadIdees,
  subscribeIdees,
  deleteIdee,
} from "../../services/IdeeStorage.js";

import { loadFriends, loadSuggestions, subscribeFriends, addFriend } from "../../services/FriendStorage.js";
import { isLoggedIn } from "../../services/authService.js";
import { useUnreadCount } from "../../services/NotificationStorage.js";
import NotificationBell from "../../components/NotificationBell/NotificationBell";
import BarreRecherche from "../../components/BarreRecherche/BarreRecherche";
import IdeePost from "../../components/IdeePost/IdeePost";
import IdeeForm, {
  ConfirmDialog,
} from "../../components/IdeeForm/IdeeForm";

const menuItems = [
  { label: "Accueil", icon: "⌂", href: "/acceuil", active: true },
  { label: "Découvrir les idées", icon: "◈", href: "#" },
  { label: "Tableau de bord", icon: "▦", href: "/dashboard/accueil" },
  { label: "Ajouter une idée", icon: "＋", href: "#", action: "add" },
  { label: "Notifications", icon: "🔔", href: "/notifications" },
  { label: "Mon profil", icon: "♙", href: "/profile" },
];


/* Decorative banner art */
function BannerArt() {
  const cx = 430;
  const cy = 130;

  const rays = Array.from({ length: 32 }, (_, i) => {
    const angle = (i * 360) / 32;
    const rad = (angle * Math.PI) / 180;
    const inner = 62 + (i % 2) * 14;
    const outer = i % 2 ? 230 : 330;

    return {
      x1: cx + Math.cos(rad) * inner,
      y1: cy + Math.sin(rad) * inner,
      x2: cx + Math.cos(rad) * outer,
      y2: cy + Math.sin(rad) * outer,
      w: i % 2 ? 1.5 : 2.5,
      o: i % 2 ? 0.22 : 0.34,
    };
  });

  const sparkle = (x, y, r) =>
    `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`;

  return (
    <svg
      className={styles["banner-art"]}
      viewBox="0 0 600 260"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="bi-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff2cf" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#ffd88f" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffd88f" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={cx} cy={cy} r="210" fill="url(#bi-glow)" />

      {rays.map((r, i) => (
        <line
          key={i}
          x1={r.x1}
          y1={r.y1}
          x2={r.x2}
          y2={r.y2}
          stroke="#ffe2a8"
          strokeOpacity={r.o}
          strokeWidth={r.w}
          strokeLinecap="round"
        />
      ))}

      {[58, 92, 132, 178].map((r, i) => (
        <circle
          key={r}
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#ffe2a8"
          strokeOpacity={0.5 - i * 0.11}
          strokeWidth="1.5"
          strokeDasharray={i % 2 ? "2 7" : undefined}
        />
      ))}

      <g
        fill="none"
        stroke="#fff4df"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M430 88 a32 32 0 0 1 19 58 v8 h-38 v-8 a32 32 0 0 1 19 -58z" />
        <line x1="414" y1="165" x2="446" y2="165" />
        <line x1="419" y1="176" x2="441" y2="176" />
        <path d="M422 118 q8 -12 16 0 q-8 14 -16 0" strokeWidth="3.5" />
      </g>

      <g fill="#fff3d6">
        <path d={sparkle(330, 60, 13)} />
        <path d={sparkle(548, 70, 10)} />
        <path d={sparkle(520, 214, 14)} />
        <path d={sparkle(350, 205, 8)} />
        <circle cx="285" cy="130" r="3" />
        <circle cx="575" cy="140" r="3.5" />
        <circle cx="470" cy="40" r="2.5" />
        <circle cx="400" cy="238" r="2.5" />
      </g>
    </svg>
  );
}

function Home() {
  const unreadCount = useUnreadCount();
  const [profile] = useState(loadProfile);
  const [myKey] = useState(getCurrentKey);

  const [allIdees, setAllIdees] = useState(loadIdees);
  const [category, setCategory] = useState("Toutes");
  const [menuOpen, setMenuOpen] = useState(false);
  const [followed, setFollowed] = useState([]);

  // option « idées de mes amis » (la liste d'amis vient de MongoDB)
  const [friendsOnly, setFriendsOnly] = useState(false);
  const [friends, setFriends] = useState(loadFriends);
  const [suggestions, setSuggestions] = useState(loadSuggestions);
  useEffect(() => subscribeFriends(() => {
    setFriends(loadFriends());
    setSuggestions(loadSuggestions());
  }), []);

  const [formOpen, setFormOpen] = useState(false);
  const [editingIdee, setEditingIdee] = useState(null);
  const [ideeToDelete, setIdeeToDelete] = useState(null);

  // Refresh ideas whenever they change
  useEffect(() => {
    return subscribeIdees(() => {
      setAllIdees(loadIdees());
    });
  }, []);

  // Close menu with Escape
  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKey = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const openNewIdee = () => {
    setEditingIdee(null);
    setFormOpen(true);
  };

  const openEditIdee = (idee) => {
    setEditingIdee(idee);
    setFormOpen(true);
  };

  const confirmDelete = () => {
    if (!ideeToDelete) return;

    deleteIdee(ideeToDelete.id);
    setIdeeToDelete(null);
  };

  const toggleFollow = (id) => {
    setFollowed((list) =>
      list.includes(id)
        ? list.filter((x) => x !== id)
        : [...list, id]
    );
  };

  const isVisitor = !isLoggedIn();
  const shownName = isVisitor ? "Visiteur" : getDisplayName(profile);
  const greetName = profile.name || profile.alias;
  const initial = getInitial(shownName);

  const authorOf = (idee) => {
    const author =
      idee.authorKey === myKey
        ? profile
        : getProfileByKey(idee.authorKey);

    return {
      name: idee.authorName || getDisplayName(author),
      avatar: author.avatar,
    };
  };

  const categories = [
    "Toutes",
    ...new Set(allIdees.map((i) => i.category)),
  ];

  // Three most popular ideas
  const popular = [...allIdees]
    .filter((idee) => idee.likedBy?.length > 0)
    .sort(
      (a, b) =>
        b.likedBy.length - a.likedBy.length
    )
    .slice(0, 3);

  const friendKeys = friends.map((f) => (f.email || "").trim().toLowerCase());

  const feed = allIdees.filter(
    (idee) =>
      (category === "Toutes" ||
        idee.category === category) &&
      (!friendsOnly || friendKeys.includes(idee.authorKey))
  );

  // clic dans le panneau de recherche : on affiche la catégorie choisie, puis on descend jusqu'à l'idée
  const choisirDepuisRecherche = (categorie, idee) => {
    setCategory(categorie);
    setFriendsOnly(false);
    setTimeout(() => {
      const cible =
        (idee && document.getElementById(`idee-${idee.id}`)) ||
        document.getElementById("liste-idees");
      cible?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  return (
    <div className={styles["home-layout"]}>

      {/* SIDE MENU */}
      <div
        className={`${styles["backdrop"]} ${
          menuOpen ? styles["backdrop-open"] : ""
        }`}
        onClick={() => setMenuOpen(false)}
      />

      <aside
        className={`${styles["sidebar"]} ${
          menuOpen ? styles["sidebar-open"] : ""
        }`}
        aria-hidden={!menuOpen}
        aria-label="Menu principal"
      >
        <div className={styles["sidebar-inner"]}>

          <button
            type="button"
            className={styles["sidebar-close"]}
            aria-label="Fermer le menu"
            onClick={() => setMenuOpen(false)}
            tabIndex={menuOpen ? 0 : -1}
          >
            ✕
          </button>

          <img
            className={styles["sidebar-logo"]}
            src={logo}
            alt="Bright Ideas"
          />

          <nav>
            {menuItems.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                className={
                  item.active ? styles["active"] : ""
                }
                aria-current={
                  item.active ? "page" : undefined
                }
                tabIndex={menuOpen ? 0 : -1}
                onClick={(e) => {
                  if (item.action === "add") {
                    e.preventDefault();
                    openNewIdee();
                  }

                  setMenuOpen(false);
                }}
              >
                <span
                  className={styles["menu-icon"]}
                  aria-hidden="true"
                >
                  {item.icon}
                </span>

                {item.label}
                {item.label === "Notifications" && unreadCount > 0 && (
                  <span
                    style={{
                      marginLeft: "auto",
                      minWidth: 22,
                      padding: "1px 7px",
                      borderRadius: 999,
                      background: "#c9531c",
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 700,
                      textAlign: "center",
                    }}
                    aria-label={`${unreadCount} non lue(s)`}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Link>
            ))}

            <Link
              to="/login"
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => {
                logOutProfile();
                setMenuOpen(false);
              }}
            >
              <span
                className={styles["menu-icon"]}
                aria-hidden="true"
              >
                ⇥
              </span>

              Déconnexion
            </Link>
          </nav>
        </div>
      </aside>

      <main className={styles["home-main"]}>

        {/* TOP BAR */}
        <header className={styles["topbar"]}>

          {!isVisitor && (
          /* le cadre garde la place, le bouton reste fixe pendant le défilement */
          <div style={{ width: 44, height: 44, flexShrink: 0 }}>
            <button
              type="button"
              className={styles["menu-button"]}
              style={{ position: "fixed", zIndex: 40 }}
              aria-label="Ouvrir le menu"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <span aria-hidden="true">⋯</span>
            </button>
          </div>
          )}

          <div className={styles["brand"]}>
            <span
              className={styles["brand-icon"]}
              style={{
                backgroundImage: `url(${logo})`,
              }}
              role="img"
              aria-label="Logo Bright Ideas"
            />

            <span className={styles["brand-name"]}>
              BRIGHT IDEAS
            </span>
          </div>

          <BarreRecherche idees={allIdees} onChoisir={choisirDepuisRecherche} />

          {isVisitor ? (
            <div className={styles["top-user"]}>
              <Link to="/login" className={styles["banner-button"]}>Se connecter</Link>
              <Link to="/register" className={styles["banner-button"]}>Créer un compte</Link>
            </div>
          ) : (
          <div className={styles["top-user"]}>
            <NotificationBell />

            <span className={styles["top-avatar"]}>
              {profile.avatar ? (
                <img src={profile.avatar} alt="" />
              ) : (
                initial
              )}
            </span>

            <strong>{shownName}</strong>
          </div>
          )}
        </header>

        {/* BANNER */}
        <section className={styles["banner"]}>
          <BannerArt />

          <div className={styles["banner-text"]}>
            <h1>
              Bonjour{greetName ? `, ${greetName}` : ""} 👋
            </h1>

            <p className={styles["banner-title"]}>
              Bienvenue sur Bright Ideas
            </p>

            <p className={styles["banner-sub"]}>
              Partagez vos idées et découvrez celles de toute la communauté.
            </p>

            {!isVisitor && (
            <button
              type="button"
              className={styles["banner-button"]}
              onClick={openNewIdee}
            >
              💡 Partager une idée
            </button>
            )}
          </div>
        </section>

        {/* POPULAR IDEAS */}
        <section className={styles["popular"]}>
          <div className={styles["section-heading"]}>
            <div>
              <h2>★ Idées populaires</h2>
              <p>
                Les idées qui plaisent le plus en ce moment.
              </p>
            </div>
          </div>

          {popular.length === 0 ? (
            <div className={styles["empty"]}>
              Les idées populaires apparaîtront ici dès qu'une idée aura reçu
              des J'aime.
            </div>
          ) : (
            <div className={styles["popular-grid"]}>
              {popular.map((idee) => (
                <article
                  className={styles["popular-card"]}
                  key={idee.id}
                >
                  <div
                    className={`${styles["popular-image"]} ${
                      idee.image ? "" : styles["no-image"]
                    }`}
                  >
                    {idee.image ? (
                      <img
                        src={idee.image}
                        alt={idee.title}
                      />
                    ) : (
                      <span aria-hidden="true">💡</span>
                    )}

                    <span className={styles["category"]}>
                      {idee.category}
                    </span>
                  </div>

                  <div className={styles["popular-body"]}>
                    <h3>{idee.title}</h3>

                    <div className={styles["popular-meta"]}>
                      <span>
                        ♥️ {idee.likedBy?.length || 0}
                      </span>

                      <span>
                        ✎ {idee.comments?.length || 0}
                      </span>

                      <span className={styles["popular-author"]}>
                        {authorOf(idee).name}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className={styles["home-content"]}>

          {/* ALL IDEAS */}
          <section id="liste-idees" className={styles["feed"]}>
            <div className={styles["section-heading"]}>
              <div>
                <h2>Toutes les idées</h2>
                <p>
                  Les dernières idées partagées par la communauté.
                </p>
              </div>
            </div>

            {allIdees.length > 0 && (
              <div
                className={styles["chips"]}
                role="group"
                aria-label="Catégories"
              >
                {!isVisitor && (
                <button
                  type="button"
                  className={friendsOnly ? styles["chip-on"] : ""}
                  aria-pressed={friendsOnly}
                  onClick={() => setFriendsOnly(!friendsOnly)}
                >
                  ♧ Mes amis
                </button>
                )}

                {categories.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={
                      category === name
                        ? styles["chip-on"]
                        : ""
                    }
                    aria-pressed={category === name}
                    onClick={() => setCategory(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}

            {feed.length === 0 && (
              <div className={styles["empty"]}>
                {allIdees.length === 0 ? (
                  <>
                    Aucune idée partagée pour l'instant.

                    {!isVisitor && (
                    <div>
                      <button
                        type="button"
                        className={styles["add-idee"]}
                        onClick={openNewIdee}
                      >
                        ＋ Partager la première idée
                      </button>
                    </div>
                    )}
                  </>
                ) : friendsOnly ? (
                  "Tes amis n'ont pas encore partagé d'idée (ou tu n'as pas encore d'amis)."
                ) : (
                  "Aucune idée dans cette catégorie pour l'instant."
                )}
              </div>
            )}

            <div className={styles["posts"]}>
              {feed.map((idee) => {
                const author = authorOf(idee);

                return (
                  <IdeePost
                    key={idee.id}
                    idee={idee}
                    me={myKey}
                    readOnly={isVisitor}
                    authorName={author.name}
                    authorAvatar={author.avatar}
                    viewerAvatar={profile.avatar}
                    onEdit={openEditIdee}
                    onDelete={setIdeeToDelete}
                  />
                );
              })}
            </div>
          </section>

          {/* RIGHT COLUMN */}
          {suggestions.length > 0 && (
            <aside className={styles["home-aside"]}>
              <div className={styles["people-card"]}>
                <h3>
                  Personnes que vous connaissez peut-être
                </h3>

                <ul>
                  {suggestions.map((person) => (
                    <li key={person.email}>
                      {person.avatar ? (
                        <img src={person.avatar} alt="" />
                      ) : (
                        <span className={styles["top-avatar"]} aria-hidden="true">
                          {getInitial(getDisplayName(person))}
                        </span>
                      )}

                      <div>
                        <strong>{getDisplayName(person)}</strong>
                        <span>{person.role || person.alias || ""}</span>
                      </div>

                      <button
                        type="button"
                        disabled={person.requested}
                        onClick={() => addFriend(person.email).catch((err) => window.alert(err.message))}
                      >
                        {person.requested ? "Invitation envoyée ✓" : "＋ Ajouter"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* ADD / EDIT IDEA */}
      {formOpen && (
        <IdeeForm
          idee={editingIdee}
          onClose={() => setFormOpen(false)}
        />
      )}

      {/* DELETE CONFIRMATION */}
      {ideeToDelete && (
        <ConfirmDialog
          title="Supprimer cette idée ?"
          text={`« ${ideeToDelete.title} » sera supprimée définitivement, avec ses commentaires et ses J'aime.`}
          onConfirm={confirmDelete}
          onCancel={() => setIdeeToDelete(null)}
        />
      )}

    </div>
  );
}

export default Home;