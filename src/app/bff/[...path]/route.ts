import { NextRequest, NextResponse } from "next/server";

/**
 * Proxy « backend for frontend » vers l'API ZAOKI.
 *
 * Le jeton de connexion ne quitte jamais le serveur Next : il est rangé dans un cookie httpOnly
 * (illisible par JavaScript, donc hors de portée d'une faille XSS) et ajouté ici à chaque appel.
 * - connexion / inscription / Google : le jeton renvoyé par l'API est retiré de la réponse et mis en cookie ;
 * - 401 de l'API, déconnexion, suppression du compte : le cookie est effacé ;
 * - écritures (POST, PATCH…) : en-tête X-ZAOKI-CSRF + même origine exigés (protection CSRF) ;
 * - l'IP du visiteur est transmise à l'API (limitation de débit et verrouillage par IP).
 */

export const dynamic = "force-dynamic";

const API = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8001/api/v1").replace(/\/$/, "");
const SESSION_COOKIE = "zaoki_session";
const MAX_AGE = 30 * 24 * 3600; // durée de vie des jetons Sanctum (30 jours)

const TOKEN_ROUTES = new Set(["auth/login", "auth/register", "auth/google"]);
const LOGOUT_ROUTES = new Set(["auth/logout", "auth/logout-all"]);
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const FORWARDED_REQUEST_HEADERS = ["accept", "content-type", "accept-language", "user-agent"];
const FORWARDED_RESPONSE_HEADERS = ["content-type", "content-disposition", "retry-after", "x-ratelimit-limit", "x-ratelimit-remaining", "cache-control"];

function json(status: number, message: string) {
  return NextResponse.json({ message }, { status });
}

/** L'appel vient-il de notre propre site ? (comparaison de l'en-tête Origin avec l'hôte demandé) */
function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  const host = req.headers.get("host");
  try {
    return !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}

/**
 * IP du visiteur, transmise à l'API pour ses limites par adresse.
 * Ces en-têtes ne sont crus que si un proxy de confiance (Nginx) les ÉCRASE devant Next :
 * BFF_TRUST_PROXY=1 en production. Sinon un visiteur pourrait s'inventer une IP à chaque requête.
 */
const TRUST_PROXY = process.env.BFF_TRUST_PROXY === "1";
const IP_PATTERN = /^[0-9a-fA-F:.]{2,45}$/;

function clientIp(req: NextRequest): string | null {
  if (!TRUST_PROXY) return null;
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return ip && IP_PATTERN.test(ip) ? ip : null;
}

/** Taille maximale d'un envoi (justificatif : 8 Mo côté API) : au-delà, refus sans tout charger en mémoire. */
const MAX_BODY_BYTES = 10 * 1024 * 1024;

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;

  // Chemin strict : segments simples uniquement (pas de « .. », pas d'URL absolue glissée dans le chemin)
  if (!path.every((s) => /^[A-Za-z0-9._~-]+$/.test(s) && s !== "." && s !== "..")) {
    return json(400, "Chemin invalide.");
  }
  const route = path.join("/");
  const method = req.method.toUpperCase();

  if (!SAFE_METHODS.has(method) && (req.headers.get("x-zaoki-csrf") !== "1" || !sameOrigin(req))) {
    return json(403, "Requête refusée (origine non autorisée).");
  }

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) {
    return json(413, "Fichier trop volumineux (10 Mo maximum).");
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;

  // Pas de session : inutile d'interroger l'API pour le profil
  if (route === "me" && method === "GET" && !token) {
    return json(401, "Authentification requise.");
  }

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  if (token) headers.set("authorization", `Bearer ${token}`);
  const ip = clientIp(req);
  if (ip) headers.set("x-forwarded-for", ip);

  let body: ArrayBuffer | undefined;
  if (!SAFE_METHODS.has(method)) {
    body = await req.arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) return json(413, "Fichier trop volumineux (10 Mo maximum).");
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API}/${route}${req.nextUrl.search}`, {
      method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return json(502, "Impossible de joindre le serveur ZAOKI.");
  }

  const outHeaders = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const v = upstream.headers.get(name);
    if (v) outHeaders.set(name, v);
  }

  // Connexion réussie : le jeton passe dans le cookie httpOnly et disparaît de la réponse
  if (TOKEN_ROUTES.has(route) && upstream.ok && (upstream.headers.get("content-type") ?? "").includes("json")) {
    const data = (await upstream.json()) as Record<string, unknown>;
    const newToken = typeof data.token === "string" ? data.token : null;
    delete data.token;
    const res = NextResponse.json(data, { status: upstream.status, headers: outHeaders });
    if (newToken) {
      res.cookies.set(SESSION_COOKIE, newToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: MAX_AGE,
      });
    }
    return res;
  }

  const res = new NextResponse(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: outHeaders });

  const endsSession =
    upstream.status === 401 ||
    (upstream.ok && (LOGOUT_ROUTES.has(route) || (route === "me" && method === "DELETE")));
  if (endsSession && token) res.cookies.delete(SESSION_COOKIE);

  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
