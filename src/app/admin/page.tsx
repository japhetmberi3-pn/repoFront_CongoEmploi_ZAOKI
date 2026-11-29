"use client";

import { Building2, CreditCard, Flag, Send, UserRound, ListChecks } from "lucide-react";
import { useApi } from "@/lib/use-api";
import { APPLICATION_STATUS_LABELS, INVOICE_STATUS_LABELS, JOB_STATUS_LABELS, VERIFICATION_LABELS, formatMoney } from "@/lib/format";
import { Alert, Card, PageHeader, Skeleton } from "@/components/ui";

type Stats = {
  users: { total: number; by_type: Record<string, number>; new_last_30_days: number };
  companies: { total: number; by_verification_status: Record<string, number> };
  job_offers: { total: number; by_status: Record<string, number>; published_last_30_days: number };
  applications: { total: number; by_status: Record<string, number>; last_30_days: number };
  reports: { open: number; by_status?: Record<string, number> };
  billing?: {
    active_subscriptions_by_plan: Record<string, number>;
    invoices_by_status: Record<string, number>;
    pending_amount: number;
    currency: string;
  };
};

function Breakdown({ data, labels, color }: { data: Record<string, number>; labels: Record<string, string>; color: string }) {
  const total = Object.values(data).reduce((a, b) => a + b, 0) || 1;
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]);
  return (
    <ul className="mt-4 space-y-2.5">
      {rows.map(([k, v]) => (
        <li key={k} className="text-sm">
          <div className="flex justify-between"><span className="text-ink/70">{labels[k] ?? k}</span><span className="font-semibold tabular-nums">{v}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[0.05]">
            <div className={`h-full rounded-full ${color}`} style={{ width: `${(v / total) * 100}%` }} />
          </div>
        </li>
      ))}
      {rows.length === 0 && <li className="text-sm text-ink/45">Aucune donnée</li>}
    </ul>
  );
}

export default function AdminStats() {
  const { data, loading, error } = useApi<{ data: Stats }>("/admin/stats");

  if (error) return <Alert>{error.status === 403 ? "Vous n'avez pas la permission de consulter les statistiques." : error.message}</Alert>;
  if (loading || !data) return <Skeleton className="h-96" />;
  const s = data.data;

  const kpis = [
    { label: "Utilisateurs", value: s.users.total, sub: `+${s.users.new_last_30_days} sur 30 j`, icon: UserRound },
    { label: "Entreprises", value: s.companies.total, sub: `${s.companies.by_verification_status.pending ?? 0} en attente`, icon: Building2 },
    { label: "Offres", value: s.job_offers.total, sub: `${s.job_offers.published_last_30_days} publiées sur 30 j`, icon: ListChecks },
    { label: "Candidatures", value: s.applications.total, sub: `${s.applications.last_30_days} sur 30 j`, icon: Send },
    { label: "Signalements ouverts", value: s.reports.open, sub: "à traiter", icon: Flag },
  ];

  return (
    <>
      <PageHeader title="Vue d'ensemble" subtitle="Activité de la plateforme ZAOKI." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {kpis.map(({ label, value, sub, icon: Icon }) => (
          <Card key={label} className="p-5">
            <Icon className="size-5 text-brand-700" />
            <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{value}</p>
            <p className="text-sm font-medium">{label}</p>
            <p className="text-xs text-ink/50">{sub}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <Card className="p-6"><h2 className="font-semibold">Offres par statut</h2><Breakdown data={s.job_offers.by_status} labels={JOB_STATUS_LABELS} color="bg-brand-600" /></Card>
        <Card className="p-6"><h2 className="font-semibold">Candidatures par statut</h2><Breakdown data={s.applications.by_status} labels={APPLICATION_STATUS_LABELS} color="bg-sun-500" /></Card>
        <Card className="p-6"><h2 className="font-semibold">Entreprises</h2><Breakdown data={s.companies.by_verification_status} labels={VERIFICATION_LABELS} color="bg-sky-600" /></Card>
      </div>
      {s.billing && (
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <Card className="p-6">
            <CreditCard className="size-5 text-brand-700" />
            <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{formatMoney(s.billing.pending_amount, s.billing.currency)}</p>
            <p className="text-sm font-medium">À encaisser</p>
            <p className="text-xs text-ink/50">Factures en attente de paiement</p>
          </Card>
          <Card className="p-6"><h2 className="font-semibold">Abonnements actifs par formule</h2><Breakdown data={s.billing.active_subscriptions_by_plan} labels={{}} color="bg-brand-600" /></Card>
          <Card className="p-6"><h2 className="font-semibold">Factures</h2><Breakdown data={s.billing.invoices_by_status} labels={INVOICE_STATUS_LABELS} color="bg-sun-500" /></Card>
        </div>
      )}
    </>
  );
}
