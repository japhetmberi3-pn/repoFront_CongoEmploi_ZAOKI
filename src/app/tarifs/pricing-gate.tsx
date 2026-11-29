"use client";

import Link from "next/link";
import { Check, Info, Lock } from "lucide-react";
import clsx from "clsx";
import type { PlansResponse, PublicPlan } from "@/lib/types";
import { formatMoney, planSummary } from "@/lib/format";
import { site, whatsappUrl } from "@/lib/site";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { Alert, ButtonLink, Card, Skeleton } from "@/components/ui";

const PERIOD: Record<string, string> = { monthly: "/ mois", yearly: "/ an", one_time: "" };

/**
 * Les tarifs ne sont montrés qu'aux recruteurs connectés (et à l'équipe) : l'API refuse GET /plans
 * aux visiteurs et aux candidats, et rien n'est inclus dans le code envoyé au navigateur.
 */
export function PricingGate() {
  const { user, loading, verified } = useAuth();
  const allowed = !!user && verified && (user.capabilities.is_recruiter || user.capabilities.is_admin || user.capabilities.is_moderator);

  if (loading || (user && !verified)) return <Shell><Skeleton className="h-80" /></Shell>;

  if (!user) {
    return (
      <Shell>
        <Gate
          title="Formules réservées aux recruteurs"
          text="Connectez-vous avec votre compte recruteur pour consulter nos formules de publication et choisir celle qui vous convient."
          actions={
            <>
              <ButtonLink href="/connexion?next=/tarifs">Se connecter</ButtonLink>
              <ButtonLink href="/inscription?type=recruiter&next=/tarifs" variant="secondary">Créer un compte recruteur</ButtonLink>
            </>
          }
        />
      </Shell>
    );
  }

  if (!allowed) {
    return (
      <Shell>
        <Gate
          title="Espace réservé aux entreprises"
          text="Les formules concernent uniquement les recruteurs. Pour vous, candidat, ZAOKI reste entièrement gratuit."
          actions={<ButtonLink href="/offres">Voir les offres</ButtonLink>}
        />
      </Shell>
    );
  }

  return <PlanList />;
}

function PlanList() {
  const { data, error } = useApi<PlansResponse>("/plans");

  const contact = site.whatsapp
    ? whatsappUrl("Bonjour ZAOKI, je souhaite une offre Enterprise pour mon entreprise.", site.whatsapp)
    : site.email
      ? `mailto:${site.email}?subject=${encodeURIComponent("Offre Enterprise ZAOKI")}`
      : "/recruteur/abonnement";

  return (
    <Shell>
      {error ? (
        <Alert>{error.message}</Alert>
      ) : !data ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-96" />)}</div>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {data.data.map((p) => <PlanCard key={p.id} p={p} contact={contact} />)}
          </div>
          <div className="mx-auto mt-10 flex max-w-3xl gap-3 rounded-2xl bg-paper p-5 text-sm text-ink/65 ring-1 ring-black/[0.06]">
            <Info className="size-5 shrink-0 text-ink/45" />
            <div className="space-y-2">
              <p>{data.meta.note}</p>
              <p>
                Choisissez une formule depuis{" "}
                <Link href="/recruteur/abonnement" className="font-semibold text-brand-700 hover:underline">votre espace « Abonnement et factures »</Link> :
                une facture est émise, puis la formule est activée dès que notre équipe a constaté le paiement.
              </p>
            </div>
          </div>
        </>
      )}
    </Shell>
  );
}

function PlanCard({ p, contact }: { p: PublicPlan; contact: string }) {
  const enterprise = p.slug === "enterprise";
  const highlight = p.slug === "business";
  const f = p.features ?? {};
  const features = [
    ...(enterprise ? [] : planSummary(p)),
    f.candidate_search ? "Recherche de profils candidats" : null,
    f.featured_jobs ? `${f.featured_jobs} offre${f.featured_jobs > 1 ? "s" : ""} mise${f.featured_jobs > 1 ? "s" : ""} en avant` : null,
    f.priority_support ? "Support prioritaire" : null,
    "Offres vérifiées et modérées",
    "Suivi des candidatures et entretiens",
  ].filter(Boolean) as string[];

  return (
    <div className={clsx("flex flex-col rounded-2xl bg-white p-6 ring-1", highlight ? "ring-2 ring-brand-600" : "ring-black/[0.08]")}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">{p.name}</h2>
        {highlight && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">Le plus choisi</span>}
      </div>
      <p className="mt-4">
        <span className="font-display text-3xl font-semibold tabular-nums">
          {enterprise && <span className="text-base font-normal text-ink/55">dès </span>}
          {formatMoney(p.price, p.currency).replace(" FCFA", "")}
        </span>
        <span className="text-sm text-ink/55"> FCFA{PERIOD[p.billing_period] ? ` ${PERIOD[p.billing_period]}` : ""}</span>
      </p>
      {p.description && <p className="mt-1 text-sm font-medium text-brand-800">{p.description}</p>}
      <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink/75">
        {features.map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand-600" /> {x}</li>)}
      </ul>
      <ButtonLink href={enterprise ? contact : `/recruteur/abonnement?formule=${p.id}`} variant={highlight ? "primary" : "secondary"} className="mt-6 w-full">
        {enterprise ? "Nous contacter" : "Choisir cette formule"}
      </ButtonLink>
    </div>
  );
}

function Gate({ title, text, actions }: { title: string; text: string; actions: React.ReactNode }) {
  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Lock className="size-6" /></div>
      <h2 className="mt-4 font-display text-2xl font-semibold">{title}</h2>
      <p className="mt-2 text-ink/65">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{actions}</div>
    </Card>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-700">Formules recruteurs</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Publier vos offres sur ZAOKI</h1>
        <p className="mt-4 text-lg text-ink/65">
          ZAOKI est <strong className="text-ink">entièrement gratuit pour les candidats</strong>. Les entreprises choisissent une
          formule selon leur volume de recrutement.
        </p>
      </div>
      {children}
    </div>
  );
}
