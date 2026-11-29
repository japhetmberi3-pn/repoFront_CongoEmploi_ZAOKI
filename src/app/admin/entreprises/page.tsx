"use client";

import { useState } from "react";
import clsx from "clsx";
import { Building2, Download, Search } from "lucide-react";
import { api, ApiError, can, downloadFile } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import type { Company, Paginated } from "@/lib/types";
import { formatDate, VERIFICATION_LABELS } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Alert, Avatar, Button, Card, EmptyState, Field, Input, PageHeader, Skeleton, StatusBadge, Textarea } from "@/components/ui";

type Doc = { id: number; type_label: string; original_name: string; status: string; decision_reason: string | null; created_at: string; expires_at: string | null };
const DOC_LABELS: Record<string, string> = { pending: "En attente", approved: "Approuvé", rejected: "Rejeté", to_renew: "À renouveler" };
const DOC_TONE: Record<string, string> = { pending: "pending", approved: "published", rejected: "rejected", to_renew: "suspended" };

const TABS = ["pending", "unverified", "verified", "rejected", "suspended"];

export default function CompaniesAdminPage() {
  const [status, setStatus] = useState("pending");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const { data, loading, error, reload } = useApi<Paginated<Company>>("/admin/companies", { verification_status: status, q: query || undefined });
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <PageHeader title="Vérification des entreprises" subtitle="Contrôlez les justificatifs avant d'autoriser la publication." />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-black/[0.04] p-1">
          {TABS.map((t) => (
            <button key={t} onClick={() => { setStatus(t); setOpen(null); }} className={clsx("shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition", status === t ? "bg-white shadow-sm" : "text-ink/55 hover:text-ink")}>
              {VERIFICATION_LABELS[t]}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setQuery(q); }} className="relative min-w-60 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
          <Input className="pl-9" placeholder="Rechercher une entreprise…" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
      </div>

      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading ? (
        <Skeleton className="h-72" />
      ) : !data?.data.length ? (
        <EmptyState icon={<Building2 className="size-6" />} title="Aucune entreprise dans cette catégorie" />
      ) : (
        <div className="space-y-3">
          {data.data.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name={c.public_name} className="size-11 text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{c.public_name}</p>
                  <p className="text-sm text-ink/55">{c.legal_name} · {c.city?.name ?? "—"} · inscrite le {formatDate(c.created_at)}</p>
                </div>
                <StatusBadge status={c.verification_status} label={VERIFICATION_LABELS[c.verification_status ?? ""]} />
                <Button size="sm" variant="secondary" onClick={() => setOpen(open === c.id ? null : c.id)}>{open === c.id ? "Fermer" : "Examiner"}</Button>
              </div>
              {open === c.id && <VerifyPanel id={c.id} onDone={() => { setOpen(null); reload(); }} />}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function VerifyPanel({ id, onDone }: { id: number; onDone: () => void }) {
  const { user } = useAuth();
  const { data, loading, reload } = useApi<{ data: Company & { documents?: Doc[] } }>(`/admin/companies/${id}`);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  if (loading || !data) return <Skeleton className="mt-5 h-40" />;
  const c = data.data;

  const run = async (key: string, fn: () => Promise<unknown>, done = onDone) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      done();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const verify = (status: string) => run(status, () => api(`/admin/companies/${id}/verification`, { method: "PATCH", body: { status, reason } }));
  const reviewDoc = (docId: number, status: string) =>
    run(`doc${docId}${status}`, () => api(`/admin/company-documents/${docId}`, { method: "PATCH", body: { status, reason: reason || null } }), reload);

  return (
    <div className="mt-5 space-y-5 border-t border-black/[0.06] pt-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        {[["RCCM", c.registration_number], ["E-mail", c.email], ["Téléphone", c.phone], ["Secteur", c.sector?.name], ["Adresse", c.address], ["Site", c.website]].map(([k, v]) => (
          <div key={k}><dt className="text-ink/50">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>
        ))}
      </dl>

      <div>
        <h4 className="mb-2 text-sm font-semibold">Justificatifs</h4>
        <ul className="divide-y divide-black/[0.06] rounded-xl bg-paper px-4">
          {(c.documents ?? []).length === 0 && <li className="py-3 text-sm text-ink/50">Aucun document.</li>}
          {(c.documents ?? []).map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="min-w-0 flex-1"><span className="font-semibold">{d.type_label}</span> <span className="text-ink/50">· {d.original_name}{d.expires_at && ` · valide jusqu'au ${formatDate(d.expires_at)}`}</span></span>
              <StatusBadge status={DOC_TONE[d.status]} label={DOC_LABELS[d.status]} />
              <Button size="sm" variant="ghost" onClick={() => downloadFile(`/company-documents/${d.id}/download`, d.original_name)} aria-label="Télécharger"><Download className="size-4" /></Button>
              {d.status !== "approved" && <Button size="sm" variant="secondary" loading={busy === `doc${d.id}approved`} onClick={() => reviewDoc(d.id, "approved")}>Approuver</Button>}
              {d.status !== "rejected" && <Button size="sm" variant="ghost" className="text-clay-600" loading={busy === `doc${d.id}rejected`} onClick={() => reviewDoc(d.id, "rejected")}>Rejeter</Button>}
            </li>
          ))}
        </ul>
      </div>

      <Field label="Motif de la décision (obligatoire)" error={error?.field("reason")}>
        <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. : RCCM conforme et à jour" />
      </Field>
      {error && !error.field("reason") && <Alert>{Object.values(error.errors).flat()[0] ?? error.message}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => verify("verified")} loading={busy === "verified"}>Vérifier l&apos;entreprise</Button>
        <Button variant="danger" onClick={() => verify("rejected")} loading={busy === "rejected"}>Rejeter</Button>
        {c.verification_status === "verified" && <Button variant="secondary" onClick={() => verify("suspended")} loading={busy === "suspended"}>Suspendre</Button>}
      </div>

      {can(user, "companies.exception") && c.verification_status !== "verified" && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200">
          <span className="flex-1">
            <span className="font-semibold">Dérogation de publication : </span>
            {c.can_publish_unverified ? "active — l'entreprise peut publier sans être vérifiée." : "inactive."}
          </span>
          <Button
            size="sm"
            variant="secondary"
            loading={busy === "exception"}
            onClick={() =>
              run(
                "exception",
                () => api(`/admin/companies/${id}/publishing-exception`, { method: "PATCH", body: { enabled: !c.can_publish_unverified, reason } }),
                reload,
              )
            }
          >
            {c.can_publish_unverified ? "Retirer la dérogation" : "Accorder une dérogation"}
          </Button>
        </div>
      )}
    </div>
  );
}
