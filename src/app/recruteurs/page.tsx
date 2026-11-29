import type { Metadata } from "next";
import { BarChart3, CalendarCheck, FileSearch, ShieldCheck, Users, Workflow } from "lucide-react";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = {
  title: "Recruter au Congo : publiez vos offres d'emploi",
  description:
    "Publiez vos offres d'emploi et de stage à Brazzaville et Pointe-Noire, recevez des candidatures structurées et planifiez vos entretiens. Inscription gratuite.",
  alternates: { canonical: "/recruteurs" },
  openGraph: { title: "Recruter avec ZAOKI", url: "/recruteurs" },
};

const FEATURES = [
  { icon: ShieldCheck, title: "Entreprise vérifiée", text: "Votre badge « vérifiée » rassure les candidats et augmente le taux de réponse." },
  { icon: Workflow, title: "Pipeline de recrutement", text: "Reçue, en revue, présélection, entretien, décision : chaque étape est historisée." },
  { icon: CalendarCheck, title: "Entretiens planifiés", text: "Proposez un créneau en présentiel, par téléphone ou en visio ; le candidat confirme en ligne." },
  { icon: FileSearch, title: "CV sécurisés", text: "Les documents des candidats restent privés et ne sont accessibles qu'à votre équipe." },
  { icon: Users, title: "Travail en équipe", text: "Invitez vos collègues recruteurs et partagez la gestion des offres de l'entreprise." },
  { icon: BarChart3, title: "Suivi des performances", text: "Vues, candidatures reçues, statut de modération : tout est visible en un coup d'œil." },
];

const STEPS = [
  ["Créez votre compte", "Inscription en quelques minutes, puis choisissez votre formule."],
  ["Enregistrez votre entreprise", "Ajoutez vos justificatifs (RCCM, NIU…) pour être vérifié."],
  ["Publiez vos offres", "Rédigez, soumettez : notre équipe modère sous 24 à 48 h."],
  ["Recrutez", "Triez les candidatures et planifiez vos entretiens."],
];

export default function RecruitersPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <div className="flag-band absolute inset-x-0 bottom-0 h-1" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-sun-400">Espace recruteurs</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Trouvez les bons profils au Congo, sans perdre de temps.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/70">
            Publiez vos offres d&apos;emploi et de stage, recevez des candidatures structurées et pilotez vos recrutements
            de bout en bout.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/inscription?type=recruiter" variant="sun" size="lg">Créer mon compte recruteur</ButtonLink>
            <ButtonLink href="/tarifs" size="lg" variant="ghost" className="text-white ring-1 ring-white/25 hover:bg-white/10 hover:text-white">Découvrir nos formules</ButtonLink>
            <ButtonLink href="/connexion" size="lg" variant="ghost" className="text-white hover:bg-white/10 hover:text-white">
              J&apos;ai déjà un compte
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl bg-white p-6 ring-1 ring-black/[0.06]">
              <div className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-ink/60">{text}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-24 text-center font-display text-3xl font-semibold tracking-tight">Comment ça marche</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="relative rounded-2xl bg-white p-6 ring-1 ring-black/[0.06]">
              <span className="font-display text-5xl font-semibold text-sun-500">{i + 1}</span>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-ink/60">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
