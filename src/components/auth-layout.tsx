import Link from "next/link";
import { ArrowRight, BadgeCheck, Bell, ShieldCheck } from "lucide-react";

/** Mise en page en deux colonnes pour les écrans d'authentification. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md animate-fade-up">
          <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-2 text-ink/60">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative m-4 hidden overflow-hidden rounded-3xl bg-brand-900 lg:block">
        <div className="flag-band absolute inset-x-0 top-0 h-1.5" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <p className="font-display text-3xl font-semibold leading-snug">
            « J&apos;ai trouvé mon stage en deux semaines, et j&apos;ai su à chaque étape où en était ma candidature. »
          </p>
          <p className="mt-4 text-sm text-white/60">Grâce, étudiante en gestion — Brazzaville</p>
          <div className="mt-10 grid gap-3 text-sm text-white/80">
            <p className="flex items-center gap-2"><ShieldCheck className="size-4 text-sun-400" /> Entreprises vérifiées</p>
            <p className="flex items-center gap-2"><BadgeCheck className="size-4 text-sun-400" /> Offres modérées</p>
            <p className="flex items-center gap-2"><Bell className="size-4 text-sun-400" /> Notifications à chaque étape</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Lien bien visible pour passer de la connexion à l'inscription (et inversement). */
export function AuthSwitch({ question, href, action }: { question: string; href: string; action: string }) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-2xl bg-white px-4 py-4 text-[15px] ring-1 ring-black/[0.08]">
      <span className="text-ink/75">{question}</span>
      <Link
        href={href}
        className="group inline-flex items-center gap-1 font-semibold text-brand-700 underline-offset-4 hover:text-brand-800 hover:underline"
      >
        {action}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
