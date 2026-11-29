"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import clsx from "clsx";
import { AlertTriangle, Check, CreditCard, FileText, Receipt } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { Invoice, LaravelPage, PlansResponse, PublicPlan, Subscription, SubscriptionUsage } from "@/lib/types";
import {
  BILLING_PERIOD_LABELS,
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
  formatDate,
  formatMoney,
  planSummary,
} from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { Alert, Badge, Button, ButtonLink, Card, EmptyState, Field, PageHeader, Select, Skeleton, StatusBadge } from "@/components/ui";

function SubscriptionInner() {
  const { user } = useAuth();
  const params = useSearchParams();
  const companies = user?.companies ?? [];
  const [companyId, setCompanyId] = useState<number | null>(companies[0]?.id ?? null);

  if (companies.length === 0) {
    return (
      <EmptyState icon={<CreditCard className="size-6" />} title="Aucune entreprise" action={<ButtonLink href="/recruteur/entreprise">Enregistrer mon entreprise</ButtonLink>}>
        Enregistrez d&apos;abord votre entreprise pour choisir une formule.
      </EmptyState>
    );
  }

  const company = companies.find((c) => c.id === companyId) ?? companies[0];
  const canAdminister = company.role === "owner" || company.role === "admin";

  return (
    <>
      {companies.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {companies.map((c) => (
            <Button key={c.id} size="sm" variant={c.id === company.id ? "primary" : "secondary"} onClick={() => setCompanyId(c.id)}>{c.public_name}</Button>
          ))}
        </div>
      )}
      <CompanyBilling key={company.id} companyId={company.id} canAdminister={canAdminister} preselect={Number(params.get("formule")) || null} />
    </>
  );
}

function CompanyBilling({ companyId, canAdminister, preselect }: { companyId: number; canAdminister: boolean; preselect: number | null }) {
  const usage = useApi<{ data: SubscriptionUsage }>(`/companies/${companyId}/subscription`);
  const plans = useApi<PlansResponse>("/plans");
  const invoices = useApi<LaravelPage<Invoice>>(canAdminister ? `/companies/${companyId}/invoices` : null);
  const history = useApi<LaravelPage<Subscription & { plan?: { name: string } }>>(canAdminister ? `/companies/${companyId}/subscriptions` : null);
  const [created, setCreated] = useState<{ invoice: Invoice | null; instructions: string; message: string } | null>(null);

  const refresh = () => {
    usage.reload();
    invoices.reload();
    history.reload();
  };

  if (usage.error) return <Alert>{usage.error.message}</Alert>;
  if (!usage.data) return <Skeleton className="h-96" />;
  const u = usage.data.data;

  return (
    <div className="space-y-6">
      <UsageCard u={u} companyId={companyId} canAdminister={canAdminister} onChange={refresh} />

      {created && (
        <Alert tone="green">
          <p className="font-semibold">{created.message}</p>
          {created.invoice && (
            <p className="mt-1">
              Facture <strong>{created.invoice.number}</strong> — {formatMoney(created.invoice.amount, created.invoice.currency)}
              {created.invoice.due_at && `, à régler avant le ${formatDate(created.invoice.due_at)}`}.{" "}
              <Link className="font-semibold underline" href={`/recruteur/abonnement/factures/${created.invoice.id}?entreprise=${companyId}`}>Voir la facture</Link>
            </p>
          )}
          <p className="mt-1">{created.instructions}</p>
        </Alert>
      )}

      {canAdminister ? (
        <PlanPicker
          plans={plans.data?.data ?? []}
          methods={plans.data?.meta.payment_methods ?? Object.keys(PAYMENT_METHOD_LABELS)}
          currentPlanId={u.plan?.id ?? null}
          pending={!!u.pending_request}
          preselect={preselect}
          companyId={companyId}
          onDone={(r) => { setCreated(r); refresh(); }}
        />
      ) : (
        <Alert tone="amber">Seuls le propriétaire et les administrateurs de l&apos;entreprise peuvent changer de formule et consulter les factures.</Alert>
      )}

      {canAdminister && (
        <Card className="p-6">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><Receipt className="size-5 text-brand-700" /> Factures</h2>
          {!invoices.data ? (
            <Skeleton className="h-24" />
          ) : invoices.data.data.length === 0 ? (
            <p className="text-sm text-ink/50">Aucune facture pour le moment.</p>
          ) : (
            <ul className="divide-y divide-black/[0.06] text-sm">
              {invoices.data.data.map((inv) => (
                <li key={inv.id} className="flex flex-wrap items-center gap-3 py-3">
                  <FileText className="size-5 text-ink/40" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{inv.number} · {inv.label}</p>
                    <p className="text-xs text-ink/50">
                      Émise le {formatDate(inv.issued_at)}
                      {inv.status === "pending" && inv.due_at && ` · échéance ${formatDate(inv.due_at)}`}
                      {inv.paid_at && ` · payée le ${formatDate(inv.paid_at)}`}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums">{formatMoney(inv.amount, inv.currency)}</span>
                  <StatusBadge status={inv.status} label={INVOICE_STATUS_LABELS[inv.status]} />
                  <ButtonLink size="sm" variant="ghost" href={`/recruteur/abonnement/factures/${inv.id}?entreprise=${companyId}`}>Voir</ButtonLink>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {canAdminister && history.data && history.data.data.length > 0 && (
        <Card className="p-6">
          <h2 className="mb-4 font-semibold">Historique des formules</h2>
          <ul className="divide-y divide-black/[0.06] text-sm">
            {history.data.data.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 font-medium">{s.plan?.name ?? `Formule #${s.plan_id}`}</span>
                <span className="text-ink/55">{formatDate(s.starts_at)} → {formatDate(s.ends_at)}</span>
                <StatusBadge status={s.status} label={SUBSCRIPTION_STATUS_LABELS[s.status]} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Meter({ label, used, max }: { label: string; used: number; max: number | null }) {
  const pct = max ? Math.min(100, (used / max) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm"><span className="text-ink/60">{label}</span><span className="font-semibold tabular-nums">{used} / {max ?? "∞"}</span></div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/[0.06]">
        <div className={clsx("h-full rounded-full", max && used >= max ? "bg-clay-500" : "bg-brand-600")} style={{ width: max ? `${pct}%` : "8%" }} />
      </div>
    </div>
  );
}

function UsageCard({ u, companyId, canAdminister, onChange }: { u: SubscriptionUsage; companyId: number; canAdminister: boolean; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancelPending = async () => {
    if (!u.pending_request || !confirm("Annuler cette demande et sa facture en attente ?")) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/companies/${companyId}/subscriptions/${u.pending_request.id}/cancel`, { method: "POST" });
      onChange();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-ink/55">Formule en cours</p>
          <h2 className="mt-1 font-display text-2xl font-semibold">{u.plan?.name ?? "Aucune formule active"}</h2>
          {u.plan && (
            <p className="mt-1 text-sm text-ink/60">
              {formatMoney(u.plan.price, u.plan.currency)} · {BILLING_PERIOD_LABELS[u.plan.billing_period]}
              {u.subscription?.ends_at && ` · jusqu'au ${formatDate(u.subscription.ends_at)}`}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {u.can_submit_job ? <Badge tone="green"><Check className="size-3.5" /> Publication possible</Badge> : <Badge tone="red">Publication bloquée</Badge>}
          {u.renewal_scheduled && <Badge tone="blue">Renouvellement prévu</Badge>}
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {u.jobs_per_subscription != null ? (
          <Meter label="Offres publiées sur la période" used={u.jobs_used_this_period ?? 0} max={u.jobs_per_subscription} />
        ) : (
          <Meter label="Offres actives (en modération ou publiées)" used={u.active_jobs} max={u.max_active_jobs} />
        )}
        <Meter label="Recruteurs dans l'équipe" used={u.recruiters} max={u.max_recruiters} />
      </div>

      {!u.plan && (
        <div className="mt-5">
          <Alert tone="amber">
            Sans formule active, vos offres restent en brouillon : choisissez une publication ponctuelle ou un abonnement ci-dessous
            pour les soumettre à la modération.
          </Alert>
        </div>
      )}
      {u.plan && !u.can_submit_job && (
        <div className="mt-5"><Alert tone="amber">Quota atteint : clôturez une offre ou passez à une formule supérieure pour en publier de nouvelles.</Alert></div>
      )}

      {u.pending_request && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
          <AlertTriangle className="size-5 text-amber-700" />
          <span className="flex-1">
            Demande en attente de paiement : <strong>{u.pending_request.plan.name}</strong> ({formatMoney(u.pending_request.amount)}), du {formatDate(u.pending_request.created_at)}.
            La formule sera activée dès réception du paiement.
          </span>
          {canAdminister && <Button size="sm" variant="secondary" loading={busy} onClick={cancelPending}>Annuler la demande</Button>}
        </div>
      )}
      {error && <div className="mt-3"><Alert>{error}</Alert></div>}
    </Card>
  );
}

function PlanPicker({
  plans,
  methods,
  currentPlanId,
  pending,
  preselect,
  companyId,
  onDone,
}: {
  plans: PublicPlan[];
  methods: string[];
  currentPlanId: number | null;
  pending: boolean;
  preselect: number | null;
  companyId: number;
  onDone: (r: { invoice: Invoice | null; instructions: string; message: string }) => void;
}) {
  const [selected, setSelected] = useState<number | null>(preselect);
  const [method, setMethod] = useState("mobile_money");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const submit = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ message: string; data: { invoice: Invoice | null; payment_instructions: string } }>(`/companies/${companyId}/subscriptions`, {
        method: "POST",
        body: { plan_id: selected, payment_method: method },
      });
      setSelected(null);
      onDone({ invoice: res.data.invoice, instructions: res.data.payment_instructions, message: res.message });
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="font-semibold">{currentPlanId ? "Changer de formule ou renouveler" : "Choisir une formule"}</h2>
      <p className="mt-1 text-sm text-ink/55">Une facture est émise ; la formule est activée dès que notre équipe a constaté le paiement.</p>
      {pending && <div className="mt-4"><Alert tone="amber">Une demande est déjà en attente : réglez-la ou annulez-la avant d&apos;en faire une nouvelle.</Alert></div>}

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={pending}
            onClick={() => setSelected(p.id)}
            className={clsx(
              "rounded-2xl p-4 text-left ring-1 transition disabled:opacity-50",
              selected === p.id ? "bg-brand-50 ring-2 ring-brand-600" : "bg-white ring-black/10 hover:ring-black/25",
            )}
          >
            <p className="flex items-center justify-between font-semibold">
              {p.name}
              {currentPlanId === p.id && <Badge tone="green">Actuelle</Badge>}
            </p>
            <p className="mt-1 font-display text-xl font-semibold tabular-nums">
              {p.slug === "enterprise" && <span className="text-sm font-normal text-ink/55">dès </span>}
              {formatMoney(p.price, p.currency)}
              <span className="text-sm font-normal text-ink/55"> {p.billing_period === "monthly" ? "/ mois" : p.billing_period === "yearly" ? "/ an" : ""}</span>
            </p>
            <ul className="mt-2 space-y-0.5 text-xs text-ink/60">{planSummary(p).map((l) => <li key={l}>{l}</li>)}</ul>
          </button>
        ))}
      </div>

      {selected && (
        <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-black/[0.06] pt-5">
          <Field label="Moyen de paiement prévu" error={error?.field("payment_method")}>
            <Select value={method} onChange={(e) => setMethod(e.target.value)}>
              {methods.map((m) => <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m] ?? m}</option>)}
            </Select>
          </Field>
          <Button onClick={submit} loading={busy}>{currentPlanId === selected ? "Demander le renouvellement" : "Valider et recevoir la facture"}</Button>
          <Button variant="ghost" onClick={() => setSelected(null)}>Annuler</Button>
        </div>
      )}
      {error && !error.field("payment_method") && <div className="mt-3"><Alert>{errorMessage(error)}</Alert></div>}
    </Card>
  );
}

export default function SubscriptionPage() {
  return (
    <>
      <PageHeader title="Abonnement et factures" subtitle="Votre formule, vos quotas de publication et vos factures." />
      <Suspense>
        <SubscriptionInner />
      </Suspense>
    </>
  );
}
