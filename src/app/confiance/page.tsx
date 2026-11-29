import type { Metadata } from "next";
import { BadgeCheck, Database, FileCheck2, Flag, KeyRound, Lock, ShieldCheck, UserX } from "lucide-react";
import { ButtonLink, Card } from "@/components/ui";

export const metadata: Metadata = {
  title: "Confiance et sécurité",
  description:
    "Comment ZAOKI vérifie les entreprises, modère les offres, traite les signalements et protège vos données personnelles.",
  alternates: { canonical: "/confiance" },
};

const SECTIONS = [
  {
    icon: BadgeCheck,
    title: "Vérification des entreprises",
    items: [
      "Chaque entreprise s'inscrit avec sa raison sociale, son numéro d'immatriculation et ses coordonnées.",
      "Elle dépose ses justificatifs (RCCM, NIU, attestation ou tout document demandé par notre équipe) depuis son espace.",
      "Un modérateur examine chaque document puis vérifie, rejette ou suspend l'entreprise, toujours avec un motif.",
      "Sans vérification, une entreprise peut préparer des brouillons mais pas publier. Un justificatif expiré doit être renouvelé.",
    ],
  },
  {
    icon: FileCheck2,
    title: "Contrôle des offres",
    items: [
      "Toute offre est relue par notre équipe avant d'être publiée.",
      "Une offre peut être refusée, avec un motif communiqué au recruteur, ou suspendue si elle pose problème après publication.",
      "Les offres expirent automatiquement à la fin de leur durée de publication.",
    ],
  },
  {
    icon: Flag,
    title: "Offres frauduleuses et signalements",
    items: [
      "Un bouton « Signaler » est présent sur chaque offre et chaque fiche entreprise.",
      "Chaque signalement est suivi par un modérateur (nouveau, en cours, résolu ou rejeté) avec une décision motivée.",
      "Une offre trompeuse est retirée et l'entreprise peut être suspendue.",
      "Rappel : aucun recruteur sérieux ne vous demandera de payer pour postuler ou passer un entretien.",
    ],
  },
  {
    icon: Lock,
    title: "Protection de votre compte",
    items: [
      "Mots de passe chiffrés, jamais stockés en clair ; compte verrouillé temporairement après plusieurs échecs de connexion.",
      "Sessions limitées dans le temps : vous êtes déconnecté·e automatiquement après 30 jours.",
      "Chaque rôle (candidat, recruteur, modérateur, administrateur) n'accède qu'à ce qui le concerne.",
    ],
  },
  {
    icon: KeyRound,
    title: "Vos données personnelles",
    items: [
      "Vous choisissez la visibilité de votre profil : privé, recruteurs vérifiés ou public.",
      "Vos coordonnées ne sont montrées aux recruteurs qu'avec votre accord.",
      "Vos CV sont stockés de façon privée : seuls les recruteurs auxquels vous postulez peuvent les télécharger.",
    ],
  },
  {
    icon: Database,
    title: "Traçabilité et sauvegarde",
    items: [
      "Les actions sensibles de l'équipe (vérification, suspension, changement de rôle…) sont enregistrées dans un journal d'audit.",
      "Une procédure de sauvegarde régulière des données est prévue pour la mise en production.",
    ],
  },
  {
    icon: UserX,
    title: "Modifier ou supprimer votre compte",
    items: [
      "Vous modifiez votre profil et vos préférences de notification à tout moment.",
      "Vous pouvez supprimer votre compte depuis « Mon compte », après confirmation par mot de passe.",
      "Certaines données peuvent être conservées pendant une durée limitée pour des obligations légales.",
    ],
  },
];

export default function TrustPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <div className="max-w-2xl">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-brand-700">
          <ShieldCheck className="size-4" /> Confiance et sécurité
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">Des offres fiables, des données protégées</h1>
        <p className="mt-4 text-lg text-ink/65">
          La confiance est au cœur de ZAOKI. Voici comment nous vérifions les entreprises, contrôlons les offres et protégeons
          les candidats.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2">
        {SECTIONS.map(({ icon: Icon, title, items }) => (
          <Card key={title} className="p-6">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" /></div>
              <h2 className="font-semibold">{title}</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-ink/70">
              {items.map((i) => (
                <li key={i} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-600" /> {i}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-900 p-8 text-white">
        <div>
          <p className="font-display text-2xl font-semibold">Vous avez repéré une offre suspecte ?</p>
          <p className="mt-1 text-white/70">Utilisez le bouton « Signaler » sur l&apos;offre : notre équipe s&apos;en occupe rapidement.</p>
        </div>
        <ButtonLink href="/offres" variant="sun">Parcourir les offres</ButtonLink>
      </div>
    </div>
  );
}
