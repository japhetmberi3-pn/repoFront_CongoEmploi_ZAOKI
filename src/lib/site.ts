// Coordonnées et réseaux de ZAOKI, configurables via .env.local (NEXT_PUBLIC_*).
// Un lien non renseigné n'est simplement pas affiché.

export const site = {
  name: "ZAOKI",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "", // ex. 242061234567 (indicatif sans +)
  whatsappChannel: process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL ?? "", // chaîne WhatsApp des offres
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "",
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "",
  linkedin: process.env.NEXT_PUBLIC_LINKEDIN_URL ?? "",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL ?? "",
};

/** Lien wa.me : vers un numéro précis, ou sans numéro pour laisser choisir le destinataire (partage). */
export function whatsappUrl(text: string, phone?: string | null): string {
  const digits = phone?.replace(/\D/g, "") ?? "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function shareUrls(url: string, text: string) {
  const u = encodeURIComponent(url);
  return {
    whatsapp: whatsappUrl(`${text}\n${url}`),
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    email: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`,
  };
}

/** URL absolue d'une page du site (pour le partage). */
export const absoluteUrl = (path: string) => `${site.url}${path.startsWith("/") ? path : `/${path}`}`;
