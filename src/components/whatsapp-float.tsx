"use client";

import { usePathname } from "next/navigation";
import { site, whatsappUrl } from "@/lib/site";
import { WhatsAppIcon } from "./brand-icons";

/** Bouton flottant « Besoin d'aide ? » vers le WhatsApp du support (si configuré). */
export function WhatsAppFloat() {
  const pathname = usePathname();
  if (!site.whatsapp) return null;
  // Pas dans les espaces de travail (recruteur / admin), où il gênerait les actions
  if (pathname.startsWith("/admin") || pathname.startsWith("/recruteur")) return null;

  return (
    <a
      href={whatsappUrl("Bonjour ZAOKI, j'ai une question :", site.whatsapp)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Nous écrire sur WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-whatsapp py-3 pl-3 pr-4 font-semibold text-white shadow-lg transition-colors hover:bg-whatsapp-dark"
    >
      <WhatsAppIcon className="size-6" />
      <span className="hidden text-sm sm:inline">Besoin d&apos;aide ?</span>
    </a>
  );
}
