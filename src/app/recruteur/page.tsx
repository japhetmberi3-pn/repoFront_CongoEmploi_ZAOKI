"use client";

import Link from "next/link";
import { ArrowRight, Building2, Eye, FilePlus2, Hourglass, ListChecks, ShieldAlert, Users } from "lucide-react";
import type { JobOffer, Paginated, SubscriptionUsage } from "@/lib/types";
import { VERIFICATION_LABELS, formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { Alert, ButtonLink, Card, EmptyState, PageHeader, Skeleton, StatusBadge } from "@/components/ui";

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const jobs = useApi<Paginated<JobOffer>>("/recruiter/jobs");
  const companies = user?.companies ?? [];
  const list = jobs.data?.data ?? [];
  const totalApps = list.reduce((a, j) => a + (j.applications_count ?? 0), 0);
  const totalViews = list.reduce((a, j) => a + (j.views_count ?? 0), 0);

  if (companies.length === 0) {
    return (
      <>
        <PageHeader title="Bienvenue dans votre espace recruteur" />
        <EmptyState
          icon={<Building2 className="size-6" />}
          title="Commencez par enregistrer votre entreprise"
          action={<ButtonLink href="/recruteur/entreprise">Créer mon entreprise</ButtonLink>}
        >
          Une fois vérifiée par notre équipe, vous pourrez publier vos offres.
        </EmptyState>
      </>
    );
  }

  const unverified = companies.filter((c) => c.verification_status !== "verified");

  const stats = [
    { label: "Offres", value: jobs.data?.meta.total ?? 0, icon: ListChecks },
    { label: "Publiées", value: list.filter((j) => j.status === "published").length, icon: Eye },
    { label: "En modération", value: list.filter((j) => j.status === "pending").length, icon: Hourglass },
    { label: "Candidatures", value: totalApps, icon: Users },
  ];

  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle={companies.map((c) => c.public_name).join(" · ")}
        actions={<ButtonLink href="/recruteur/offres/nouvelle"><FilePlus2 className="size-4" /> Publier une offre</ButtonLink>}
      />

      {unverified.length > 0 && (
        <div className="mb-6">
          <Alert tone="amber">
            <span className="flex items-center gap-2 font-semibold"><ShieldAlert className="size-4" /> Vérification en attente</span>
            {unverified.map((c) => `${c.public_name} : ${VERIFICATION_LABELS[c.verification_status] ?? c.verification_status}`).join(" · ")}.{" "}
            <Link href="/recruteur/entreprise" className="font-semibold underline">Ajouter les justificatifs</Link> pour pouvoir publier.
          </Alert>
        </div>
      )}

      <PlanBanner companyId={companies[0].id} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="p-5">
            <Icon className="size-5 text-brand-700" />
            <p className="mt-3 font-display text-3xl font-semibold">{jobs.loading ? "–" : value}</p>
            <p className="text-sm text-ink/55">{label}</p>
          </Card>
        ))}
      </div>

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Offres récentes</h2>
          <span className="text-sm text-ink/50">{totalViews} vues au total</span>
        </div>
        {jobs.loading ? (
          <Skeleton className="h-48" />
        ) : list.length === 0 ? (
          <EmptyState title="Aucune offre" action={<ButtonLink href="/recruteur/offres/nouvelle">Créer une offre</ButtonLink>} />
        ) : (
          <Card className="divide-y divide-black/[0.06]">
            {list.slice(0, 6).map((j) => (
              <Link key={j.id} href={`/recruteur/offres/${j.id}`} className="group flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-black/[0.015]">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold group-hover:text-brand-800">{j.title}</p>
                  <p className="text-sm text-ink/50">{j.type_label} · {j.city?.name ?? "—"}</p>
                </div>
                <span className="text-sm text-ink/60"><Users className="mr-1 inline size-4" />{j.applications_count ?? 0}</span>
                <StatusBadge status={j.status} label={j.status_label} />
                <ArrowRight className="size-4 text-ink/30" />
              </Link>
            ))}
          </Card>
        )}
      </section>
    </>
  );
}

/** Formule et quota : invite à choisir une formule ou à libérer une place avant de publier. */
function PlanBanner({ companyId }: { companyId: number }) {
  const { data } = useApi<{ data: SubscriptionUsage }>(`/companies/${companyId}/subscription`);
  if (!data) return null;
  const u = data.data;
  if (u.can_submit_job && !u.pending_request) {
    return (
      <p className="mb-6 text-sm text-ink/60">
        Formule <strong className="text-ink">{u.plan?.name}</strong>
        {u.max_active_jobs != null && ` · ${u.active_jobs}/${u.max_active_jobs} offres actives`}
        {u.subscription?.ends_at && ` · jusqu'au ${formatDate(u.subscription.ends_at)}`} ·{" "}
        <Link href="/recruteur/abonnement" className="font-semibold text-brand-700 hover:underline">Gérer</Link>
      </p>
    );
  }
  return (
    <div className="mb-6">
      <Alert tone="amber">
        {u.pending_request
          ? `Votre demande « ${u.pending_request.plan.name} » attend le paiement : la formule sera activée dès réception.`
          : u.plan
            ? `Quota de votre formule « ${u.plan.name} » atteint : clôturez une offre ou changez de formule pour publier.`
            : "Aucune formule active : vos offres restent en brouillon tant que vous n'avez pas choisi une formule."}{" "}
        <Link href="/recruteur/abonnement" className="font-semibold underline">
          {u.pending_request ? "Voir la facture" : "Choisir une formule"}
        </Link>
      </Alert>
    </div>
  );
}
