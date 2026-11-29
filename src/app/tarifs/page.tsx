import type { Metadata } from "next";
import { Check, Info } from "lucide-react";
import clsx from "clsx";
import { apiSafe } from "@/lib/api";
import type { PlansResponse, PublicPlan } from "@/lib/types";
import { PRICING } from "@/lib/pricing";
import { formatMoney, planSummary } from "@/lib/format";
import { site, whatsappUrl } from "@/lib/site";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = {
  title: "Tarifs recruteurs",
  description:
    "Publiez vos offres d'emploi et de stage au Congo à partir de 5 000 FCFA. Gratuit pour les candidats, formules accessibles pour les entreprises.",
  alternates: { canonical: "/tarifs" },
};

const PERIOD: Record<string, string> = { monthly: "/ mois", yearly: "/ an", one_time: "" };

type Card = { key: string; name: string; price: string; period: string; description: string | null; features: string[]; highlight: boolean; enterprise: boolean; planId?: number };

/** Formule de l'API → carte de la page Tarifs. */
function toCard(p: PublicPlan): Card {
  const enterprise = p.slug === "enterprise";
  const f = p.features ?? {};
  const extras = [
    f.candidate_search ? "Recherche de profils candidats" : null,
    f.featured_jobs ? `${f.featured_jobs} offre${f.featured_jobs > 1 ? "s" : ""} mise${f.featured_jobs > 1 ? "s" : ""} en avant` : null,
    f.priority_support ? "Support prioritaire" : null,
    "Offres vérifiées et modérées",
    "Suivi des candidatures et entretiens",
  ].filter(Boolean) as string[];
  return {
    key: p.slug,
    name: p.name,
    price: `${enterprise ? "À partir de " : ""}${formatMoney(p.price, p.currency).replace(" FCFA", "")}`,
    period: PERIOD[p.billing_period] ?? "",
    description: p.description,
    features: [...(enterprise ? [] : planSummary(p)), ...extras],
    highlight: p.slug === "business",
    enterprise,
    planId: p.id,
  };
}

export default async function PricingPage() {
  const res = await apiSafe<PlansResponse>("/plans", { revalidate: 600 });
  // Repli sur les tarifs du rapport si l'API est indisponible
  const cards: Card[] = res?.data.length
    ? res.data.map(toCard)
    : PRICING.map((p) => ({
        key: p.name,
        name: p.name,
        price: p.price,
        period: p.period ?? "",
        description: p.limit,
        features: p.features,
        highlight: !!p.highlight,
        enterprise: p.name === "Enterprise",
      }));

  const contact = site.whatsapp
    ? whatsappUrl("Bonjour ZAOKI, je souhaite une offre Enterprise pour mon entreprise.", site.whatsapp)
    : site.email
      ? `mailto:${site.email}?subject=${encodeURIComponent("Offre Enterprise ZAOKI")}`
      : "/inscription?type=recruiter";

  // Choisir une formule : depuis l'espace recruteur (inscription d'abord si besoin)
  const choose = (c: Card) => (c.planId ? `/recruteur/abonnement?formule=${c.planId}` : "/recruteur/abonnement");

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-700">Tarifs</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Des formules simples pour recruter</h1>
        <p className="mt-4 text-lg text-ink/65">
          ZAOKI est <strong className="text-ink">entièrement gratuit pour les candidats</strong>. Les entreprises paient seulement
          pour publier, selon leur volume de recrutement.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.key} className={clsx("flex flex-col rounded-2xl bg-white p-6 ring-1", c.highlight ? "ring-2 ring-brand-600" : "ring-black/[0.08]")}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{c.name}</h2>
              {c.highlight && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">Le plus choisi</span>}
            </div>
            <p className="mt-4">
              <span className="font-display text-3xl font-semibold tabular-nums">{c.price}</span>
              <span className="text-sm text-ink/55"> FCFA{c.period ? ` ${c.period}` : ""}</span>
            </p>
            {c.description && <p className="mt-1 text-sm font-medium text-brand-800">{c.description}</p>}
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-ink/75">
              {c.features.map((f) => (
                <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand-600" /> {f}</li>
              ))}
            </ul>
            <ButtonLink href={c.enterprise ? contact : choose(c)} variant={c.highlight ? "primary" : "secondary"} className="mt-6 w-full">
              {c.enterprise ? "Nous contacter" : "Choisir cette formule"}
            </ButtonLink>
          </div>
        ))}
      </div>

      <div className="mx-auto mt-10 flex max-w-3xl gap-3 rounded-2xl bg-paper p-5 text-sm text-ink/65 ring-1 ring-black/[0.06]">
        <Info className="size-5 shrink-0 text-ink/45" />
        <div className="space-y-2">
          <p>{res?.meta.note ?? "Tarifs indicatifs en FCFA, susceptibles d'évoluer avant le lancement commercial."}</p>
          <p>
            Choisissez une formule depuis votre espace recruteur : une facture est émise, puis la formule est activée dès que
            notre équipe a constaté le paiement (Mobile Money, virement ou espèces). Lorsque le quota d&apos;offres est atteint,
            clôturez une offre ou passez à la formule supérieure.
          </p>
        </div>
      </div>
    </div>
  );
}
