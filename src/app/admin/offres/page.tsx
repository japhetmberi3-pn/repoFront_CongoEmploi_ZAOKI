"use client";

import { RichText } from "@/components/rich-text";
import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { Check, ExternalLink, ShieldCheck, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { JobOffer, Paginated } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Alert, Button, Card, EmptyState, Field, PageHeader, Skeleton, StatusBadge, Textarea } from "@/components/ui";

const TABS = [
  { key: "pending", label: "À modérer" },
  { key: "published", label: "Publiées" },
  { key: "rejected", label: "Rejetées" },
  { key: "suspended", label: "Suspendues" },
];

export default function ModerationPage() {
  const [status, setStatus] = useState("pending");
  const { data, loading, error, reload } = useApi<Paginated<JobOffer>>("/admin/jobs", { status });
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <PageHeader title="Modération des offres" subtitle="Vérifiez le contenu avant publication." />
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-black/[0.04] p-1">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => { setStatus(t.key); setOpen(null); }} className={clsx("shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition", status === t.key ? "bg-white shadow-sm" : "text-ink/55 hover:text-ink")}>
            {t.label}
          </button>
        ))}
      </div>
      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading ? (
        <Skeleton className="h-72" />
      ) : !data?.data.length ? (
        <EmptyState icon={<ShieldCheck className="size-6" />} title="Rien à traiter">La file de modération est vide.</EmptyState>
      ) : (
        <div className="space-y-3">
          {data.data.map((j) => (
            <Card key={j.id} className="p-5">
              <div className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{j.title}</p>
                  <p className="text-sm text-ink/55">{j.company?.public_name} {j.company?.is_verified ? "✓" : "(non vérifiée)"} · {j.type_label} · {j.city?.name ?? "—"} · créée le {formatDate(j.created_at)}</p>
                </div>
                <StatusBadge status={j.status} label={j.status_label} />
                <Button size="sm" variant="secondary" onClick={() => setOpen(open === j.id ? null : j.id)}>{open === j.id ? "Fermer" : "Examiner"}</Button>
              </div>
              {open === j.id && <ModerationPanel job={j} onDone={() => { setOpen(null); reload(); }} />}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

function ModerationPanel({ job, onDone }: { job: JobOffer; onDone: () => void }) {
  const detail = useApi<{ data: JobOffer }>(`/admin/jobs/${job.id}`);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const moderate = async (status: string) => {
    setBusy(status);
    setError(null);
    try {
      await api(`/admin/jobs/${job.id}/moderation`, { method: "PATCH", body: { status, reason: reason || null } });
      onDone();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const j = detail.data?.data ?? job;

  return (
    <div className="mt-5 border-t border-black/[0.06] pt-5">
      {j.summary && <p className="mb-3 text-sm font-medium text-ink/80">{j.summary}</p>}
      <RichText text={j.description} className="max-h-80 overflow-auto rounded-xl bg-paper p-4 text-sm" />
      {j.status === "published" && (
        <Link href={`/offres/${j.slug}`} target="_blank" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
          Voir en ligne <ExternalLink className="size-3.5" />
        </Link>
      )}
      <Field label="Motif (obligatoire pour rejeter ou suspendre)" className="mt-4" error={error?.field("reason")}>
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. : informations de contact dans la description, salaire irréaliste…" />
      </Field>
      {error && !error.field("reason") && <div className="mt-3"><Alert>{Object.values(error.errors).flat()[0] ?? error.message}</Alert></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        {j.status !== "published" && (
          <Button onClick={() => moderate("published")} loading={busy === "published"}><Check className="size-4" /> Publier</Button>
        )}
        {j.status === "pending" && (
          <Button variant="danger" onClick={() => moderate("rejected")} loading={busy === "rejected"}><X className="size-4" /> Rejeter</Button>
        )}
        {j.status === "published" && (
          <Button variant="danger" onClick={() => moderate("suspended")} loading={busy === "suspended"}>Suspendre</Button>
        )}
      </div>
    </div>
  );
}
