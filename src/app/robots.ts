import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

// Espaces privés et pages de compte : inutiles (et parfois sensibles) pour les moteurs de recherche
const PRIVATE = [
  "/bff/",
  "/candidat",
  "/recruteur$", // l'espace recruteur, sans bloquer la page publique /recruteurs
  "/recruteur/",
  "/admin",
  "/compte",
  "/notifications",
  "/connexion",
  "/mot-de-passe-oublie",
  "/reinitialiser-mot-de-passe",
  "/verifier-email",
];

export default function robots(): MetadataRoute.Robots {
  // Hors production (préproduction, local), on interdit tout pour éviter l'indexation de doublons
  if (process.env.NEXT_PUBLIC_ALLOW_INDEXING === "false") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
