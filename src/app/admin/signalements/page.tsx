"use client";

import Link from "next/link";
import { useState } from "react";
import { Flag } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { Paginated, Report } from "@/lib/types";
import { REPORTABLE_LABELS, REPORT_STATUS_LABELS, SANCTION_LABELS, formatDateTime, timeAgo } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Alert, Badge, Button, Card, EmptyState, Field, PageHeader, Pager, Select, Skeleton, StatusBadge, Tabs, Textarea } from "@/components/ui";

const STATUS_TABS = [
  { value: "new", label: "Nouveaux" },
  { value: "in_progress", label: "En cours" },
  { value: "resolved", label: "Résolus" },
  { value: "rejected", label: "Rejetés" },
  { value: "", label: "Tous" },
];

/** Lien vers l'espace de modération correspondant à l'objet signalé. */
function reportableHref(r: Report): string | null {
  if (r.reportable_type === "company") return "/admin/entreprises";
  if (r.reportable_type === "job_offer") return "/admin/offres";
  if (r.reportable_type === "user") return `/admin/utilisateurs?id=${r.reportable_id}`;
  return null;
}

export default function ReportsPage() {
  const [status, setStatus] = useState("new");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const { data, loading, error, reload } = useApi<Paginated<Report>>("/admin/reports", {
    status: status || undefined,
    reportable_type: type || undefined,
    page,
  });

  return (
    <>
      <PageHeader title="Signalements" subtitle="Contenus et comptes signalés par les utilisateurs." />
      <div className="mb-5 flex flex-wrap gap-3">
        <Tabs value={status} options={STATUS_TABS} onChange={(v) => { setStatus(v); setPage(1); setOpen(null); }} />
        <Select className="w-48" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
          <option value="">Tous les types</option>
          {Object.entries(REPORTABLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </div>

      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading && !data ? (
        <Skeleton className="h-72" />
      ) : !data?.data.length ? (
        <EmptyState icon={<Flag className="size-6" />} title="Aucun signalement" />
      ) : (
        <>
          <div className="space-y-3">
            {data.data.map((r) => (
              <Card key={r.id} className="p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge>{REPORTABLE_LABELS[r.reportable_type] ?? r.reportable_type}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{r.reportable?.label ?? `#${r.reportable_id}`}</p>
                    <p className="text-sm text-ink/55">
                      {r.category_label} · par {r.reporter?.name ?? "—"} · {timeAgo(r.created_at)}
                      {r.assignee && ` · suivi par ${r.assignee.name}`}
                    </p>
                  </div>
                  <StatusBadge status={r.status} label={r.status_label} />
                  <Button size="sm" variant="secondary" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? "Fermer" : "Traiter"}</Button>
                </div>
                {open === r.id && <ReportPanel id={r.id} onDone={reload} />}
              </Card>
            ))}
          </div>
          <Pager page={data.meta.current_page} lastPage={data.meta.last_page} onPage={setPage} />
        </>
      )}
    </>
  );
}

function ReportPanel({ id, onDone }: { id: number; onDone: () => void }) {
  const { data, loading, reload } = useApi<{ data: Report }>(`/admin/reports/${id}`);
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [sanction, setSanction] = useState("none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  if (loading || !data) return <Skeleton className="mt-5 h-40" />;
  const r = data.data;
  const href = reportableHref(r);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/admin/reports/${id}`, { method: "PATCH", body: { status, note: note || null, sanction: status === "resolved" ? sanction : "none" } });
      setNote("");
      setStatus("");
      setSanction("none");
      await reload();
      onDone();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 space-y-5 border-t border-black/[0.06] pt-5 text-sm">
      <div className="rounded-xl bg-paper p-4">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink/50">Description</p>
        <p className="whitespace-pre-line">{r.description}</p>
      </div>
      {href && (
        <Link href={href} className="inline-block font-semibold text-brand-700 hover:underline">
          Ouvrir l&apos;espace de modération ({REPORTABLE_LABELS[r.reportable_type]}) →
        </Link>
      )}
      {r.resolution && <Alert tone="green"><strong>Décision :</strong> {r.resolution}</Alert>}

      {r.actions && r.actions.length > 0 && (
        <ol className="space-y-2 border-l-2 border-black/[0.06] pl-4">
          {r.actions.map((a) => (
            <li key={a.id}>
              <span className="font-semibold">{a.to_status ? REPORT_STATUS_LABELS[a.to_status] ?? a.to_status : a.action}</span>
              <span className="text-ink/45"> · {a.actor?.name ?? "—"} · {formatDateTime(a.created_at)}</span>
              {a.note && <p className="text-ink/65">{a.note}</p>}
            </li>
          ))}
        </ol>
      )}

      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[200px_1fr]">
        <Field label="Nouveau statut" error={error?.field("status")}>
          <Select required value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Choisir…</option>
            {Object.entries(REPORT_STATUS_LABELS).filter(([v]) => v !== r.status).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </Field>
        <Field label={status === "resolved" || status === "rejected" ? "Décision / motif (obligatoire)" : "Note (facultative)"} error={error?.field("note")}>
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {status === "resolved" && (
          <Field label="Sanction appliquée" className="sm:col-span-2" error={error?.field("sanction")} hint="Appliquée immédiatement et tracée dans le journal d'audit ; l'auteur du signalement est informé de l'issue.">
            <Select value={sanction} onChange={(e) => setSanction(e.target.value)}>
              {Object.entries(SANCTION_LABELS)
                .filter(([v]) => v === "none" || (r.reportable_type === "job_offer" ? v.includes("job_offer") || v === "suspend_company" : r.reportable_type === "company" ? v === "suspend_company" : v === "suspend_user"))
                .map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
        )}
        {error && !error.field("note") && !error.field("status") && !error.field("sanction") && <div className="sm:col-span-2"><Alert>{errorMessage(error)}</Alert></div>}
        <div className="sm:col-span-2"><Button type="submit" loading={busy}>Enregistrer</Button></div>
      </form>
    </div>
  );
}
