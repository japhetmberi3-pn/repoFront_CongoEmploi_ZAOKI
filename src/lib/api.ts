// Client HTTP minimal pour l'API ZAOKI (/api/v1), utilisable côté serveur et navigateur.

const PUBLIC_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";

export function apiBaseUrl(): string {
  if (typeof window === "undefined") return process.env.API_URL ?? PUBLIC_URL;
  return PUBLIC_URL;
}

export const TOKEN_KEY = "ce_token";

/** Événement émis après une écriture réussie : invalide le cache des données (use-api). */
export const MUTATION_EVENT = "ce:mutation";

/** Événement émis quand l'API refuse le jeton (expiré après 30 jours ou révoqué). */
export const SESSION_EXPIRED_EVENT = "ce:session-expired";

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }

  /** Premier message d'erreur pour un champ de formulaire. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

type Options = Omit<RequestInit, "body"> & {
  body?: unknown;
  token?: string | null;
  query?: Record<string, string | number | boolean | undefined | null>;
};

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const { body, token = getToken(), query, headers, ...init } = opts;

  const url = new URL(apiBaseUrl().replace(/\/$/, "") + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }

  const h = new Headers(headers);
  h.set("Accept", "application/json");
  if (token) h.set("Authorization", `Bearer ${token}`);

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    h.set("Content-Type", "application/json");
    payload = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: h, body: payload });
  } catch {
    throw new ApiError(0, "Impossible de joindre le serveur ZAOKI. Vérifiez votre connexion.");
  }

  const method = (init.method ?? "GET").toUpperCase();
  if (res.ok && method !== "GET" && typeof window !== "undefined") window.dispatchEvent(new Event(MUTATION_EVENT));

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  // Jeton expiré ou révoqué : on l'oublie et on prévient l'application (déconnexion + retour à la connexion)
  if (res.status === 401 && token && typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* stockage indisponible */
    }
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }

  if (!res.ok) {
    const message =
      data?.message ??
      (res.status === 401
        ? "Votre session a expiré. Reconnectez-vous."
        : res.status === 429
        ? "Trop de requêtes, réessayez dans un instant."
        : res.status === 403
          ? "Action non autorisée."
          : res.status === 404
            ? "Ressource introuvable."
            : "Une erreur est survenue.");
    throw new ApiError(res.status, message, data?.errors ?? {});
  }

  return data as T;
}

/** Variante pour les Server Components : renvoie null si l'API est indisponible. */
export async function apiSafe<T>(path: string, opts: Options & { revalidate?: number } = {}): Promise<T | null> {
  const { revalidate = 60, ...rest } = opts;
  try {
    return await api<T>(path, { token: null, next: { revalidate }, ...rest } as Options);
  } catch {
    return null;
  }
}

/** Téléchargement authentifié d'un fichier privé (CV, justificatif). */
export async function downloadFile(path: string, filename: string) {
  const res = await fetch(apiBaseUrl() + path, {
    headers: { Authorization: `Bearer ${getToken()}`, Accept: "*/*" },
  });
  if (!res.ok) throw new ApiError(res.status, "Téléchargement impossible.");
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** N'accepte que les chemins internes pour une redirection (?next=). */
export function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

/** L'utilisateur possède-t-il une permission ? (l'administrateur reçoit « * »). */
export function can(user: { permissions: string[] } | null | undefined, permission: string): boolean {
  return !!user && (user.permissions.includes("*") || user.permissions.includes(permission));
}

/** Premier message d'erreur lisible (champ ou message global). */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return Object.values(e.errors).flat()[0] ?? e.message;
  return "Une erreur est survenue.";
}

/**
 * Variante serveur qui renvoie aussi le code HTTP, pour les réponses porteuses de contenu
 * malgré une erreur (ex. 410 Gone d'une offre clôturée, avec des offres similaires).
 */
export async function apiWithStatus<T>(path: string, revalidate = 60): Promise<{ status: number; body: T | null }> {
  try {
    const res = await fetch(apiBaseUrl().replace(/\/$/, "") + path, {
      headers: { Accept: "application/json" },
      next: { revalidate },
    } as RequestInit);
    return { status: res.status, body: (await res.json().catch(() => null)) as T | null };
  } catch {
    return { status: 0, body: null };
  }
}
