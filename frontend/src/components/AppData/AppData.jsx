import React, { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getToken } from "../../services/api";
import { hydrateProfiles, flushProfile } from "../../services/ProfileStorage";
import { hydrateIdees } from "../../services/IdeeStorage";
import { hydrateFriends } from "../../services/FriendStorage";
import { hydrateNotifications } from "../../services/NotificationStorage";

const REFRESH_MS = 60000;

let loadedFor = null;


const VISITOR_PAGES = ["/", "/acceuil"];

function AppData() {
  const location = useLocation();
  const logged = Boolean(getToken());
  const allowed = logged || VISITOR_PAGES.includes(location.pathname);

  const [ready, setReady] = useState(() => loadedFor === getToken());
  const [error, setError] = useState("");

  useEffect(() => {
    if (!allowed) return undefined;
    let alive = true;

   
    const loadSecondary = () => {
      if (!logged) return;
      hydrateFriends().catch(() => {});
      hydrateNotifications().catch(() => {});
    };
    const load = () =>
      logged ? Promise.all([hydrateProfiles(), hydrateIdees()]) : hydrateIdees();

    load()
      .then(() => {
        loadedFor = getToken();
        if (alive) setReady(true);
      })
      .catch((err) => {
        if (!alive) return;
        if (logged) setError(err.message);
        else setReady(true); // visiteur : on affiche la page quand même
      });
    loadSecondary();

    const timer = setInterval(() => {
      if (document.hidden) return; // onglet caché : rien à rafraîchir
      load().catch(() => {});
      loadSecondary();
    }, REFRESH_MS);
   
    if (logged) window.addEventListener("beforeunload", flushProfile);

    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("beforeunload", flushProfile);
    };
  }, [logged, allowed]);

  if (!allowed) return <Navigate to="/" replace />;

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#c0392b" }}>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Réessayer</button>
      </div>
    );
  }

  if (!ready) {
    return <p style={{ padding: 40, textAlign: "center", color: "#7b3f00" }}>Chargement…</p>;
  }

  return <Outlet />;
}

export default AppData;