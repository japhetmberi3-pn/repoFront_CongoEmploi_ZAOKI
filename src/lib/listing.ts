// URL publiques des listes d'offres, alignées sur config/congo.php → seo.paths du backend.
// Une liste filtrée sur UN seul critère « d'atterrissage » (ville, type ou secteur) a sa propre URL indexable.

export type ListingParams = Record<string, string | undefined>;

const LANDING: Record<string, (v: string) => string> = {
  city: (v) => `/emplois/${encodeURIComponent(v)}`,
  type: (v) => `/offres/type/${encodeURIComponent(v)}`,
  sector: (v) => `/offres/secteur/${encodeURIComponent(v)}`,
};

/** URL d'une liste d'offres pour un jeu de filtres (page d'atterrissage si possible). */
export function listingHref(params: ListingParams): string {
  const active = Object.entries(params).filter(([, v]) => v !== undefined && v !== "");
  const keys = active.map(([k]) => k).filter((k) => k !== "page");
  if (keys.length === 1 && LANDING[keys[0]]) {
    const value = params[keys[0]]!;
    const page = params.page && params.page !== "1" ? `?page=${params.page}` : "";
    return LANDING[keys[0]](value) + page;
  }
  const qs = new URLSearchParams(active.filter(([k, v]) => !(k === "page" && v === "1")) as [string, string][]);
  return `/offres${qs.size ? `?${qs}` : ""}`;
}

export const cityHref = (slug: string) => LANDING.city(slug);
export const typeHref = (type: string) => LANDING.type(type);
export const sectorHref = (slug: string) => LANDING.sector(slug);
