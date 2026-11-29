"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import { MailWarning } from "lucide-react";
import type { Me } from "@/lib/types";
import { api } from "@/lib/api";
import { useAuth } from "./auth-provider";
import { Avatar, Spinner } from "./ui";

export type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean; show?: (user: Me) => boolean };

/**
 * Page de l'espace correspondant à l'URL : l'entrée de navigation dont le chemin est le plus long préfixe.
 * Sert à appliquer sa condition `show` (permission) même quand l'URL est tapée directement dans le navigateur.
 */
function routeEntry(nav: NavItem[], pathname: string): NavItem | undefined {
  return nav
    .filter((n) => pathname === n.href || pathname.startsWith(n.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/**
 * Coquille des espaces connectés : protège l'accès et affiche la navigation latérale.
 * - l'espace exige un rôle (`allow`) ; chaque page exige la permission de son entrée de menu (`show`) ;
 * - la décision n'est prise qu'avec le profil confirmé par l'API (jamais le profil mémorisé, modifiable).
 * La vraie barrière reste l'API, qui refuse toute donnée non autorisée (403) : ce contrôle évite
 * d'afficher des pages auxquelles le compte n'a pas droit.
 */
export function DashboardShell({
  title,
  nav,
  allow,
  children,
}: {
  title: string;
  nav: NavItem[];
  allow: (user: Me) => boolean;
  children: React.ReactNode;
}) {
  const { user, loading, verified, sessionExpired } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/connexion?${sessionExpired ? "session=expiree&" : ""}next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, user, router, pathname, sessionExpired]);

  if (loading || !user || !verified) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Spinner className="size-8 text-brand-700" />
      </div>
    );
  }

  const entry = routeEntry(nav, pathname);

  if (!allow(user) || (entry?.show && !entry.show(user))) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold">Accès réservé</h1>
        <p className="mt-2 text-ink/60">Votre compte n&apos;a pas accès à cet espace.</p>
        <Link href="/" className="mt-6 inline-block font-semibold text-brand-700 hover:underline">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[240px_1fr]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="mb-5 hidden items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-black/[0.06] lg:flex">
          <Avatar name={user.name} className="size-10 text-sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-ink/50">{title}</p>
          </div>
        </div>
        <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {nav.filter((n) => !n.show || n.show(user)).map(({ href, label, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={clsx(
                  "flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active ? "bg-brand-700 text-white shadow-sm" : "text-ink/65 hover:bg-black/[0.04] hover:text-ink",
                )}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="min-w-0">
        {!user.email_verified && <VerifyBanner />}
        {children}
      </div>
    </div>
  );
}

function VerifyBanner() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const resend = async () => {
    setState("sending");
    try {
      await api("/auth/email/resend", { method: "POST" });
      setState("sent");
    } catch {
      setState("idle");
    }
  };
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-sun-300/40 px-4 py-3 text-sm ring-1 ring-sun-500/40">
      <MailWarning className="size-5 text-amber-700" />
      <span className="flex-1">Confirmez votre adresse e-mail pour profiter de toutes les fonctionnalités.</span>
      {state === "sent" ? (
        <span className="font-semibold text-brand-800">E-mail envoyé ✓</span>
      ) : (
        <button onClick={resend} disabled={state === "sending"} className="font-semibold text-ink underline-offset-2 hover:underline">
          Renvoyer le lien
        </button>
      )}
    </div>
  );
}
