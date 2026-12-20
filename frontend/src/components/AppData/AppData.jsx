import React, { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { getToken } from "../../services/api";
import { hydrateProfiles, flushProfile } from "../../services/ProfileStorage";
import { hydrateIdees } from "../../services/IdeeStorage";
import { hydrateFriends } from "../../services/FriendStorage";
import { hydrateNotifications } from "../../services/NotificationStorage";

const REFRESH_MS = 20000;

// Charge les données depuis MongoDB (profils + idées + amis + notifications) avant d'afficher les pages
// de l'application, puis les rafraîchit régulièrement.
function AppData() {
  const logged = Boolean(getToken());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!logged) return undefined;
    let alive = true;
    const load = () => Promise.all([
      hydrateProfiles(),
      hydrateIdees(),
      hydrateFriends(),
      hydrateNotifications(),
    ]);

    load()
      .then(() => alive && setReady(true))
      .catch((err) => alive && setError(err.message));

    const timer = setInterval(() => load().catch(() => {}), REFRESH_MS);
    // si la page se ferme, on enregistre d'abord les modifications en attente
    window.addEventListener("beforeunload", flushProfile);

    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("beforeunload", flushProfile);
    };
  }, [logged]);

  if (!logged) return <Navigate to="/" replace />;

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
