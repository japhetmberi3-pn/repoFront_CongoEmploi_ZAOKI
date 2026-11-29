"use client";

import { ArrowRight, Bookmark, CalendarCheck, Search, Send, Trophy, FileUp } from "lucide-react";
import type { Application, CandidateProfile, JobOffer, Paginated } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { ApplicationRow } from "@/components/application-row";
import { ButtonLink, Card, EmptyState, PageHeader, Skeleton } from "@/components/ui";

export default function CandidateDashboard() {
  const { user } = useAuth();
  const apps = useApi<Paginated<Application>>("/candidate/applications");
  const saved = useApi<Paginated<JobOffer>>("/candidate/saved-jobs");
  const profile = useApi<{ data: CandidateProfile }>("/candidate/profile");

  const list = apps.data?.data ?? [];
  const count = (...s: string[]) => list.filter((a) => s.includes(a.status)).length;

  const p = profile.data?.data;
  const checks = p
    ? [
        !!p.headline,
        !!p.bio,
        !!p.city,
        !!p.education_level,
        (p.skills?.length ?? 0) > 0,
        (p.resumes?.length ?? 0) > 0,
        (p.experiences?.length ?? 0) > 0,
      ]
    : [];
  const completion = checks.length ? Math.round((checks.filter(Boolean).length / checks.length) * 100) : 0;

  const stats = [
    { label: "Candidatures", value: apps.data?.meta.total ?? 0, icon: Send, tone: "bg-brand-50 text-brand-700" },
    { label: "En cours d'étude", value: count("reviewing", "shortlisted"), icon: Search, tone: "bg-amber-50 text-amber-700" },
    { label: "Entretiens", value: count("interview"), icon: CalendarCheck, tone: "bg-violet-50 text-violet-700" },
    { label: "Retenues", value: count("accepted"), icon: Trophy, tone: "bg-sun-300/50 text-amber-800" },
  ];

  return (
    <>
      <PageHeader
        title={`Bonjour ${user?.name.split(" ")[0] ?? ""} 👋`}
        subtitle="Voici où en sont vos démarches."
        actions={<ButtonLink href="/offres">Trouver des offres <ArrowRight className="size-4" /></ButtonLink>}
      />

      {p && (p.resumes?.length ?? 0) === 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl bg-sun-300/40 px-4 py-3 text-sm ring-1 ring-sun-500/40">
          <FileUp className="size-5 text-amber-700" />
          <span className="flex-1">Vous n&apos;avez pas encore déposé de CV : il est nécessaire pour postuler en un clic.</span>
          <ButtonLink href="/candidat/cv" size="sm" variant="secondary">Déposer mon CV</ButtonLink>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="p-5">
            <div className={`grid size-10 place-items-center rounded-xl ${tone}`}>
              <Icon className="size-5" />
            </div>
            <p className="mt-4 font-display text-3xl font-semibold">{apps.loading ? "–" : value}</p>
            <p className="text-sm text-ink/55">{label}</p>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_320px]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Candidatures récentes</h2>
            <ButtonLink href="/candidat/candidatures" variant="ghost" size="sm">Tout voir</ButtonLink>
          </div>
          {apps.loading ? (
            <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
          ) : list.length === 0 ? (
            <EmptyState icon={<Send className="size-6" />} title="Aucune candidature pour l'instant" action={<ButtonLink href="/offres">Parcourir les offres</ButtonLink>}>
              Postulez à une offre : vous suivrez ici chaque étape de votre candidature.
            </EmptyState>
          ) : (
            <div className="space-y-3">{list.slice(0, 5).map((a) => <ApplicationRow key={a.id} app={a} />)}</div>
          )}
        </section>

        <aside className="space-y-6">
          <Card className="p-6">
            <h2 className="font-semibold">Profil complété à {completion}%</h2>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-black/[0.06]">
              <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${completion}%` }} />
            </div>
            <p className="mt-3 text-sm text-ink/60">Un profil complet est mieux classé dans les recherches des recruteurs.</p>
            <ButtonLink href="/candidat/profil" variant="secondary" size="sm" className="mt-4 w-full">Compléter mon profil</ButtonLink>
          </Card>
          <Card className="p-6">
            <h2 className="flex items-center gap-2 font-semibold"><Bookmark className="size-4 text-brand-700" /> Offres sauvegardées</h2>
            <p className="mt-1 font-display text-3xl font-semibold">{saved.data?.meta.total ?? "–"}</p>
            <ButtonLink href="/candidat/favoris" variant="ghost" size="sm" className="-ml-3 mt-2">Voir mes favoris</ButtonLink>
          </Card>
        </aside>
      </div>
    </>
  );
}
