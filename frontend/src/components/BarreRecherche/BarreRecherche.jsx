import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "./BarreRecherche.module.css";
import { CATEGORIES } from "../../services/IdeeStorage";

const NB_IDEES_PAR_CATEGORIE = 3;

// minuscules et sans accents : « energie » trouve « énergie »
const sansAccents = (texte = "") => texte.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();
const motsDe = (texte) => sansAccents(texte).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/*
  Barre « Rechercher une idée ».
  Un clic sur la barre ouvre un panneau « Découvrir » : chaque catégorie avec ses idées.
  On peut taper pour filtrer (titre, description, auteur ou catégorie).
  - idees : toutes les idées (celles de la page d'accueil)
  - onChoisir(categorie, idee) : appelé quand on clique sur une catégorie (idee absente)
    ou sur une idée
*/
function BarreRecherche({ idees, onChoisir }) {
  const [valeur, setValeur] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const conteneurRef = useRef(null);
  const champRef = useRef(null);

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

  const recherche = valeur.trim() !== "";

  // idées regroupées par catégorie (les plus récentes d'abord), filtrées par la recherche
  const groupes = useMemo(() => {
    const mots = motsDe(valeur);
    const parCategorie = new Map();
    const recentesDabord = [...idees].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    recentesDabord.forEach((idee) => {
      const categorie = idee.category || "Autre";
      const texte = sansAccents(`${idee.title} ${idee.description} ${idee.authorName || ""} ${categorie}`);
      if (!mots.every((mot) => texte.includes(mot))) return;
      if (!parCategorie.has(categorie)) parCategorie.set(categorie, []);
      parCategorie.get(categorie).push(idee);
    });

    // ordre des catégories : celles du formulaire d'abord, puis les autres
    const ordre = [...CATEGORIES, ...parCategorie.keys()];
    return [...new Set(ordre)]
      .filter((nom) => parCategorie.has(nom))
      .map((nom) => ({ nom, liste: parCategorie.get(nom) }));
  }, [valeur, idees]);

  const choisir = (categorie, idee) => {
    setOuvert(false);
    champRef.current?.blur();
    onChoisir(categorie, idee);
  };

  const maximum = recherche ? NB_IDEES_PAR_CATEGORIE + 2 : NB_IDEES_PAR_CATEGORIE;

  return (
    <div className={styles["boite"]} ref={conteneurRef} role="search">
      <div className={styles["champ"]}>
        <svg className={styles["icone"]} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <line x1="12.6" y1="12.6" x2="17" y2="17" />
        </svg>

        <input
          ref={champRef}
          type="text"
          value={valeur}
          placeholder="Rechercher une idée…"
          aria-label="Rechercher une idée"
          aria-expanded={ouvert}
          autoComplete="off"
          maxLength={100}
          onChange={(e) => {
            setValeur(e.target.value);
            setOuvert(true);
          }}
          onFocus={() => setOuvert(true)}
          onClick={() => setOuvert(true)}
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
          {groupes.length === 0 ? (
            <p className={styles["vide"]}>
              {idees.length === 0
                ? "Aucune idée partagée pour l'instant."
                : "Aucune idée ne correspond à votre recherche."}
            </p>
          ) : (
            <p className={styles["titre"]}>{recherche ? "Résultats" : "Découvrir par catégorie"}</p>
          )}

          {groupes.map(({ nom, liste }) => (
            <section key={nom} className={styles["groupe"]}>
              <button type="button" className={styles["categorie"]} onClick={() => choisir(nom)}>
                <span>{nom}</span>
                <span className={styles["nombre"]}>{liste.length}</span>
              </button>

              <ul>
                {liste.slice(0, maximum).map((idee) => (
                  <li key={idee.id}>
                    <button type="button" className={styles["idee"]} onClick={() => choisir(nom, idee)}>
                      <span className={styles["idee-titre"]}>{idee.title}</span>
                      <span className={styles["idee-auteur"]}>par {idee.authorName}</span>
                    </button>
                  </li>
                ))}
              </ul>

              {liste.length > maximum && (
                <button type="button" className={styles["voir-tout"]} onClick={() => choisir(nom)}>
                  Voir les {liste.length} idées
                </button>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default BarreRecherche;