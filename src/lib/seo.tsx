// Aides SEO : données structurées schema.org (JSON-LD) et textes de description.
import type { Metadata } from "next";
import { site } from "./site";

/** Insère un bloc JSON-LD (les « < » sont échappés pour éviter toute injection). */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** Bloc `seo` renvoyé par l'API (App\\Services\\SeoService). */
export type SeoBlock = {
  title: string;
  heading?: string;
  description: string;
  canonical_url: string;
  robots: string;
  open_graph?: Record<string, string | number>;
  twitter?: Record<string, string>;
  json_ld?: object[];
};

/**
 * Métadonnées Next à partir du bloc `seo` de l'API (source unique du référencement).
 * L'image de partage n'est pas reprise : elle est générée par les fichiers opengraph-image du frontend.
 */
export function seoMetadata(seo: SeoBlock): Metadata {
  const og = seo.open_graph ?? {};
  const str = (k: string) => (og[k] != null ? String(og[k]) : undefined);
  const ogType = str("og:type");
  return {
    // Le titre de l'API contient déjà « | ZAOKI » quand il y a la place : pas de gabarit
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: seo.canonical_url },
    robots: seo.robots,
    openGraph: {
      type: ogType === "profile" || ogType === "article" ? ogType : "website",
      siteName: str("og:site_name"),
      locale: str("og:locale"),
      title: str("og:title") ?? seo.title,
      description: str("og:description") ?? seo.description,
      url: str("og:url") ?? seo.canonical_url,
    },
    twitter: {
      card: "summary_large_image",
      site: seo.twitter?.["twitter:site"],
      title: seo.twitter?.["twitter:title"] ?? seo.title,
      description: seo.twitter?.["twitter:description"] ?? seo.description,
    },
  };
}

/** Insère tous les blocs JSON-LD fournis par l'API. */
export function SeoJsonLd({ seo }: { seo?: SeoBlock | null }) {
  if (!seo?.json_ld?.length) return null;
  return (
    <>
      {seo.json_ld.map((d, i) => (
        <JsonLd key={i} data={d} />
      ))}
    </>
  );
}

/** Site + moteur de recherche interne (sitelinks searchbox) + éditeur. */
export function siteLd() {
  const sameAs = [site.facebook, site.linkedin, site.tiktok, site.whatsappChannel].filter(Boolean);
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: site.name,
      url: site.url,
      inLanguage: "fr",
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${site.url}/offres?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: site.name,
      url: site.url,
      logo: `${site.url}/icon`,
      ...(sameAs.length ? { sameAs } : {}),
      ...(site.email ? { email: site.email } : {}),
    },
  ];
}
