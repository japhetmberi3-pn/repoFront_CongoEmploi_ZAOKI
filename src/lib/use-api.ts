"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, MUTATION_EVENT } from "./api";

/**
 * Cache mémoire des réponses (durée de la session d'onglet) : en revenant sur une page déjà vue,
 * les données s'affichent instantanément puis sont rafraîchies en arrière-plan (stale-while-revalidate).
 */
const cache = new Map<string, { data: unknown; at: number }>();
const inflight = new Map<string, Promise<unknown>>();

/** Évite seulement les appels en double lors de remontages rapprochés ; au-delà, on revalide toujours. */
const FRESH_MS = 2_000;

// Après toute écriture réussie (POST/PATCH/PUT/DELETE), les données en cache sont marquées périmées
if (typeof window !== "undefined") {
  window.addEventListener(MUTATION_EVENT, () => {
    for (const entry of cache.values()) entry.at = 0;
  });
}

/** À appeler à la déconnexion : les données d'un compte ne doivent pas rester en mémoire. */
export function clearApiCache() {
  cache.clear();
  inflight.clear();
}

function fetchShared<T>(key: string, path: string, query?: Record<string, string | number | undefined>) {
  // Requêtes identiques simultanées (ex. deux composants) : un seul appel réseau
  let p = inflight.get(key) as Promise<T> | undefined;
  if (!p) {
    p = api<T>(path, { query }).finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  return p;
}

/** Chargement d'une ressource authentifiée, avec cache et rechargement manuel. */
export function useApi<T>(path: string | null, query?: Record<string, string | number | undefined>) {
  const key = path ? path + JSON.stringify(query ?? {}) : null;
  const cached = key ? (cache.get(key) as { data: T; at: number } | undefined) : undefined;

  const [data, setDataState] = useState<T | null>(cached?.data ?? null);
  const [error, setError] = useState<ApiError | null>(null);
  // Pas d'indicateur de chargement si des données (même anciennes) sont déjà affichables
  const [loading, setLoading] = useState(!cached);
  const [shownKey, setShownKey] = useState(key);

  // Changement de paramètres (filtre, page…) : afficher le cache de la nouvelle clé s'il existe
  if (key !== shownKey) {
    setShownKey(key);
    setDataState(cached?.data ?? null);
    setLoading(!cached);
  }

  const load = useCallback(
    async (force = true) => {
      if (!path || !key) return;
      const hit = cache.get(key);
      if (!force && hit && Date.now() - hit.at < FRESH_MS) return;
      if (!hit) setLoading(true);
      try {
        const fresh = await fetchShared<T>(key, path, query);
        cache.set(key, { data: fresh, at: Date.now() });
        setDataState(fresh);
        setError(null);
      } catch (e) {
        setError(e as ApiError);
      } finally {
        setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement à la demande (synchronisation avec l'API)
    load(false);
  }, [load]);

  /** Mise à jour locale (optimiste) : garde le cache synchronisé. */
  const setData = useCallback(
    (updater: T | null | ((prev: T | null) => T | null)) => {
      setDataState((prev) => {
        const next = typeof updater === "function" ? (updater as (p: T | null) => T | null)(prev) : updater;
        if (key && next !== null) cache.set(key, { data: next, at: Date.now() });
        return next;
      });
    },
    [key],
  );

  const reload = useCallback(() => load(true), [load]);

  return { data, error, loading, reload, setData };
}

// Référentiels (villes, secteurs, énumérations) mis en cache pour la session
let refsPromise: Promise<import("./types").References> | null = null;

export function useReferences() {
  const [refs, setRefs] = useState<import("./types").References | null>(null);
  useEffect(() => {
    refsPromise ??= api<{ data: import("./types").References }>("/references", { token: null }).then((r) => r.data);
    refsPromise.then(setRefs).catch(() => {
      refsPromise = null;
    });
  }, []);
  return refs;
}
