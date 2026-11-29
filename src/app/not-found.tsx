import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-28 text-center">
      <p className="font-display text-7xl font-semibold text-sun-500">404</p>
      <h1 className="mt-4 font-display text-3xl font-semibold">Page introuvable</h1>
      <p className="mt-2 text-ink/60">Cette page n&apos;existe pas ou l&apos;offre n&apos;est plus disponible.</p>
      <div className="mt-8 flex justify-center gap-2">
        <ButtonLink href="/offres">Voir les offres</ButtonLink>
        <ButtonLink href="/" variant="secondary">Accueil</ButtonLink>
      </div>
    </div>
  );
}
