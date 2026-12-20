import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./Dashboard.module.css";

import { loadIdees, subscribeIdees } from "../../services/IdeeStorage.js";
import {
  getProfileByKey,
  getDisplayName,
  getInitial,
  getCurrentKey,
} from "../../services/ProfileStorage.js";

const PERIODS = [
  { id: "all", label: "Tout", days: null },
  { id: "30", label: "30 jours", days: 30 },
  { id: "7", label: "7 jours", days: 7 },
];

const DAY = 24 * 60 * 60 * 1000;

const likesOf = (idee) => idee.likedBy?.length || 0;
const commentsOf = (idee) => idee.comments?.length || 0;

function Avatar({ profile }) {
  return (
    <span className={styles.avatar}>
      {profile.avatar ? (
        <img src={profile.avatar} alt="" />
      ) : (
        getInitial(getDisplayName(profile))
      )}
    </span>
  );
}

// view = "kpi"     -> header, period filter and key figures (opened from the profile menu)
// view = "details" -> charts and rankings only (opened from the home menu)
// view = "all"     -> everything (never used by default)
function Dashboard({ view = "kpi" }) {
  const showKpi = view !== "details";
  const showDetails = view !== "kpi";
  // profile dashboard: only the ideas of the logged-in user
  const personal = view === "kpi";

  const [allIdees, setAllIdees] = useState(loadIdees);
  const [chosenPeriod, setPeriod] = useState("all");
  const period = showKpi ? chosenPeriod : "all";
  const [now] = useState(() => Date.now());
  const [myKey] = useState(getCurrentKey);

  useEffect(() => {
    return subscribeIdees(() => setAllIdees(loadIdees()));
  }, []);

  const stats = useMemo(() => {
    const source = personal
      ? allIdees.filter((i) => i.authorKey === myKey)
      : allIdees;
    const days = PERIODS.find((p) => p.id === period)?.days;
    const idees = days
      ? source.filter((i) => i.createdAt >= now - days * DAY)
      : source;

    const totalLikes = idees.reduce((s, i) => s + likesOf(i), 0);
    const totalComments = idees.reduce((s, i) => s + commentsOf(i), 0);

    // ideas per category
    const byCategory = {};
    idees.forEach((i) => {
      const name = i.category || "Autre";
      byCategory[name] = (byCategory[name] || 0) + 1;
    });
    const categories = Object.entries(byCategory)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // top ideas (likes first, comments break ties)
    const topIdees = [...idees]
      .sort(
        (a, b) =>
          likesOf(b) - likesOf(a) || commentsOf(b) - commentsOf(a)
      )
      .slice(0, 5)
      .map((idee) => ({
        idee,
        author: getProfileByKey(idee.authorKey),
      }));

    // top users: likes received on their ideas
    const byUser = {};
    idees.forEach((i) => {
      const u = (byUser[i.authorKey] ||= {
        key: i.authorKey,
        ideas: 0,
        likes: 0,
        comments: 0,
      });
      u.ideas += 1;
      u.likes += likesOf(i);
      u.comments += commentsOf(i);
    });
    const users = Object.values(byUser);
    const topUsers = [...users]
      .sort(
        (a, b) =>
          b.likes - a.likes ||
          b.comments - a.comments ||
          b.ideas - a.ideas
      )
      .slice(0, 5)
      .map((u) => ({ ...u, profile: getProfileByKey(u.key) }));

    // ideas published over the last 7 days (not affected by the filter)
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const week = Array.from({ length: 7 }, (_, n) => {
      const start = startOfToday.getTime() - (6 - n) * DAY;
      const count = source.filter(
        (i) => i.createdAt >= start && i.createdAt < start + DAY
      ).length;
      return {
        label: new Date(start).toLocaleDateString("fr-FR", {
          weekday: "short",
        }),
        count,
      };
    });

    // people (other than me) who liked or commented on my ideas
    const reactors = new Set();
    idees.forEach((i) => {
      (i.likedBy || []).forEach((k) => reactors.add(k));
      (i.comments || []).forEach((c) => reactors.add(c.authorKey));
    });
    reactors.delete(myKey);

    return {
      count: idees.length,
      totalLikes,
      totalComments,
      contributors: personal ? reactors.size : users.length,
      categories,
      topIdees,
      topUsers,
      week,
    };
  }, [allIdees, period, now, personal, myKey]);

  const maxCategory = Math.max(1, ...stats.categories.map((c) => c.count));
  const maxWeek = Math.max(1, ...stats.week.map((d) => d.count));
  const maxUserLikes = Math.max(1, ...stats.topUsers.map((u) => u.likes));

  const kpis = [
    { label: "Idées", value: stats.count, icon: "💡" },
    { label: "J'aime", value: stats.totalLikes, icon: "♥️" },
    { label: "Commentaires", value: stats.totalComments, icon: "✎" },
    {
      label: personal ? "Personnes engagées" : "Contributeurs",
      value: stats.contributors,
      icon: "♙",
    },
  ];

  return (
    <div className={styles.page}>
      {showKpi && (
      <header className={styles.top}>
        <Link to="/acceuil" className={styles.back}>
          ← Retour à l'accueil
        </Link>

        <div className={styles.titleRow}>
          <div>
            <h1>Tableau de bord</h1>
            <p>
              {personal
                ? "Les statistiques de votre profil."
                : "Les idées et les utilisateurs qui comptent le plus."}
            </p>
          </div>

          <div
            className={styles.periods}
            role="group"
            aria-label="Période"
          >
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                className={period === p.id ? styles.periodOn : ""}
                aria-pressed={period === p.id}
                onClick={() => setPeriod(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </header>
      )}

      <main
        className={`${styles.content} ${
          showKpi ? "" : styles.contentOnly
        }`}
      >
        {/* back button (details view has no header) */}
        {!showKpi && (
          <Link to="/acceuil" className={styles.backTop}>
            ← Retour à l'accueil
          </Link>
        )}

        {/* KPI */}
        {showKpi && (
        <section className={styles.kpis} aria-label="Chiffres clés">
          {kpis.map((k) => (
            <div className={styles.kpi} key={k.label}>
              <span className={styles.kpiIcon} aria-hidden="true">
                {k.icon}
              </span>
              <div>
                <span className={styles.kpiLabel}>{k.label}</span>
                <strong className={styles.kpiValue}>{k.value}</strong>
              </div>
            </div>
          ))}
        </section>
        )}

        {showDetails && (stats.count === 0 ? (
          <div className={styles.empty}>
            Aucune idée sur cette période. Les statistiques apparaîtront dès
            qu'une idée sera partagée.
          </div>
        ) : (
          <>
            <div className={styles.grid2}>
              {/* categories */}
              <section className={styles.card}>
                <h2>Idées par catégorie</h2>
                <ul className={styles.bars}>
                  {stats.categories.map((c) => (
                    <li key={c.name}>
                      <span className={styles.barLabel}>{c.name}</span>
                      <span className={styles.track}>
                        <span
                          className={styles.fill}
                          style={{ width: `${(c.count / maxCategory) * 100}%` }}
                        />
                      </span>
                      <span className={styles.barValue}>{c.count}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* last 7 days */}
              <section className={styles.card}>
                <h2>Idées publiées (7 derniers jours)</h2>
                <div className={styles.columns}>
                  {stats.week.map((d, i) => (
                    <div className={styles.col} key={i}>
                      <span className={styles.colValue}>{d.count}</span>
                      <span className={styles.colTrack}>
                        <span
                          className={styles.colFill}
                          style={{
                            height: `${(d.count / maxWeek) * 100}%`,
                          }}
                        />
                      </span>
                      <span className={styles.colLabel}>{d.label}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className={styles.grid2}>
              {/* top users */}
              <section className={styles.card}>
                <h2>★ Utilisateurs populaires</h2>
                <p className={styles.hint}>
                  Classés par J'aime reçus sur leurs idées.
                </p>

                <ol className={styles.ranking}>
                  {stats.topUsers.map((u, i) => (
                    <li key={u.key}>
                      <span className={styles.rank}>{i + 1}</span>
                      <Avatar profile={u.profile} />
                      <div className={styles.rankBody}>
                        <strong>{getDisplayName(u.profile)}</strong>
                        <span className={styles.rankMeta}>
                          {u.ideas} idée{u.ideas > 1 ? "s" : ""} · ✎{" "}
                          {u.comments}
                        </span>
                        <span className={styles.track}>
                          <span
                            className={styles.fill}
                            style={{
                              width: `${(u.likes / maxUserLikes) * 100}%`,
                            }}
                          />
                        </span>
                      </div>
                      <span className={styles.score}>♥️ {u.likes}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {/* top ideas */}
              <section className={styles.card}>
                <h2>★ Idées populaires</h2>
                <p className={styles.hint}>
                  Classées par J'aime, puis par commentaires.
                </p>

                <ol className={styles.ranking}>
                  {stats.topIdees.map(({ idee, author }, i) => (
                    <li key={idee.id}>
                      <span className={styles.rank}>{i + 1}</span>
                      <div className={styles.rankBody}>
                        <strong>{idee.title}</strong>
                        <span className={styles.rankMeta}>
                          {idee.category} · {getDisplayName(author)}
                        </span>
                      </div>
                      <span className={styles.score}>
                        ♥️ {likesOf(idee)} · ✎ {commentsOf(idee)}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </>
        ))}
      </main>
    </div>
  );
}

export default Dashboard;
