"use client";

import Link from "next/link";
import { use, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, CalendarDays, Check, ExternalLink, MapPin, Phone, Video } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Application, Interview } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Alert, Avatar, Button, Card, Field, Skeleton, StatusBadge, Textarea } from "@/components/ui";

const PIPELINE = [
  { key: "received", label: "Reçue" },
  { key: "reviewing", label: "En revue" },
  { key: "shortlisted", label: "Présélection" },
  { key: "interview", label: "Entretien" },
  { key: "accepted", label: "Décision" },
];

export default function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, loading, error, reload } = useApi<{ data: Application }>(`/candidate/applications/${id}`);
  const [withdrawing, setWithdrawing] = useState(false);

  if (loading) return <Skeleton className="h-96" />;
  if (error || !data) return <Alert>{error?.message ?? "Candidature introuvable."}</Alert>;

  const app = data.data;
  const job = app.job_offer;
  const reached = app.status === "rejected" || app.status === "withdrawn"
    ? (app.history ?? []).map((h) => h.from).filter(Boolean)
    : null;
  const currentIdx = PIPELINE.findIndex((s) => s.key === app.status);

  const withdraw = async () => {
    if (!confirm("Retirer cette candidature ? Cette action est définitive.")) return;
    setWithdrawing(true);
    try {
      await api(`/candidate/applications/${app.id}/withdraw`, { method: "POST", body: {} });
      reload();
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <>
      <Link href="/candidat/candidatures" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-ink">
        <ArrowLeft className="size-4" /> Mes candidatures
      </Link>

      <Card className="mt-4 p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={job?.company?.public_name ?? "?"} className="size-14 text-lg" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-semibold">{job?.title}</h1>
            <p className="text-ink/60">
              {job?.company?.public_name} {job?.city && `· ${job.city.name}`}
            </p>
            <p className="mt-1 text-sm text-ink/45">Envoyée le {formatDate(app.created_at)}</p>
          </div>
          <StatusBadge status={app.status} label={app.status_label} />
        </div>

        {/* Progression */}
        <ol className="mt-8 grid grid-cols-5 gap-2">
          {PIPELINE.map((step, i) => {
            const done = reached ? reached.includes(step.key) : i <= currentIdx;
            const current = !reached && i === currentIdx;
            return (
              <li key={step.key} className="text-center">
                <div className={clsx("h-1.5 rounded-full", done ? "bg-brand-600" : "bg-black/[0.08]")} />
                <p className={clsx("mt-2 text-xs font-semibold", current ? "text-brand-800" : done ? "text-ink/70" : "text-ink/35")}>
                  {step.label}
                </p>
              </li>
            );
          })}
        </ol>
        {app.status === "rejected" && (
          <div className="mt-6">
            <Alert tone="amber">
              Cette candidature n&apos;a pas été retenue. Ne vous découragez pas, d&apos;autres offres vous attendent !
            </Alert>
          </div>
        )}
        {app.status === "accepted" && <div className="mt-6"><Alert tone="green">Félicitations ! Votre candidature a été retenue. 🎉</Alert></div>}

        {job && (
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href={`/offres/${job.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
              Voir l&apos;offre <ExternalLink className="size-3.5" />
            </Link>
          </div>
        )}
      </Card>

      {(app.interviews?.length ?? 0) > 0 && (
        <section className="mt-6 space-y-4">
          <h2 className="text-lg font-semibold">Entretiens</h2>
          {app.interviews!.map((iv) => (
            <InterviewCard key={iv.id} interview={iv} onChange={reload} />
          ))}
        </section>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-semibold">Historique</h2>
          <ol className="mt-4 space-y-4 border-l-2 border-black/[0.06] pl-5">
            {(app.history ?? []).map((h, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[27px] top-1 grid size-3.5 place-items-center rounded-full bg-brand-600 ring-4 ring-white" />
                <p className="text-sm font-semibold">{h.to_label}</p>
                <p className="text-xs text-ink/50">{formatDateTime(h.date)}</p>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="p-6">
          <h2 className="font-semibold">Ma candidature</h2>
          <p className="mt-3 text-sm text-ink/50">CV joint</p>
          <p className="text-sm font-medium">{app.resume ? app.resume.title || app.resume.original_name : "Aucun"}</p>
          <p className="mt-3 text-sm text-ink/50">Message</p>
          <p className="whitespace-pre-line text-sm">{app.cover_message || "—"}</p>
          {!app.is_final && (
            <Button variant="secondary" size="sm" className="mt-6 text-clay-600" onClick={withdraw} loading={withdrawing}>
              Retirer ma candidature
            </Button>
          )}
        </Card>
      </div>
    </>
  );
}

const isFuture = (d: string) => new Date(d).getTime() > Date.now();

function InterviewCard({ interview: iv, onChange }: { interview: Interview; onChange: () => void }) {
  const [mode, setMode] = useState<"idle" | "reschedule" | "decline">("idle");
  // Réponse possible tant que l'entretien n'est pas passé ; un entretien confirmé peut encore être décliné
  const canRespond = ["proposed", "reschedule_requested", "confirmed"].includes(iv.status) && isFuture(iv.scheduled_at);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const Icon = iv.mode === "video" ? Video : iv.mode === "phone" ? Phone : MapPin;

  const respond = async (response: "confirmed" | "reschedule_requested" | "declined") => {
    setBusy(true);
    setError(null);
    try {
      await api(`/candidate/interviews/${iv.id}/respond`, { method: "POST", body: { response, comment: comment || null } });
      setMode("idle");
      setComment("");
      onChange();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 bg-violet-50/60 p-5">
        <div className="grid size-12 place-items-center rounded-xl bg-violet-600 text-white">
          <CalendarDays className="size-6" />
        </div>
        <div className="flex-1">
          <p className="font-semibold">{formatDateTime(iv.scheduled_at)}</p>
          <p className="flex items-center gap-1.5 text-sm text-ink/60">
            <Icon className="size-4" /> {iv.mode_label}
            {iv.duration_minutes && ` · ${iv.duration_minutes} min`}
          </p>
        </div>
        <StatusBadge status={iv.status} label={iv.status_label} />
      </div>
      <div className="space-y-3 p-5 text-sm">
        {iv.location && <p><span className="text-ink/50">Lieu :</span> {iv.location}</p>}
        {iv.phone && <p><span className="text-ink/50">Téléphone :</span> {iv.phone}</p>}
        {iv.meeting_url && (
          <p>
            <a href={iv.meeting_url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
              Rejoindre la visioconférence
            </a>
          </p>
        )}
        {iv.instructions && <p className="whitespace-pre-line text-ink/70">{iv.instructions}</p>}

        {iv.status === "cancelled" && iv.cancellation_reason && (
          <p className="rounded-xl bg-red-50 p-3 text-red-800"><span className="font-semibold">Motif de l&apos;annulation :</span> {iv.cancellation_reason}</p>
        )}
        {iv.candidate_comment && ["reschedule_requested", "declined"].includes(iv.status) && (
          <p className="text-ink/60">Votre message : « {iv.candidate_comment} »</p>
        )}

        {canRespond && (
          <div className="border-t border-black/[0.06] pt-4">
            {iv.status === "proposed" && (
              <p className="mb-3 text-xs text-amber-800">
                Merci de répondre avant le {formatDateTime(iv.scheduled_at)} : sans réponse, l&apos;entretien sera annulé automatiquement.
              </p>
            )}
            {error && <div className="mb-3"><Alert>{error.field("comment") ?? error.field("response") ?? error.message}</Alert></div>}
            {mode !== "idle" ? (
              <div className="space-y-3">
                <Field label={mode === "reschedule" ? "Vos disponibilités (obligatoire)" : "Motif (obligatoire)"}>
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={mode === "reschedule" ? "Ex. : disponible mardi ou jeudi après 14 h" : "Ex. : j'ai accepté un autre poste / empêchement de dernière minute"}
                  />
                </Field>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={mode === "decline" ? "danger" : "primary"}
                    disabled={!comment.trim()}
                    onClick={() => respond(mode === "reschedule" ? "reschedule_requested" : "declined")}
                    loading={busy}
                  >
                    {mode === "reschedule" ? "Envoyer" : "Décliner l'entretien"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setMode("idle")}>Retour</Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {iv.status !== "confirmed" && (
                  <Button size="sm" onClick={() => respond("confirmed")} loading={busy}>
                    <Check className="size-4" /> Je confirme
                  </Button>
                )}
                {iv.status !== "confirmed" && (
                  <Button size="sm" variant="secondary" onClick={() => setMode("reschedule")}>Proposer un autre créneau</Button>
                )}
                <Button size="sm" variant="ghost" className="text-clay-600" onClick={() => setMode("decline")}>
                  {iv.status === "confirmed" ? "Je ne pourrai pas venir" : "Décliner"}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
