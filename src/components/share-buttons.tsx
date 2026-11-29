"use client";

import clsx from "clsx";
import { Check, Link2, Mail, Share2 } from "lucide-react";
import { useShare } from "@/lib/use-share";
import { FacebookIcon, LinkedInIcon, WhatsAppIcon } from "./brand-icons";

/** Boutons de partage : WhatsApp en premier (canal le plus utilisé au Congo). */
export function ShareButtons({ path, text, title = "Partager", className }: { path: string; text: string; title?: string; className?: string }) {
  const { links, copy, copied, canNativeShare, nativeShare } = useShare(path, text);
  const icon = "grid size-10 place-items-center rounded-xl ring-1 ring-black/10 text-ink/70 transition-colors hover:bg-black/[0.04] hover:text-ink";

  return (
    <div className={className}>
      <p className="mb-2 text-sm font-semibold text-ink/80">{title}</p>
      <a
        href={links.whatsapp}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-whatsapp font-semibold text-white transition-colors hover:bg-whatsapp-dark"
      >
        <WhatsAppIcon className="size-5" /> Envoyer sur WhatsApp
      </a>
      <div className="mt-2 flex flex-wrap gap-2">
        <a href={links.facebook} target="_blank" rel="noopener noreferrer" className={icon} aria-label="Partager sur Facebook" title="Facebook">
          <FacebookIcon className="size-4" />
        </a>
        <a href={links.linkedin} target="_blank" rel="noopener noreferrer" className={icon} aria-label="Partager sur LinkedIn" title="LinkedIn">
          <LinkedInIcon className="size-4" />
        </a>
        <a href={links.email} className={icon} aria-label="Envoyer par e-mail" title="E-mail">
          <Mail className="size-4" />
        </a>
        <button type="button" onClick={copy} className={clsx(icon, copied && "text-brand-700")} aria-label="Copier le lien" title="Copier le lien">
          {copied ? <Check className="size-4" /> : <Link2 className="size-4" />}
        </button>
        {canNativeShare && (
          <button type="button" onClick={nativeShare} className={icon} aria-label="Plus d'options de partage" title="Plus…">
            <Share2 className="size-4" />
          </button>
        )}
      </div>
      {copied && <p className="mt-1.5 text-xs font-medium text-brand-700">Lien copié</p>}
    </div>
  );
}
