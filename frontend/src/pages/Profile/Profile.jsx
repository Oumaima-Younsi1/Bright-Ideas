import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./Profile.module.css";

import {
  loadProfile,
  saveStoredProfile,
  resizeImage,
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

import {
  loadFriends,
  loadSuggestions,
  subscribeFriends,
  addFriend,
  removeFriend,
} from "../../services/FriendStorage.js";

import { useUnreadCount } from "../../services/NotificationStorage.js";
import { logout } from "../../services/authService.js";

import IdeePost from "../../components/IdeePost/IdeePost";
import BarreRecherche from "../../components/BarreRecherche/BarreRecherche";

import IdeeForm, {
  ConfirmDialog,
} from "../../components/IdeeForm/IdeeForm";

const MAX_IMAGE_MB = 5;

function Avatar({ src, name, className }) {
  if (src) {
    return <img className={className} src={src} alt="" />;
  }

  return (
    <span
      className={`${className} ${styles["avatar-fallback"]}`}
      aria-hidden="true"
    >
      {getInitial(name)}
    </span>
  );
}

const menuItems = [
  { label: "Accueil", icon: "⌂", href: "/acceuil" },
  { label: "Découvrir les idées", icon: "◈", href: "#" },
  { label: "Tableau de bord", icon: "▦", href: "/dashboard/profil" },
  { label: "Ajouter une idée", icon: "＋", href: "#", action: "add" },
  { label: "Notifications", icon: "🔔", href: "/notifications" },
  { label: "Mon profil", icon: "♙", href: "/profile", active: true },
];

function Profile({ isOwnProfile = true }) {
  const unreadCount = useUnreadCount();
  const navigate = useNavigate();

  const [stored] = useState(loadProfile);

  const [profile, setProfile] = useState({
    name: stored.name,
    alias: stored.alias,
    role: stored.role,
    bio: stored.bio,
  });

  const [avatar, setAvatar] = useState(stored.avatar);
  const [banner, setBanner] = useState(stored.banner || null);
  const [about, setAbout] = useState(stored.about);

  const shownName = getDisplayName(profile);

  // Sauvegarde du profil
  useEffect(() => {
    saveStoredProfile({
      name: profile.name,
      alias: profile.alias,
      role: profile.role,
      bio: profile.bio,
      avatar: avatar || "",
      banner: banner || "",
      about,
    });
  }, [profile, avatar, banner, about]);

  const [activeTab, setActiveTab] = useState("idees");
  const [sort, setSort] = useState("recent");

  const [myKey] = useState(getCurrentKey);

  const [allIdees, setAllIdees] = useState(loadIdees);

  const [formOpen, setFormOpen] = useState(false);
  const [editingIdee, setEditingIdee] = useState(null);
  const [ideeToDelete, setIdeeToDelete] = useState(null);

  // Actualisation des idées
  useEffect(
    () => subscribeIdees(() => setAllIdees(loadIdees())),
    []
  );

  // Gestion des amis
  const [friends, setFriends] = useState(loadFriends);
  const [suggestions, setSuggestions] = useState(loadSuggestions);
  const [viewedFriend, setViewedFriend] = useState(null);

  useEffect(
    () =>
      subscribeFriends(() => {
        setFriends(loadFriends());
        setSuggestions(loadSuggestions());
      }),
    []
  );

  const friendAction = (action, email) =>
    action(email).catch((err) => window.alert(err.message));

  const [following, setFollowing] = useState(false);
  const [followers, setFollowers] = useState(0);

  // Modification de la section À propos
  const [editingAbout, setEditingAbout] = useState(false);
  const [aboutDraft, setAboutDraft] = useState(about);

  // Modification du profil
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState(profile);

  const [uploadError, setUploadError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  // Fermeture du menu avec Escape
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

  const avatarInput = useRef(null);
  const bannerInput = useRef(null);

  // Gestion des images
  const handleImage = async (event, setter, maxSize) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError(
        "Choisis un fichier image (JPG, PNG, WebP…)."
      );
      return;
    }

    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      setUploadError(
        `L'image doit faire moins de ${MAX_IMAGE_MB} Mo.`
      );
      return;
    }

    setUploadError("");

    try {
      setter(await resizeImage(file, maxSize));
    } catch {
      setUploadError("Impossible de lire cette image.");
    }
  };

  // Suivre un utilisateur
  const toggleFollow = () => {
    setFollowers((count) =>
      count + (following ? -1 : 1)
    );

    setFollowing(!following);
  };

  // Modification À propos
  const startEditAbout = () => {
    setAboutDraft(about);
    setEditingAbout(true);
  };

  const saveAbout = () => {
    setAbout(aboutDraft.trim());
    setEditingAbout(false);
  };

  // Modification du profil
  const startEditProfile = () => {
    setProfileDraft(profile);
    setEditingProfile(true);
  };

  const saveProfile = (event) => {
    event.preventDefault();

    const next = {
      name: profileDraft.name.trim() || profile.name,
      alias: profileDraft.alias.trim(),
      role: profileDraft.role.trim(),
      bio: profileDraft.bio.trim(),
    };

    setProfile(next);
    setEditingProfile(false);
  };

  // Gestion des idées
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

  // Tri des idées
  const byDate = (a, b) =>
    sort === "recent"
      ? b.createdAt - a.createdAt
      : a.createdAt - b.createdAt;

  const myIdees = allIdees.filter(
    (idee) => idee.authorKey === myKey
  );

  const displayedIdees = (
    activeTab === "favorites"
      ? allIdees.filter(
          (idee) => idee.savedBy.includes(myKey)
        )
      : myIdees
  )
    .slice()
    .sort(byDate);

  // Informations de l'auteur
  const authorOf = (idee) => {
    if (idee.authorKey === myKey) {
      return {
        name: shownName,
        avatar,
      };
    }

    const author = getProfileByKey(idee.authorKey);

    return {
      name: getDisplayName(author),
      avatar: author.avatar,
    };
  };

  const bannerStyle = banner
    ? { backgroundImage: `url(${banner})` }
    : undefined;

  // Déconnexion
  const handleLogout = () => {
    logOutProfile();
    logout();
    setMenuOpen(false);
  };

  return (
    <div className={styles["profile-layout"]}>

      {/* BACKDROP */}
      <div
        className={`${styles["backdrop"]} ${
          menuOpen ? styles["backdrop-open"] : ""
        }`}
        onClick={() => setMenuOpen(false)}
      />

      {/* SIDEBAR */}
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

          <div className={styles["sidebar-brand"]}>
            <div className={styles["sidebar-brand-icon"]}>
              💡
            </div>

            <h2 className={styles["sidebar-brand-name"]}>
              BRIGHT IDEA
            </h2>
          </div>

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

                {item.label === "Notifications" &&
                  unreadCount > 0 && (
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
              to="/"
              tabIndex={menuOpen ? 0 : -1}
              onClick={handleLogout}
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

      {/* MAIN */}
      <main className={styles["profile-main"]}>

        {/* TOPBAR */}
        <header className={styles["topbar"]}>

          <button
            type="button"
            className={styles["menu-button"]}
            aria-label="Ouvrir le menu"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <span aria-hidden="true">⋯</span>
          </button>

          <div className={styles["brand"]}>
            <span className={styles["brand-icon"]}>💡</span>

            <span className={styles["brand-name"]}>
              BRIGHT IDEA
            </span>
          </div>

          {/* BARRE DE RECHERCHE */}
          <BarreRecherche
            idees={allIdees}
            onChoisir={(categorie, idee) =>
              navigate("/acceuil", {
                state: {
                  recherche: {
                    categorie,
                    ideeId: idee?.id,
                  },
                },
              })
            }
          />

          <div className={styles["top-user"]}>
            <Avatar
              src={avatar}
              name={shownName}
              className={styles["top-avatar"]}
            />

            <strong>{shownName}</strong>
          </div>
        </header>

        {/* PROFILE CARD */}
        <section className={styles["profile-card"]}>

          <div
            className={`${styles["cover"]} ${
              banner ? styles["cover-image"] : ""
            }`}
            style={bannerStyle}
          >
            <button
              type="button"
              className={styles["cover-button"]}
              onClick={() => bannerInput.current?.click()}
            >
              📷 {banner
                ? "Changer la bannière"
                : "Ajouter une bannière"}
            </button>

            <input
              ref={bannerInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) =>
                handleImage(e, setBanner, 1600)
              }
            />
          </div>

          <div className={styles["profile-body"]}>

            <div className={styles["avatar-wrap"]}>
              <Avatar
                src={avatar}
                name={shownName}
                className={styles["profile-avatar"]}
              />

              <button
                type="button"
                className={styles["change-avatar"]}
                title="Changer la photo"
                aria-label="Changer la photo de profil"
                onClick={() => avatarInput.current?.click()}
              >
                📷
              </button>

              <input
                ref={avatarInput}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) =>
                  handleImage(e, setAvatar, 600)
                }
              />
            </div>

            <div className={styles["profile-info"]}>

              <h1 className={styles["profile-name"]}>
                {shownName}
              </h1>

              {profile.alias && (
                <p className={styles["profile-alias"]}>
                  @{profile.alias}
                </p>
              )}

              {profile.role && (
                <p className={styles["profile-role"]}>
                  {profile.role}
                </p>
              )}

              {profile.bio ? (
                <p className={styles["profile-bio"]}>
                  {profile.bio}
                </p>
              ) : (
                isOwnProfile && (
                  <p
                    className={`${styles["profile-bio"]} ${styles["placeholder"]}`}
                  >
                    Ajoute une courte bio pour te présenter
                    (bouton « Modifier mon profil »).
                  </p>
                )
              )}

              <ul className={styles["stats"]}>
                <li>
                  <strong>{myIdees.length}</strong> idées
                </li>

                <li>
                  <strong>{followers}</strong> abonnés
                </li>

                <li>
                  <strong>{friends.length}</strong> amis
                </li>
              </ul>
            </div>

            <div className={styles["profile-actions"]}>
              {isOwnProfile ? (
                <button
                  type="button"
                  className={styles["edit-profile"]}
                  onClick={startEditProfile}
                >
                  ✎ Modifier mon profil
                </button>
              ) : (
                <button
                  type="button"
                  className={`${styles["follow"]} ${
                    following ? styles["following"] : ""
                  }`}
                  onClick={toggleFollow}
                  aria-pressed={following}
                >
                  {following ? "✓ Abonné" : "＋ Suivre"}
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <p
              className={styles["upload-error"]}
              role="alert"
            >
              {uploadError}
            </p>
          )}
        </section>

        {/* TABS */}
        <div className={styles["profile-tabs"]}>

          <button
            className={
              activeTab === "idees" ? styles["selected"] : ""
            }
            onClick={() => setActiveTab("idees")}
          >
            💡 Mes idées
          </button>

          <button
            className={
              activeTab === "favorites"
                ? styles["selected"]
                : ""
            }
            onClick={() => setActiveTab("favorites")}
          >
            ☆ Mes favoris
          </button>

          <button
            className={
              activeTab === "friends"
                ? styles["selected"]
                : ""
            }
            onClick={() => setActiveTab("friends")}
          >
            ♧ Mon réseau
          </button>
        </div>

        {/* PROFILE CONTENT */}
        <div className={styles["profile-content"]}>

          <section className={styles["feed"]}>

            {activeTab !== "friends" ? (
              <>

                <div className={styles["section-heading"]}>
                  <div>
                    <h2>
                      {activeTab === "idees"
                        ? "Mes idées"
                        : "Mes idées favorites"}
                    </h2>

                    <p>
                      {activeTab === "idees"
                        ? "Toutes les idées que j'ai partagées."
                        : "Les idées que j'ai sauvegardées."}
                    </p>
                  </div>

                  <div className={styles["heading-actions"]}>

                    {isOwnProfile && activeTab === "idees" && (
                      <button
                        type="button"
                        className={styles["add-idee"]}
                        onClick={openNewIdee}
                      >
                        ＋ Partager une idée
                      </button>
                    )}

                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                      aria-label="Trier les idées"
                    >
                      <option value="recent">
                        Les plus récentes
                      </option>

                      <option value="old">
                        Les plus anciennes
                      </option>
                    </select>
                  </div>
                </div>

                {displayedIdees.length === 0 && (
                  <div className={styles["empty"]}>
                    {activeTab === "favorites" ? (
                      "Aucun favori pour l'instant. Touche « Sauvegarder » sur une idée pour la retrouver ici."
                    ) : (
                      <>
                        Tu n'as pas encore partagé d'idée.

                        {isOwnProfile && (
                          <div>
                            <button
                              type="button"
                              className={styles["add-idee"]}
                              onClick={openNewIdee}
                            >
                              ＋ Partager ma première idée
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className={styles["posts"]}>
                  {displayedIdees.map((idee) => {
                    const author = authorOf(idee);

                    return (
                      <IdeePost
                        key={idee.id}
                        idee={idee}
                        me={myKey}
                        authorName={author.name}
                        authorAvatar={author.avatar}
                        viewerAvatar={avatar}
                        onEdit={
                          isOwnProfile ? openEditIdee : undefined
                        }
                        onDelete={
                          isOwnProfile
                            ? setIdeeToDelete
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              </>
            ) : (

              /* FRIENDS */
              <div>

                <div className={styles["section-heading"]}>
                  <div>
                    <h2>Mon réseau</h2>

                    <p>
                      Les personnes avec lesquelles je partage mes idées.
                    </p>
                  </div>
                </div>

                {friends.length === 0 && (
                  <div className={styles["empty"]}>
                    Tu n'as pas encore d'amis. Ajoute des personnes
                    ci-dessous pour les voir ici.
                  </div>
                )}

                <div className={styles["friends-grid"]}>
                  {friends.map((friend) => {
                    const friendName = getDisplayName(friend);

                    return (
                      <div
                        className={styles["friend-card"]}
                        key={friend.email}
                      >
                        <Avatar
                          src={friend.avatar}
                          name={friendName}
                          className={styles["friend-avatar"]}
                        />

                        <h3>{friendName}</h3>

                        <button
                          type="button"
                          onClick={() =>
                            setViewedFriend(
                              viewedFriend === friend.email
                                ? null
                                : friend.email
                            )
                          }
                        >
                          {viewedFriend === friend.email
                            ? "Masquer ses idées"
                            : "Voir ses idées"}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            friendAction(removeFriend, friend.email)
                          }
                        >
                          Retirer
                        </button>
                      </div>
                    );
                  })}
                </div>

                {viewedFriend && (
                  <div className={styles["posts"]}>
                    {allIdees
                      .filter(
                        (idee) =>
                          idee.authorKey ===
                          viewedFriend.trim().toLowerCase()
                      )
                      .map((idee) => {
                        const author = authorOf(idee);

                        return (
                          <IdeePost
                            key={idee.id}
                            idee={idee}
                            me={myKey}
                            authorName={author.name}
                            authorAvatar={author.avatar}
                            viewerAvatar={avatar}
                          />
                        );
                      })}
                  </div>
                )}

                {/* SUGGESTIONS */}
                <div className={styles["section-heading"]}>
                  <div>
                    <h2>Personnes à ajouter</h2>

                    <p>
                      Les autres utilisateurs de Bright Ideas.
                    </p>
                  </div>
                </div>

                {suggestions.length === 0 && (
                  <div className={styles["empty"]}>
                    Aucun autre utilisateur à ajouter pour le moment.
                  </div>
                )}

                <div className={styles["friends-grid"]}>
                  {suggestions.map((person) => {
                    const personName = getDisplayName(person);

                    return (
                      <div
                        className={styles["friend-card"]}
                        key={person.email}
                      >
                        <Avatar
                          src={person.avatar}
                          name={personName}
                          className={styles["friend-avatar"]}
                        />

                        <h3>{personName}</h3>

                        <button
                          type="button"
                          disabled={person.requested}
                          onClick={() =>
                            friendAction(addFriend, person.email)
                          }
                        >
                          {person.requested
                            ? "Invitation envoyée"
                            : "＋ Ajouter"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* PROFILE ASIDE */}
          <aside className={styles["profile-aside"]}>

            {/* ABOUT */}
            <div className={styles["about-card"]}>

              <div className={styles["about-head"]}>
                <h3>♙ À propos de moi</h3>

                {!editingAbout && isOwnProfile && (
                  <button
                    type="button"
                    onClick={startEditAbout}
                    aria-label="Modifier À propos"
                    title="Modifier"
                  >
                    ✎
                  </button>
                )}
              </div>

              {editingAbout ? (
                <>
                  <textarea
                    value={aboutDraft}
                    onChange={(e) =>
                      setAboutDraft(e.target.value)
                    }
                    maxLength={300}
                    rows={5}
                    autoFocus
                    aria-label="Texte À propos"
                  />

                  <div className={styles["about-count"]}>
                    {aboutDraft.length}/300
                  </div>

                  <div className={styles["about-buttons"]}>
                    <button
                      type="button"
                      onClick={saveAbout}
                    >
                      Enregistrer
                    </button>

                    <button
                      type="button"
                      className={styles["ghost"]}
                      onClick={() => setEditingAbout(false)}
                    >
                      Annuler
                    </button>
                  </div>
                </>
              ) : about ? (
                <p className={styles["about-text"]}>
                  {about}
                </p>
              ) : (
                <p className={styles["about-text"]}>
                  Présente-toi en quelques mots. Touche ✎ pour
                  écrire ton « À propos ».
                </p>
              )}
            </div>

            {/* FRIENDS PREVIEW */}
            <div className={styles["friends-preview"]}>

              <div className={styles["friends-heading"]}>
                <h3>Mes amis</h3>

                <button
                  type="button"
                  onClick={() => setActiveTab("friends")}
                >
                  Voir tout →
                </button>
              </div>

              {friends.length === 0 && (
                <p className={styles["friends-empty"]}>
                  Aucun ami pour l'instant.
                </p>
              )}

              <div
                className={styles["friends-avatars"]}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: 10,
                }}
              >
                {friends.slice(0, 6).map((friend) => {
                  const friendName = getDisplayName(friend);

                  return (
                    <div
                      key={friend.email}
                      title={friendName}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <Avatar
                        src={friend.avatar}
                        name={friendName}
                        className={styles["friend-mini"]}
                      />

                      <span style={{ fontSize: 14 }}>
                        {friendName}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* IDEE FORM */}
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

      {/* EDIT PROFILE MODAL */}
      {editingProfile && (
        <div
          className={styles["modal-backdrop"]}
          onClick={() => setEditingProfile(false)}
        >
          <form
            className={styles["modal"]}
            onClick={(e) => e.stopPropagation()}
            onSubmit={saveProfile}
          >
            <h2>Modifier mon profil</h2>

            <label>
              Nom

              <input
                value={profileDraft.name}
                maxLength={40}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    name: e.target.value,
                  })
                }
                required
              />
            </label>

            <label>
              Alias

              <input
                value={profileDraft.alias}
                maxLength={30}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    alias: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Titre

              <input
                value={profileDraft.role}
                maxLength={50}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    role: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Courte bio

              <textarea
                rows={3}
                value={profileDraft.bio}
                maxLength={160}
                onChange={(e) =>
                  setProfileDraft({
                    ...profileDraft,
                    bio: e.target.value,
                  })
                }
              />
            </label>

            <div className={styles["modal-buttons"]}>
              <button type="submit">
                Enregistrer
              </button>

              <button
                type="button"
                className={styles["ghost"]}
                onClick={() => setEditingProfile(false)}
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Profile;