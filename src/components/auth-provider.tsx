"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, SESSION_EXPIRED_EVENT, TOKEN_KEY } from "@/lib/api";
import { clearApiCache } from "@/lib/use-api";
import type { Me } from "@/lib/types";

type AuthState = {
  user: Me | null;
  loading: boolean;
  /** Vrai si l'utilisateur a été déconnecté parce que son jeton a expiré. */
  sessionExpired: boolean;
  login: (token: string) => Promise<Me | null>;
  /** `remote: false` : jeton déjà révoqué côté serveur (ex. « tous les appareils »), pas d'appel à l'API. */
  logout: (opts?: { remote?: boolean }) => Promise<void>;
  refresh: () => Promise<Me | null>;
};

const AuthContext = createContext<AuthState | null>(null);

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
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

function writeToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* stockage indisponible (navigation privée) */
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const refresh = useCallback(async () => {
    if (!readToken()) {
      writeCachedMe(null);
      setUser(null);
      setLoading(false);
      return null;
    }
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
      return data;
    } catch (e) {
      // Erreur réseau passagère : on garde la session ; jeton refusé (401) : déconnexion
      if ((e as { status?: number }).status === 0 && cached) return cached;
      writeToken(null);
      writeCachedMe(null);
      clearApiCache();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronisation initiale avec le jeton stocké
    refresh();
  }, [refresh]);

  // Jeton refusé par l'API pendant la navigation → déconnexion locale
  useEffect(() => {
    const onExpired = () => {
      writeCachedMe(null);
      clearApiCache();
      setUser((u) => {
        if (u) setSessionExpired(true);
        return null;
      });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const login = useCallback(
    async (token: string) => {
      writeToken(token);
      setSessionExpired(false);
      return refresh();
    },
    [refresh],
  );

  const logout = useCallback(async ({ remote = true }: { remote?: boolean } = {}) => {
    if (remote) {
      try {
        await api("/auth/logout", { method: "POST" });
      } catch {
        /* jeton déjà invalide */
      }
    }
    writeToken(null);
    writeCachedMe(null);
    clearApiCache();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, sessionExpired, login, logout, refresh }),
    [user, loading, sessionExpired, login, logout, refresh],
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
