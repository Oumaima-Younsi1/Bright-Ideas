import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./BarreRecherche.module.css";
import { CATEGORIES } from "../../services/IdeeStorage";
import { api, getToken } from "../../services/api";
import { getCurrentKey, getInitial } from "../../services/ProfileStorage";

const NB_RESULTATS_MAX = 30;

// minuscules et sans accents : « energie » trouve « énergie »
const sansAccents = (texte = "") => texte.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();
const motsDe = (texte) => sansAccents(texte).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// petite icône de chaque catégorie (tuiles façon Pinterest)
const ICONES = {
  environnement: "🌱",
  technologie: "💻",
  innovation: "💡",
  education: "🎓",
  sante: "🩺",
  societe: "🤝",
  autre: "✨",
};
const iconeDe = (categorie) => ICONES[sansAccents(categorie)] || "💡";

// une idée correspond-elle à tous les mots tapés ? (titre, description, auteur, catégorie)
const correspond = (idee, mots) => {
  const texte = sansAccents(
    `${idee.title} ${idee.description} ${idee.authorName || ""} ${idee.category || "Autre"}`
  );
  return mots.every((mot) => texte.includes(mot));
};

/*
  Barre « Rechercher une idée ».
  Un clic sur la barre ouvre un panneau « Découvrir » avec les catégories en tuiles, puis les profils.
  - Clic sur une catégorie : on voit ses idées, et on peut chercher dedans en tapant.
  - Sans catégorie choisie : on peut taper pour chercher dans les profils (nom ou alias) et les idées.
  - Clic sur un profil : on ouvre sa page (réservé aux membres connectés).
  - idees : toutes les idées (celles de la page d'accueil)
  - onChoisir(categorie, idee) : appelé quand on clique sur une idée,
    ou sur « Voir sur la page » (idee absente)
*/
function BarreRecherche({ idees, onChoisir }) {
  const [valeur, setValeur] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [categorieOuverte, setCategorieOuverte] = useState(null);
  const conteneurRef = useRef(null);
  const champRef = useRef(null);
  const [profils, setProfils] = useState([]);
  const navigate = useNavigate();
  const membre = Boolean(getToken()); // la liste des profils demande d'être connecté

  // les profils sont chargés à l'ouverture du panneau
  useEffect(() => {
    if (!ouvert || !membre) return;
    api("/social/profiles")
      .then((liste) => setProfils(liste || []))
      .catch((err) => console.error("Profils non chargés :", err.message));
  }, [ouvert, membre]);

  // fermer en cliquant ailleurs ou avec Échap
  useEffect(() => {
    if (!ouvert) return undefined;

    const surClic = (e) => {
      if (!conteneurRef.current?.contains(e.target)) setOuvert(false);
    };
    const surTouche = (e) => {
      if (e.key === "Escape") {
        setOuvert(false);
        champRef.current?.blur();
      }
    };

    document.addEventListener("mousedown", surClic);
    document.addEventListener("keydown", surTouche);
    return () => {
      document.removeEventListener("mousedown", surClic);
      document.removeEventListener("keydown", surTouche);
    };
  }, [ouvert]);

  const mots = useMemo(() => motsDe(valeur), [valeur]);
  const recherche = mots.length > 0;

  // toutes les catégories avec leurs idées (les plus récentes d'abord) ;
  // celles qui ont des idées passent avant les catégories vides
  const groupes = useMemo(() => {
    const parCategorie = new Map();
    const recentesDabord = [...idees].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    recentesDabord.forEach((idee) => {
      const categorie = idee.category || "Autre";
      if (!parCategorie.has(categorie)) parCategorie.set(categorie, []);
      parCategorie.get(categorie).push(idee);
    });

    return [...new Set([...CATEGORIES, ...parCategorie.keys()])]
      .map((nom, rang) => ({ nom, rang, liste: parCategorie.get(nom) || [] }))
      .sort((a, b) => Number(b.liste.length > 0) - Number(a.liste.length > 0));
  }, [idees]);

  const groupeOuvert = groupes.find((g) => g.nom === categorieOuverte);

  // idées affichées : celles de la catégorie ouverte, ou toutes les idées si on tape sans catégorie
  const resultats = useMemo(() => {
    if (groupeOuvert) return groupeOuvert.liste.filter((idee) => correspond(idee, mots));
    if (!recherche) return [];
    return groupes
      .flatMap((g) => g.liste)
      .filter((idee) => correspond(idee, mots))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .slice(0, NB_RESULTATS_MAX);
  }, [groupeOuvert, groupes, mots, recherche]);

  // catégories dont le nom correspond à ce qu'on tape
  const categoriesTrouvees =
    recherche && !groupeOuvert
      ? groupes.filter((g) => mots.every((mot) => sansAccents(g.nom).includes(mot)))
      : [];

  // tous les profils sans rien taper, sinon ceux dont le nom ou l'alias correspond
  const profilsTrouves = useMemo(
    () =>
      profils
        .filter((p) => {
          const texte = sansAccents(`${p.name || ""} ${p.alias || ""}`);
          return mots.every((mot) => texte.includes(mot));
        })
        .sort((a, b) => (a.name || a.alias || "").localeCompare(b.name || b.alias || "")),
    [profils, mots]
  );

  const ouvrirProfil = (email) => {
    setOuvert(false);
    setValeur("");
    champRef.current?.blur();
    const moi = email.trim().toLowerCase() === getCurrentKey();
    navigate(moi ? "/profile" : `/profile/${encodeURIComponent(email)}`);
  };

  const ouvrirCategorie = (nom) => {
    setCategorieOuverte(nom);
    setValeur("");
    champRef.current?.focus();
  };

  const quitterCategorie = () => {
    setCategorieOuverte(null);
    setValeur("");
    champRef.current?.focus();
  };

  const choisir = (categorie, idee) => {
    setOuvert(false);
    setCategorieOuverte(null);
    setValeur("");
    champRef.current?.blur();
    onChoisir(categorie, idee);
  };

  const titreChamp = categorieOuverte
    ? `Rechercher dans ${categorieOuverte}…`
    : "Rechercher une idée…";

  const ligneIdee = (idee, afficherCategorie) => (
    <li key={idee.id}>
      <button
        type="button"
        className={styles["idee"]}
        onClick={() => choisir(idee.category || "Autre", idee)}
      >
        <span className={`${styles["miniature"]} ${idee.image ? "" : styles["miniature-vide"]}`}>
          {idee.image ? <img src={idee.image} alt="" loading="lazy" /> : "💡"}
        </span>

        <span className={styles["idee-texte"]}>
          <span className={styles["idee-titre"]}>{idee.title}</span>
          <span className={styles["idee-auteur"]}>
            {afficherCategorie && (
              <span className={styles["etiquette"]}>{idee.category || "Autre"}</span>
            )}
            <span>par {idee.authorName}</span>
            <span>♥ {idee.likedBy?.length || 0}</span>
          </span>
        </span>
      </button>
    </li>
  );

  const listeProfils = profilsTrouves.length > 0 && (
    <>
      <p className={`${styles["titre"]} ${styles["titre-profils"]}`}>Profils</p>
      <ul className={styles["liste"]}>
        {profilsTrouves.map((p) => {
          const nom = p.name || p.alias || "Nouvel utilisateur";
          return (
            <li key={p.email}>
              <button type="button" className={styles["idee"]} onClick={() => ouvrirProfil(p.email)}>
                <span
                  className={`${styles["miniature"]} ${styles["avatar"]} ${p.avatar ? "" : styles["miniature-vide"]}`}
                >
                  {p.avatar ? <img src={p.avatar} alt="" loading="lazy" /> : getInitial(nom)}
                </span>

                <span className={styles["idee-texte"]}>
                  <span className={styles["idee-titre"]}>{nom}</span>
                  <span className={styles["idee-auteur"]}>
                    {[p.alias && `@${p.alias}`, p.role].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );

  const connexionRequise = !membre && (
    <p className={styles["vide"]}>Connectez-vous pour rechercher des profils.</p>
  );

  return (
    <div className={styles["boite"]} ref={conteneurRef} role="search">
      <div className={styles["champ"]}>
        <svg className={styles["icone"]} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <line x1="12.6" y1="12.6" x2="17" y2="17" />
        </svg>

        {categorieOuverte && (
          <span className={styles["puce"]}>
            {iconeDe(categorieOuverte)} {categorieOuverte}
            <button
              type="button"
              className={styles["puce-fermer"]}
              aria-label={`Quitter la catégorie ${categorieOuverte}`}
              onClick={quitterCategorie}
            >
              ✕
            </button>
          </span>
        )}

        <input
          ref={champRef}
          type="text"
          value={valeur}
          placeholder={titreChamp}
          aria-label={titreChamp}
          aria-expanded={ouvert}
          autoComplete="off"
          maxLength={100}
          onChange={(e) => {
            setValeur(e.target.value);
            setOuvert(true);
          }}
          onFocus={() => setOuvert(true)}
          onClick={() => setOuvert(true)}
          onKeyDown={(e) => {
            // Retour arrière sur une barre vide : on quitte la catégorie
            if (e.key === "Backspace" && valeur === "" && categorieOuverte) quitterCategorie();
          }}
        />

        {valeur && (
          <button
            type="button"
            className={styles["effacer"]}
            aria-label="Effacer la recherche"
            onClick={() => {
              setValeur("");
              champRef.current?.focus();
            }}
          >
            ✕
          </button>
        )}
      </div>

      {ouvert && (
        <div className={styles["panneau"]} role="region" aria-label="Découvrir les idées">
          {/* 1) une catégorie est ouverte : ses idées */}
          {groupeOuvert && (
            <>
              <div className={styles["entete"]}>
                <button type="button" className={styles["retour"]} onClick={quitterCategorie}>
                  ‹ Catégories
                </button>
                <span className={styles["entete-nom"]}>
                  {iconeDe(groupeOuvert.nom)} {groupeOuvert.nom}
                </span>
                <span className={styles["nombre"]}>{groupeOuvert.liste.length}</span>
              </div>

              {resultats.length === 0 ? (
                <p className={styles["vide"]}>
                  {groupeOuvert.liste.length === 0
                    ? "Aucune idée dans cette catégorie pour l'instant."
                    : "Aucune idée ne correspond à votre recherche."}
                </p>
              ) : (
                <ul className={styles["liste"]}>{resultats.map((idee) => ligneIdee(idee, false))}</ul>
              )}

              {groupeOuvert.liste.length > 0 && (
                <button
                  type="button"
                  className={styles["voir-tout"]}
                  onClick={() => choisir(groupeOuvert.nom)}
                >
                  Voir ces idées sur la page
                </button>
              )}
            </>
          )}

          {/* 2) on tape sans catégorie : résultats dans toutes les idées */}
          {!groupeOuvert && recherche && (
            <>
              {categoriesTrouvees.length > 0 && (
                <div className={styles["pastilles"]}>
                  {categoriesTrouvees.map((g) => (
                    <button
                      key={g.nom}
                      type="button"
                      className={styles["pastille"]}
                      onClick={() => ouvrirCategorie(g.nom)}
                    >
                      {iconeDe(g.nom)} {g.nom}
                      <span className={styles["nombre"]}>{g.liste.length}</span>
                    </button>
                  ))}
                </div>
              )}

              {listeProfils}

              {resultats.length > 0 && (
                <>
                  <p className={`${styles["titre"]} ${styles["titre-profils"]}`}>Idées</p>
                  <ul className={styles["liste"]}>{resultats.map((idee) => ligneIdee(idee, true))}</ul>
                </>
              )}

              {resultats.length === 0 && profilsTrouves.length === 0 && (
                <p className={styles["vide"]}>Aucun résultat.</p>
              )}

              {connexionRequise}
            </>
          )}

          {/* 3) rien de tapé : les catégories en tuiles */}
          {!groupeOuvert && !recherche && (
            <>
              <p className={styles["titre"]}>Découvrir par catégorie</p>

              <div className={styles["tuiles"]}>
                {groupes.map((g) => {
                  const images = g.liste.filter((idee) => idee.image).slice(0, 3);
                  return (
                    <button
                      key={g.nom}
                      type="button"
                      className={`${styles["tuile"]} ${styles[`teinte-${g.rang % 6}`]} ${
                        g.liste.length === 0 ? styles["tuile-vide"] : ""
                      }`}
                      aria-label={`${g.nom}, ${g.liste.length} idée${g.liste.length > 1 ? "s" : ""}`}
                      onClick={() => ouvrirCategorie(g.nom)}
                    >
                      {images.length > 0 ? (
                        <span className={`${styles["mosaique"]} ${styles[`mosaique-${images.length}`]}`}>
                          {images.map((idee) => (
                            <img key={idee.id} src={idee.image} alt="" loading="lazy" />
                          ))}
                        </span>
                      ) : (
                        <span className={styles["tuile-icone"]} aria-hidden="true">
                          {iconeDe(g.nom)}
                        </span>
                      )}

                      <span className={styles["tuile-texte"]}>
                        <span className={styles["tuile-nom"]}>{g.nom}</span>
                        <span className={styles["tuile-nombre"]}>
                          {g.liste.length === 0
                            ? "Aucune idée"
                            : `${g.liste.length} idée${g.liste.length > 1 ? "s" : ""}`}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {listeProfils}
              {connexionRequise}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default BarreRecherche;