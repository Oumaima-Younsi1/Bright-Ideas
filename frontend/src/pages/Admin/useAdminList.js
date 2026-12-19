import { useEffect, useState } from "react";

// Charge une liste depuis l'API et gère chargement / erreur / message de succès
export function useAdminList(fetcher) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = async () => {
    try {
      setItems((await fetcher()) || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    fetcher()
      .then((data) => setItems(data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // exécute une action admin puis recharge la liste
  const perform = async (action, successMessage) => {
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successMessage);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return { items, loading, error, notice, reload, perform };
}
