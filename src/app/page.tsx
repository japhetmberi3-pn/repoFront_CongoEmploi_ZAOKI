import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Bell, Building2, GraduationCap, LineChart, ShieldCheck } from "lucide-react";
import { apiSafe } from "@/lib/api";
import type { JobOffer, Paginated, References } from "@/lib/types";
import { JobCard } from "@/components/job-card";
import { SearchBar } from "@/components/search-bar";
import { ButtonLink, EmptyState } from "@/components/ui";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { url: "/" },
};

export default async function HomePage() {
  const [jobs, refs] = await Promise.all([
    apiSafe<Paginated<JobOffer>>("/jobs", { query: { per_page: 6 } }),
    apiSafe<{ data: References }>("/references", { revalidate: 3600 }),
  ]);

  const cities = refs?.data.cities ?? [];
  const sectors = refs?.data.sectors ?? [];

  return (
    <>
      {/* ------------------------------------------------ Hero */}
      <section className="relative overflow-hidden bg-brand-900">
        <div className="flag-band absolute inset-x-0 bottom-0 h-1" />

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 lg:pt-28">
          <div className="max-w-3xl animate-fade-up">
            <p className="text-sm font-semibold uppercase tracking-widest text-sun-400">
              Emplois, stages et premières expériences au Congo
            </p>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl">
              Votre prochain poste
              <br />
              commence <span className="italic text-sun-400">ici</span>.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/70">
              Des offres publiées par des entreprises vérifiées à Brazzaville, Pointe-Noire et dans tout le pays.
              Postulez en un clic et suivez chaque étape de votre candidature — 100 % gratuit pour les candidats.
            </p>
          </div>

          <div className="mt-10 max-w-4xl animate-fade-up [animation-delay:120ms]">
            <SearchBar cities={cities} />
            <div className="mt-4 flex flex-wrap gap-2 text-sm">
              <span className="text-white/50">Populaire :</span>
              {["Comptable", "Développeur", "Commercial", "Infirmier", "Logistique"].map((t) => (
                <Link
                  key={t}
                  href={`/offres?q=${encodeURIComponent(t)}`}
                  className="rounded-full bg-white/10 px-3 py-0.5 text-white/80 ring-1 ring-white/10 hover:bg-white/20"
                >
                  {t}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ Engagements */}
      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-black/5 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "Entreprises vérifiées", text: "Chaque recruteur fournit ses justificatifs avant de publier." },
            { icon: BadgeCheck, title: "Offres modérées", text: "Notre équipe contrôle les annonces pour écarter les arnaques." },
            { icon: Bell, title: "Suivi en temps réel", text: "Vous êtes notifié à chaque étape : lecture, entretien, réponse." },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4 p-2">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="size-5" />
              </div>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-0.5 text-sm text-ink/60">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------ Dernières offres */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">Offres récentes</h2>
            <p className="mt-1 text-ink/60">
              {jobs ? `${jobs.meta.total} offre${jobs.meta.total > 1 ? "s" : ""} disponible${jobs.meta.total > 1 ? "s" : ""}` : "Les dernières opportunités publiées"}
            </p>
          </div>
          <ButtonLink href="/offres" variant="secondary">
            Voir toutes les offres <ArrowRight className="size-4" />
          </ButtonLink>
        </div>

        {!jobs ? (
          <EmptyState title="Offres momentanément indisponibles">
            Le serveur ZAOKI ne répond pas. Vérifiez que l&apos;API est démarrée puis rechargez la page.
          </EmptyState>
        ) : jobs.data.length === 0 ? (
          <EmptyState title="Aucune offre publiée pour le moment">Revenez bientôt, de nouvelles offres arrivent chaque jour.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {jobs.data.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------ Secteurs */}
      {sectors.length > 0 && (
        <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6">
          <h2 className="font-display text-3xl font-semibold tracking-tight">Explorer par secteur</h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {sectors.slice(0, 12).map((s) => (
              <Link
                key={s.slug}
                href={`/offres/secteur/${s.slug}`}
                className="group flex items-center justify-between rounded-2xl bg-white px-5 py-4 ring-1 ring-black/[0.06] transition hover:ring-brand-600/40"
              >
                <span className="text-sm font-semibold text-ink/85 group-hover:text-brand-800">{s.name}</span>
                <ArrowRight className="size-4 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------ Parcours */}
      <section className="mx-auto mt-20 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl bg-sun-400 p-8 sm:p-10">
          <GraduationCap className="absolute -bottom-6 -right-6 size-48 text-ink/[0.07]" />
          <h3 className="font-display text-2xl font-semibold">Étudiant ou jeune diplômé ?</h3>
          <p className="mt-3 max-w-md text-ink/75">
            Stages, alternances et offres « premier emploi » sont réunis pour vous aider à décrocher votre première
            expérience.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <ButtonLink href="/offres/type/internship" variant="primary">Voir les stages</ButtonLink>
            <ButtonLink href="/offres/type/first_job" variant="secondary">Premier emploi</ButtonLink>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-3xl bg-brand-800 p-8 text-white sm:p-10">
          <Building2 className="absolute -bottom-6 -right-6 size-48 text-white/[0.06]" />
          <h3 className="font-display text-2xl font-semibold">Vous recrutez ?</h3>
          <p className="mt-3 max-w-md text-white/75">
            Publiez vos offres, recevez des candidatures qualifiées et pilotez vos recrutements depuis un tableau de
            bord unique.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <ButtonLink href="/inscription?type=recruiter" variant="sun">Publier une offre</ButtonLink>
            <ButtonLink href="/recruteurs" variant="ghost" className="text-white/80 hover:bg-white/10 hover:text-white">
              <LineChart className="size-4" /> En savoir plus
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
