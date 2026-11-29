import Link from "next/link";
import clsx from "clsx";

/** Monogramme ZAOKI : « Z » dont la diagonale reprend le jaune du drapeau congolais. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="10" fill="var(--color-brand-700)" />
      <path d="M11 11h18" stroke="white" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M11 29h18" stroke="white" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M28.5 11.5 11.5 28.5" stroke="var(--color-sun-500)" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="32" cy="32" r="2.2" fill="var(--color-clay-500)" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="ZAOKI — accueil">
      <LogoMark className="size-9 shrink-0" />
      <span className={clsx("font-display text-xl font-bold tracking-[0.14em]", light ? "text-white" : "text-ink")}>
        ZAO<span className={light ? "text-sun-400" : "text-brand-700"}>KI</span>
      </span>
    </Link>
  );
}
