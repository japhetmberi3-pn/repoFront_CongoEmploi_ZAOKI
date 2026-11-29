import Link from "next/link";
import { Mail } from "lucide-react";
import { site, whatsappUrl } from "@/lib/site";
import { FacebookIcon, LinkedInIcon, TikTokIcon, WhatsAppIcon } from "./brand-icons";
import { Logo } from "./logo";

const SOCIALS = [
  { href: site.whatsappChannel, label: "Chaîne WhatsApp", icon: WhatsAppIcon },
  { href: site.facebook, label: "Facebook", icon: FacebookIcon },
  { href: site.linkedin, label: "LinkedIn", icon: LinkedInIcon },
  { href: site.tiktok, label: "TikTok", icon: TikTokIcon },
].filter((s) => s.href);

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-brand-950 text-white/70">
      <div className="flag-band h-1" />
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            ZAOKI met en relation candidats, stagiaires et recruteurs au Congo-Brazzaville, gratuitement pour les candidats. Des offres
            vérifiées, des entreprises contrôlées, un suivi transparent de vos candidatures.
          </p>
          {SOCIALS.length > 0 && (
            <div className="mt-5 flex gap-2">
              {SOCIALS.map(({ href, label, icon: Icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
                  className="grid size-9 place-items-center rounded-lg bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white">
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-white">Candidats</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/offres">Toutes les offres</Link></li>
            <li><Link className="hover:text-white" href="/offres/type/internship">Stages</Link></li>
            <li><Link className="hover:text-white" href="/offres/type/first_job">Premier emploi</Link></li>
            <li><Link className="hover:text-white" href="/inscription">Créer mon profil</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-white">Recruteurs</h4>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/recruteurs">Pourquoi ZAOKI</Link></li>
            <li><Link className="hover:text-white" href="/tarifs">Tarifs</Link></li>
            <li><Link className="hover:text-white" href="/inscription?type=recruiter">Publier une offre</Link></li>
            <li><Link className="hover:text-white" href="/connexion">Espace recruteur</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-white">Contact</h4>
          <ul className="space-y-2 text-sm">
            {site.whatsapp && (
              <li>
                <a className="inline-flex items-center gap-2 hover:text-white" href={whatsappUrl("Bonjour ZAOKI,", site.whatsapp)} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon className="size-4" /> WhatsApp
                </a>
              </li>
            )}
            {site.email && (
              <li><a className="inline-flex items-center gap-2 hover:text-white" href={`mailto:${site.email}`}><Mail className="size-4" /> {site.email}</a></li>
            )}
            {site.whatsappChannel && (
              <li><a className="hover:text-white" href={site.whatsappChannel} target="_blank" rel="noopener noreferrer">Recevoir les offres sur WhatsApp</a></li>
            )}
            {!site.whatsapp && !site.email && <li className="text-white/40">Brazzaville · Pointe-Noire</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-5 text-xs text-white/50 sm:px-6">
          <span>© {new Date().getFullYear()} ZAOKI — Brazzaville · Pointe-Noire</span>
          <Link className="hover:text-white" href="/confiance">Confiance et sécurité</Link>
        </div>
      </div>
    </footer>
  );
}
