"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, LEGACY_TOKEN_KEY, SESSION_EXPIRED_EVENT } from "@/lib/api";
import { clearApiCache } from "@/lib/use-api";
import type { Me } from "@/lib/types";

type AuthState = {
  user: Me | null;
  loading: boolean;
  /**
   * Vrai une fois le profil confirmé par l'API pendant cette visite. Le profil mémorisé dans l'onglet
   * (sessionStorage) peut être modifié à la main : il sert à l'affichage, jamais à décider d'un accès.
   */
  verified: boolean;
  /** Vrai si l'utilisateur a été déconnecté parce que son jeton a expiré. */
  sessionExpired: boolean;
  /** À appeler après une connexion réussie : le proxy /bff a déjà posé le cookie de session httpOnly. */
  login: () => Promise<Me | null>;
  /** Déconnexion (l'option `remote` est conservée pour compatibilité : le proxy efface toujours le cookie). */
  logout: (opts?: { remote?: boolean }) => Promise<void>;
  refresh: () => Promise<Me | null>;
};

const AuthContext = createContext<AuthState | null>(null);

/** Le jeton ne vit plus dans le navigateur : on efface l'ancienne copie éventuelle (versions précédentes). */
function forgetLegacyToken() {
  try {
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    /* stockage indisponible */
  }
}

// Profil mémorisé pour l'onglet : les espaces connectés s'affichent sans attendre /me
const ME_KEY = "ce_me";

function readCachedMe(): Me | null {
  try {
    const raw = sessionStorage.getItem(ME_KEY);
    return raw ? (JSON.parse(raw) as Me) : null;
  } catch {
    return null;
  }
}

function writeCachedMe(me: Me | null) {
  try {
    if (me) sessionStorage.setItem(ME_KEY, JSON.stringify(me));
    else sessionStorage.removeItem(ME_KEY);
  } catch {
    /* stockage indisponible */
  }
}


export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refresh = useCallback(async () => {
    // Affichage immédiat avec le profil mémorisé, puis confirmation par l'API
    const cached = readCachedMe();
    if (cached) {
      setUser((u) => u ?? cached);
      setLoading(false);
    }
    try {
      const { data } = await api<{ data: Me }>("/me");
      writeCachedMe(data);
      setUser(data);
      setVerified(true);
      return data;
    } catch (e) {
      // Erreur réseau passagère : on garde la session ; jeton refusé (401) : déconnexion
      if ((e as { status?: number }).status === 0 && cached) {
        // API momentanément injoignable : affichage avec le profil mémorisé (aucune donnée ne peut être chargée)
        setVerified(true);
        return cached;
      }
      // Pas de session (401) : visiteur non connecté
      writeCachedMe(null);
      clearApiCache();
      setUser(null);
      setVerified(false);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    forgetLegacyToken();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronisation initiale avec la session (cookie)
    refresh();
  }, [refresh]);

  // Jeton refusé par l'API pendant la navigation → déconnexion locale
  useEffect(() => {
    const onExpired = () => {
      writeCachedMe(null);
      clearApiCache();
      setVerified(false);
      setUser((u) => {
        if (u) setSessionExpired(true);
        return null;
      });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(async () => {
    setSessionExpired(false);
    return refresh();
  }, [refresh]);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- signature conservée pour les appels existants
  const logout = useCallback(async (_opts: { remote?: boolean } = {}) => {
    // Toujours passer par le proxy : c'est lui qui efface le cookie httpOnly (inaccessible au JavaScript)
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* session déjà révoquée : le proxy a effacé le cookie sur le 401 */
    }
    writeCachedMe(null);
    clearApiCache();
    setUser(null);
    setVerified(false);
  }, []);

  const value = useMemo(
    () => ({ user, loading, verified, sessionExpired, login, logout, refresh }),
    [user, loading, verified, sessionExpired, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans <AuthProvider>");
  return ctx;
}

/** Espace par défaut après connexion selon le profil. */
export function homeFor(user: Me): string {
  if (user.capabilities.is_admin || user.capabilities.is_moderator) return "/admin";
  if (user.capabilities.is_recruiter) return "/recruteur";
  return "/candidat";
}
