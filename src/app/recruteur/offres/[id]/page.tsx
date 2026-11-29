"use client";

import { RichText } from "@/components/rich-text";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, use, useState } from "react";
import { ArrowLeft, Eye, Lock, Pencil, Send, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import type { JobOffer } from "@/lib/types";
import { formatDate, formatDateTime, formatSalary, JOB_STATUS_LABELS } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { daysUntil, draftPurgeDate, expiringSoon, inDays } from "@/lib/automation";
import { useAuth } from "@/components/auth-provider";
import { JobForm } from "@/components/job-form";
import { ShareButtons } from "@/components/share-buttons";
import { Alert, Button, ButtonLink, Card, Skeleton, StatusBadge } from "@/components/ui";

const EDITABLE = ["draft", "rejected", "expired", "suspended"];

type History = { id: number; from_status: string | null; to_status: string; reason: string | null; created_at: string };

function JobManage({ id }: { id: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { data, loading, error, reload, setData } = useApi<{ data: JobOffer & { history?: History[] } }>(`/recruiter/jobs/${id}`);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !data) return <Skeleton className="h-96" />;
  if (error || !data) return <Alert>{error?.message ?? "Offre introuvable."}</Alert>;
  const job = data.data;

  const act = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    setActionError(null);
    try {
      await fn();
      await reload();
    } catch (e) {
      const err = e as ApiError;
      setActionError(Object.values(err.errors).flat()[0] ?? err.message);
    } finally {
      setBusy(null);
    }
  };

  if (editing) {
    return (
      <>
        <button onClick={() => setEditing(false)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-ink">
          <ArrowLeft className="size-4" /> Annuler la modification
        </button>
        <JobForm
          companies={user?.companies ?? []}
          initial={job}
          onSaved={(j) => {
            setData({ data: { ...job, ...j } });
            setEditing(false);
          }}
        />
      </>
    );
  }

  const salary = formatSalary(job.salary);

  return (
    <>
      <Link href="/recruteur/offres" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-ink">
        <ArrowLeft className="size-4" /> Mes offres
      </Link>

      {params.get("cree") && job.status === "draft" && (
        <div className="mt-4"><Alert tone="green">Brouillon enregistré. Relisez-le puis soumettez-le à la modération.</Alert></div>
      )}
      {job.status === "rejected" && job.moderation_reason && (
        <div className="mt-4"><Alert>Motif du rejet : {job.moderation_reason}</Alert></div>
      )}
      {job.status === "pending" && (
        <div className="mt-4"><Alert tone="amber">Votre offre est en cours de modération. Vous serez notifié dès sa publication.</Alert></div>
      )}
      {expiringSoon(job) !== null && (
        <div className="mt-4">
          <Alert tone="amber">
            Cette offre expire {inDays(expiringSoon(job)!)} ({formatDate(job.expires_at)}). Si le poste est toujours ouvert, pensez à la republier
            après son expiration ; sinon, clôturez-la.
          </Alert>
        </div>
      )}
      {job.status === "expired" && (
        <div className="mt-4"><Alert tone="amber">Cette offre a expiré. Vous pouvez la modifier puis la soumettre à nouveau pour la republier.</Alert></div>
      )}
      {(() => {
        const purge = draftPurgeDate(job);
        if (!purge) return null;
        const left = daysUntil(purge.toISOString()) ?? 0;
        return (
          <div className="mt-4">
            <Alert tone={left <= 60 ? "amber" : "green"}>
              Brouillon non soumis : sans modification, il sera supprimé automatiquement le {formatDate(purge.toISOString())} ({inDays(left)}).
            </Alert>
          </div>
        );
      })()}
      {actionError && (
        <div className="mt-4">
          <Alert>
            {actionError}
            {/formule|quota/i.test(actionError) && (
              <> <Link href="/recruteur/abonnement" className="font-semibold underline">Choisir ou changer de formule</Link></>
            )}
          </Alert>
        </div>
      )}

      <Card className="mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <StatusBadge status={job.status} label={job.status_label} />
            <h1 className="mt-3 font-display text-3xl font-semibold">{job.title}</h1>
            <p className="mt-1 text-ink/60">
              {job.company?.public_name} · {job.type_label}
              {job.contract_type_label && ` · ${job.contract_type_label}`}
              {job.city && ` · ${job.city.name}`}
            </p>
            {salary && <p className="mt-1 text-sm font-semibold text-brand-800">{salary}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {EDITABLE.includes(job.status ?? "") && (
              <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-4" /> Modifier</Button>
            )}
            {["draft", "rejected", "expired"].includes(job.status ?? "") && (
              <Button loading={busy === "submit"} onClick={() => act("submit", () => api(`/recruiter/jobs/${job.id}/submit`, { method: "POST" }))}>
                <Send className="size-4" /> Soumettre
              </Button>
            )}
            {job.status === "published" && (
              <ButtonLink href={`/offres/${job.slug}`} variant="secondary"><Eye className="size-4" /> Voir en ligne</ButtonLink>
            )}
            {["published", "draft", "suspended", "expired"].includes(job.status ?? "") && (
              <Button
                variant="secondary"
                loading={busy === "close"}
                onClick={() => confirm("Clôturer cette offre ? Elle n'acceptera plus de candidatures.") && act("close", () => api(`/recruiter/jobs/${job.id}/close`, { method: "POST", body: {} }))}
              >
                <Lock className="size-4" /> Clôturer
              </Button>
            )}
            {job.status === "draft" && (
              <Button
                variant="ghost"
                className="text-clay-600"
                loading={busy === "delete"}
                onClick={async () => {
                  if (!confirm("Supprimer définitivement ce brouillon ?")) return;
                  setBusy("delete");
                  try {
                    await api(`/recruiter/jobs/${job.id}`, { method: "DELETE" });
                    router.push("/recruteur/offres");
                  } catch (e) {
                    setActionError((e as ApiError).message);
                    setBusy(null);
                  }
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Vues", job.views_count ?? 0],
            ["Candidatures", job.applications_count ?? 0],
            ["Publiée le", formatDate(job.published_at)],
            ["Expire le", formatDate(job.expires_at)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-paper p-3.5 ring-1 ring-black/[0.05]">
              <p className="text-xs text-ink/50">{k}</p>
              <p className="font-semibold">{v}</p>
            </div>
          ))}
        </div>

        <ButtonLink href={`/recruteur/offres/${job.id}/candidatures`} className="mt-6" size="lg">
          <Users className="size-4" /> Gérer les candidatures ({job.applications_count ?? 0})
        </ButtonLink>
      </Card>

      {job.status === "published" && (
        <Card className="mt-6 p-6">
          <ShareButtons
            path={`/offres/${job.slug}`}
            text={`Nous recrutons : ${job.title}${job.city ? ` à ${job.city.name}` : ""}. Postulez sur ZAOKI`}
            title="Diffusez votre offre (groupes WhatsApp, réseaux…)"
            className="max-w-md"
          />
        </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card className="p-6">
          <h2 className="mb-3 font-semibold">Description</h2>
          <RichText text={job.description} className="text-sm" />
        </Card>
        {job.history && job.history.length > 0 && (
          <Card className="p-6 lg:self-start">
            <h2 className="mb-4 font-semibold">Historique</h2>
            <ol className="space-y-4 border-l-2 border-black/[0.06] pl-5">
              {job.history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[27px] top-1 size-3.5 rounded-full bg-brand-600 ring-4 ring-white" />
                  <StatusBadge status={h.to_status} label={JOB_STATUS_LABELS[h.to_status] ?? h.to_status} />
                  <p className="mt-1 text-xs text-ink/50">{formatDateTime(h.created_at)}</p>
                  {h.reason && <p className="mt-1 text-sm text-ink/70">{h.reason}</p>}
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    </>
  );
}

export default function RecruiterJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <JobManage id={id} />
    </Suspense>
  );
}
