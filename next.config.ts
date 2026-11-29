import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Origine de l'API (liens signés de vérification d'e-mail appelés depuis le navigateur)
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8001/api/v1").origin;
  } catch {
    return "";
  }
})();

const GOOGLE = "https://accounts.google.com";

/**
 * Politique de sécurité du contenu : seuls nos scripts et ceux de Google Identity sont autorisés,
 * aucune intégration du site dans une iframe tierce (anti-clickjacking), aucun envoi de formulaire ailleurs.
 * 'unsafe-inline' reste nécessaire aux scripts d'hydratation de Next ; le jeton de session étant en cookie
 * httpOnly, un script injecté ne pourrait de toute façon pas le lire.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${GOOGLE}${isDev ? " 'unsafe-eval'" : ""}`,
  `style-src 'self' 'unsafe-inline' ${GOOGLE}`,
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin} ${GOOGLE}${isDev ? " ws: http://localhost:* http://127.0.0.1:*" : ""}`,
  `frame-src ${GOOGLE}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }, // popup Google Identity
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Le proxy de session ne doit jamais être mis en cache ni indexé
      { source: "/bff/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

export default nextConfig;
