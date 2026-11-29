"use client";

import { useState } from "react";
import { CreditCard, Pencil, Plus } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { Company, Invoice, LaravelPage, Paginated, Plan, Subscription } from "@/lib/types";
import { BILLING_PERIOD_LABELS, INVOICE_STATUS_LABELS, PAYMENT_METHOD_LABELS, SUBSCRIPTION_STATUS_LABELS, formatDate, formatMoney } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Pager, Select, Skeleton, StatusBadge, Tabs, Textarea } from "@/components/ui";

export default function SubscriptionsAdminPage() {
  const [tab, setTab] = useState<"subscriptions" | "invoices" | "plans">("invoices");
  const plans = useApi<{ data: Plan[] }>("/admin/plans");

  return (
    <>
      <PageHeader title="Plans et abonnements" subtitle="Activation manuelle des abonnements (pas de paiement en ligne en V1)." />
      <div className="mb-5">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[{ value: "invoices", label: "Factures" }, { value: "subscriptions", label: "Abonnements" }, { value: "plans", label: "Formules" }]}
        />
      </div>
      {tab === "plans" ? (
        <PlansTab plans={plans.data?.data} loading={plans.loading} reload={plans.reload} />
      ) : tab === "invoices" ? (
        <InvoicesTab />
      ) : (
        <SubscriptionsTab plans={plans.data?.data ?? []} />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ Abonnements */

function SubscriptionsTab({ plans }: { plans: Plan[] }) {
  const [status, setStatus] = useState("active");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [renewing, setRenewing] = useState<number | null>(null);
  const { data, loading, error, reload } = useApi<LaravelPage<Subscription>>("/admin/subscriptions", { status: status || undefined, page });

  const cancel = async (s: Subscription) => {
    const reason = prompt(`Motif de l'annulation de l'abonnement de ${s.company?.public_name} :`);
    if (!reason) return;
    try {
      await api(`/admin/subscriptions/${s.id}/cancel`, { method: "POST", body: { reason } });
      reload();
    } catch (e) {
      alert(errorMessage(e));
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select className="w-48" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Tous les statuts</option>
          {Object.entries(SUBSCRIPTION_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        {!creating && <Button size="sm" onClick={() => setCreating(true)}><Plus className="size-4" /> Activer un abonnement</Button>}
      </div>

      {creating && <ActivateForm plans={plans.filter((p) => p.is_active)} onDone={() => { setCreating(false); reload(); }} onCancel={() => setCreating(false)} />}

      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading && !data ? (
        <Skeleton className="h-60" />
      ) : !data?.data.length ? (
        <EmptyState icon={<CreditCard className="size-6" />} title="Aucun abonnement" />
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-ink/45">
                <tr>
                  <th className="px-4 py-3">Entreprise</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Période</th>
                  <th className="px-4 py-3">Montant</th><th className="px-4 py-3">Paiement</th><th className="px-4 py-3">Statut</th><th />
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {data.data.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-medium">{s.company?.public_name ?? `#${s.company_id}`}</td>
                    <td className="px-4 py-3">{s.plan?.name}</td>
                    <td className="px-4 py-3 text-ink/65">{formatDate(s.starts_at)} → {formatDate(s.ends_at)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatMoney(s.amount)}</td>
                    <td className="px-4 py-3 text-ink/65">{[s.payment_method, s.payment_status, s.payment_reference].filter(Boolean).join(" · ") || "—"}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.status} label={SUBSCRIPTION_STATUS_LABELS[s.status]} /></td>
                    <td className="px-4 py-3 text-right">
                      {(s.status === "active" || s.status === "expired") && (
                        <Button size="sm" variant="ghost" onClick={() => setRenewing(renewing === s.id ? null : s.id)}>Renouveler</Button>
                      )}
                      {s.status === "active" && <Button size="sm" variant="ghost" className="text-clay-600" onClick={() => cancel(s)}>Annuler</Button>}
                    </td>
                  </tr>
                ))}
                {renewing && (
                  <tr>
                    <td colSpan={7} className="bg-paper px-4 py-4">
                      <PaymentForm
                        title="Renouveler (paiement déjà reçu) : la nouvelle période démarre à la fin de la période en cours"
                        submitLabel="Renouveler"
                        requireReference={false}
                        onSubmit={(body) => api(`/admin/subscriptions/${renewing}/renew`, { method: "POST", body })}
                        onDone={() => { setRenewing(null); reload(); }}
                        onCancel={() => setRenewing(null)}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Card>
          <Pager page={data.current_page} lastPage={data.last_page} onPage={setPage} />
        </>
      )}
    </>
  );
}

function ActivateForm({ plans, onDone, onCancel }: { plans: Plan[]; onDone: () => void; onCancel: () => void }) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const companies = useApi<Paginated<Company>>(query ? "/admin/companies" : null, { q: query });
  const [f, setF] = useState({ company_id: "", plan_id: "", starts_at: "", ends_at: "", payment_method: "mobile_money", payment_status: "paid", payment_reference: "", amount: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/admin/subscriptions", {
        method: "POST",
        body: {
          company_id: Number(f.company_id),
          plan_id: Number(f.plan_id),
          starts_at: f.starts_at || null,
          ends_at: f.ends_at || null,
          payment_method: f.payment_method || null,
          payment_status: f.payment_status || null,
          payment_reference: f.payment_reference || null,
          amount: f.amount === "" ? null : Number(f.amount),
          notes: f.notes || null,
        },
      });
      onDone();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mb-5 p-5">
      <h3 className="mb-4 font-semibold">Activer un plan pour une entreprise</h3>
      <div className="mb-3 flex gap-2">
        <Input placeholder="Rechercher l'entreprise…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setQuery(search); } }} />
        <Button type="button" variant="secondary" onClick={() => setQuery(search)}>Chercher</Button>
      </div>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <Field label="Entreprise" error={error?.field("company_id")}>
          <Select required value={f.company_id} onChange={(e) => set("company_id", e.target.value)}>
            <option value="">{query ? (companies.loading ? "Recherche…" : "Choisir…") : "Recherchez d'abord une entreprise"}</option>
            {companies.data?.data.map((c) => <option key={c.id} value={c.id}>{c.public_name}</option>)}
          </Select>
        </Field>
        <Field label="Plan" error={error?.field("plan_id")}>
          <Select required value={f.plan_id} onChange={(e) => {
            const plan = plans.find((p) => p.id === Number(e.target.value));
            setF((s) => ({ ...s, plan_id: e.target.value, amount: plan ? String(plan.price) : s.amount }));
          }}>
            <option value="">Choisir…</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name} — {formatMoney(p.price, p.currency)}</option>)}
          </Select>
        </Field>
        <Field label="Début (défaut : aujourd'hui)" error={error?.field("starts_at")}><Input type="date" value={f.starts_at} onChange={(e) => set("starts_at", e.target.value)} /></Field>
        <Field label="Fin (défaut : selon la période du plan)" error={error?.field("ends_at")}><Input type="date" value={f.ends_at} onChange={(e) => set("ends_at", e.target.value)} /></Field>
        <Field label="Moyen de paiement">
          <Select value={f.payment_method} onChange={(e) => set("payment_method", e.target.value)}>
            {Object.entries(PAYMENT_METHOD_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Statut du paiement">
          <Select value={f.payment_status} onChange={(e) => set("payment_status", e.target.value)}>
            <option value="paid">Payé</option>
            <option value="pending">En attente</option>
            <option value="failed">Échoué</option>
            <option value="refunded">Remboursé</option>
          </Select>
        </Field>
        <Field label="Référence de paiement" error={error?.field("payment_reference")}><Input value={f.payment_reference} onChange={(e) => set("payment_reference", e.target.value)} /></Field>
        <Field label="Montant (FCFA)" error={error?.field("amount")}><Input type="number" min={0} value={f.amount} onChange={(e) => set("amount", e.target.value)} /></Field>
        <Field label="Notes" className="sm:col-span-2"><Textarea rows={2} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
        {error && Object.keys(error.errors).length === 0 && <div className="sm:col-span-2"><Alert>{error.message}</Alert></div>}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" loading={busy}>Activer</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------------ Factures */

function InvoicesTab() {
  const [status, setStatus] = useState("pending");
  const [overdue, setOverdue] = useState(false);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<{ id: number; kind: "pay" | "cancel" } | null>(null);
  const { data, loading, error, reload } = useApi<LaravelPage<Invoice>>("/admin/invoices", {
    status: status || undefined,
    overdue: overdue ? 1 : undefined,
    page,
  });

  const cancelInvoice = async (inv: Invoice) => {
    const reason = prompt(`Motif de l'annulation de la facture ${inv.number} :`);
    if (!reason) return;
    try {
      await api(`/admin/invoices/${inv.id}/cancel`, { method: "POST", body: { reason } });
      reload();
    } catch (e) {
      alert(errorMessage(e));
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select className="w-56" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Toutes les factures</option>
          {Object.entries(INVOICE_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-sm text-ink/70">
          <input type="checkbox" className="size-4 accent-brand-700" checked={overdue} onChange={(e) => { setOverdue(e.target.checked); setPage(1); }} />
          En retard uniquement
        </label>
      </div>
      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading && !data ? (
        <Skeleton className="h-60" />
      ) : !data?.data.length ? (
        <EmptyState icon={<CreditCard className="size-6" />} title="Aucune facture" />
      ) : (
        <>
          <Card className="divide-y divide-black/[0.06]">
            {data.data.map((inv) => {
              const late = inv.status === "pending" && inv.due_at && new Date(inv.due_at) < new Date();
              return (
                <div key={inv.id} className="p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{inv.number} · {inv.company?.public_name ?? "—"}</p>
                      <p className="text-xs text-ink/55">
                        {inv.label} · émise le {formatDate(inv.issued_at)}
                        {inv.due_at && inv.status === "pending" && ` · échéance ${formatDate(inv.due_at)}`}
                        {inv.paid_at && ` · payée le ${formatDate(inv.paid_at)}`}
                        {inv.payment_reference && ` · réf. ${inv.payment_reference}`}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatMoney(inv.amount, inv.currency)}</span>
                    {late && <Badge tone="red">En retard</Badge>}
                    <StatusBadge status={inv.status} label={INVOICE_STATUS_LABELS[inv.status]} />
                    {inv.status === "pending" && (
                      <>
                        <Button size="sm" onClick={() => setAction(action?.id === inv.id ? null : { id: inv.id, kind: "pay" })}>Encaisser</Button>
                        <Button size="sm" variant="ghost" className="text-clay-600" onClick={() => cancelInvoice(inv)}>Annuler</Button>
                      </>
                    )}
                  </div>
                  {action?.id === inv.id && action.kind === "pay" && (
                    <div className="mt-3 rounded-xl bg-paper p-4">
                      <PaymentForm
                        title="Constater le paiement : la facture passe « payée » et la formule est activée"
                        submitLabel="Valider le paiement"
                        requireReference
                        defaultAmount={inv.amount}
                        onSubmit={(body) => api(`/admin/invoices/${inv.id}/pay`, { method: "POST", body })}
                        onDone={() => { setAction(null); reload(); }}
                        onCancel={() => setAction(null)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
          <Pager page={data.current_page} lastPage={data.last_page} onPage={setPage} />
        </>
      )}
    </>
  );
}

/** Saisie d'un paiement reçu (moyen, référence de transaction, montant). Aucune donnée bancaire n'est enregistrée. */
function PaymentForm({
  title,
  submitLabel,
  requireReference,
  defaultAmount,
  onSubmit,
  onDone,
  onCancel,
}: {
  title: string;
  submitLabel: string;
  requireReference: boolean;
  defaultAmount?: number;
  onSubmit: (body: Record<string, unknown>) => Promise<unknown>;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [method, setMethod] = useState("mobile_money");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState(defaultAmount != null ? String(defaultAmount) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const refNeeded = requireReference && !["cash", "manual"].includes(method);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ payment_method: method, payment_reference: reference || null, amount: amount === "" ? null : Number(amount) });
      onDone();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[200px_1fr_160px_auto] sm:items-end">
      <p className="text-xs font-medium text-ink/60 sm:col-span-4">{title}</p>
      <Field label="Moyen" error={error?.field("payment_method")}>
        <Select value={method} onChange={(e) => setMethod(e.target.value)}>
          {Object.entries(PAYMENT_METHOD_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </Field>
      <Field label={`Référence de transaction${refNeeded ? " *" : ""}`} error={error?.field("payment_reference")}>
        <Input required={refNeeded} value={reference} onChange={(e) => setReference(e.target.value)} placeholder="ex. MP241129.1234.A00001" />
      </Field>
      <Field label="Montant (FCFA)" error={error?.field("amount")}>
        <Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>{submitLabel}</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Fermer</Button>
      </div>
      {error && !error.field("payment_method") && !error.field("payment_reference") && !error.field("amount") && (
        <div className="sm:col-span-4"><Alert>{errorMessage(error)}</Alert></div>
      )}
    </form>
  );
}

/* ------------------------------------------------------------------ Plans */

function PlansTab({ plans, loading, reload }: { plans?: Plan[]; loading: boolean; reload: () => void }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  if (loading && !plans) return <Skeleton className="h-60" />;

  return (
    <div className="space-y-3">
      {editing === null && <Button size="sm" onClick={() => setEditing("new")}><Plus className="size-4" /> Nouveau plan</Button>}
      {editing === "new" && <PlanForm onDone={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} />}
      {(plans ?? []).map((p) =>
        editing === p.id ? (
          <PlanForm key={p.id} plan={p} onDone={() => { setEditing(null); reload(); }} onCancel={() => setEditing(null)} />
        ) : (
          <Card key={p.id} className="flex flex-wrap items-center gap-4 p-5">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold">
                {p.name}
                {!p.is_active && <Badge tone="red">Inactif</Badge>}
                {p.is_default && <Badge tone="green">Par défaut</Badge>}
              </p>
              <p className="text-sm text-ink/55">
                {formatMoney(p.price, p.currency)} · {BILLING_PERIOD_LABELS[p.billing_period]} · {p.max_active_jobs ?? "∞"} offre(s) active(s) · {p.job_duration_days} j de publication · {p.max_recruiters ?? "∞"} recruteur(s)
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setEditing(p.id)}><Pencil className="size-4" /> Modifier</Button>
          </Card>
        ),
      )}
    </div>
  );
}

function PlanForm({ plan, onDone, onCancel }: { plan?: Plan; onDone: () => void; onCancel: () => void }) {
  const [f, setF] = useState({
    name: plan?.name ?? "",
    slug: plan?.slug ?? "",
    description: plan?.description ?? "",
    price: String(plan?.price ?? 0),
    currency: plan?.currency ?? "XAF",
    billing_period: plan?.billing_period ?? "monthly",
    max_active_jobs: plan?.max_active_jobs?.toString() ?? "",
    job_duration_days: String(plan?.job_duration_days ?? 30),
    max_recruiters: plan?.max_recruiters?.toString() ?? "",
    features: (plan?.features ?? []).join("\n"),
    is_active: plan?.is_active ?? true,
    sort_order: String(plan?.sort_order ?? 0),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const num = (v: string) => (v === "" ? null : Number(v));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(plan ? `/admin/plans/${plan.id}` : "/admin/plans", {
        method: plan ? "PATCH" : "POST",
        body: {
          name: f.name,
          slug: f.slug,
          description: f.description || null,
          price: Number(f.price),
          currency: f.currency,
          billing_period: f.billing_period,
          max_active_jobs: num(f.max_active_jobs),
          job_duration_days: Number(f.job_duration_days),
          max_recruiters: num(f.max_recruiters),
          features: f.features.split("\n").map((x) => x.trim()).filter(Boolean),
          is_active: f.is_active,
          sort_order: Number(f.sort_order),
        },
      });
      onDone();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  const err = (k: string) => error?.field(k);

  return (
    <Card className="p-5">
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
        <Field label="Nom" error={err("name")}><Input required value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="Identifiant (slug)" error={err("slug")}><Input required pattern="[A-Za-z0-9_\-]+" value={f.slug} onChange={(e) => set("slug", e.target.value)} /></Field>
        <Field label="Ordre d'affichage" error={err("sort_order")}><Input type="number" min={0} value={f.sort_order} onChange={(e) => set("sort_order", e.target.value)} /></Field>
        <Field label="Prix" error={err("price")}><Input type="number" min={0} required value={f.price} onChange={(e) => set("price", e.target.value)} /></Field>
        <Field label="Devise">
          <Select value={f.currency} onChange={(e) => set("currency", e.target.value)}>
            <option value="XAF">FCFA (XAF)</option><option value="EUR">EUR</option><option value="USD">USD</option>
          </Select>
        </Field>
        <Field label="Période">
          <Select value={f.billing_period} onChange={(e) => set("billing_period", e.target.value as Plan["billing_period"])}>
            {Object.entries(BILLING_PERIOD_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label="Offres actives max" hint="Vide = illimité" error={err("max_active_jobs")}><Input type="number" min={0} value={f.max_active_jobs} onChange={(e) => set("max_active_jobs", e.target.value)} /></Field>
        <Field label="Durée de publication (jours)" error={err("job_duration_days")}><Input type="number" min={1} max={365} value={f.job_duration_days} onChange={(e) => set("job_duration_days", e.target.value)} /></Field>
        <Field label="Recruteurs max" hint="Vide = illimité" error={err("max_recruiters")}><Input type="number" min={1} value={f.max_recruiters} onChange={(e) => set("max_recruiters", e.target.value)} /></Field>
        <Field label="Description" className="sm:col-span-3" error={err("description")}><Textarea rows={2} value={f.description} onChange={(e) => set("description", e.target.value)} /></Field>
        <Field label="Avantages (un par ligne)" className="sm:col-span-3"><Textarea rows={3} value={f.features} onChange={(e) => set("features", e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-brand-700" checked={f.is_active} onChange={(e) => set("is_active", e.target.checked)} /> Plan actif
        </label>
        {error && Object.keys(error.errors).length === 0 && <div className="sm:col-span-3"><Alert>{error.message}</Alert></div>}
        <div className="flex gap-2 sm:col-span-3">
          <Button type="submit" loading={busy}>{plan ? "Enregistrer" : "Créer le plan"}</Button>
          <Button type="button" variant="ghost" onClick={onCancel}>Annuler</Button>
        </div>
      </form>
    </Card>
  );
}
