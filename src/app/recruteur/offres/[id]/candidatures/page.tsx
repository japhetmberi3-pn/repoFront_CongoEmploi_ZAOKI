"use client";

import Link from "next/link";
import { use, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, CalendarPlus, Download, Mail, MapPin, Phone, Users } from "lucide-react";
import { api, ApiError, downloadFile } from "@/lib/api";
import type { Application, Interview, JobOffer, Paginated } from "@/lib/types";
import { APPLICATION_STATUS_LABELS, AVAILABILITY_LABELS, EDUCATION_LABELS, formatDate, formatDateTime, timeAgo } from "@/lib/format";
import { useApi, useReferences } from "@/lib/use-api";
import { WhatsAppIcon } from "@/components/brand-icons";
import { Alert, Avatar, Button, Card, EmptyState, Field, Input, Pager, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui";

const FILTERS = ["", "received", "reviewing", "shortlisted", "interview", "accepted", "rejected"];

export default function JobApplicationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "status" | "name">("newest");
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [interview, setInterview] = useState("");
  const [page, setPage] = useState(1);
  const job = useApi<{ data: JobOffer }>(`/recruiter/jobs/${id}`);
  // Filtres et tri appliqués par l'API sur l'ensemble des candidatures de l'offre
  const list = useApi<Paginated<Application> & { meta: { counts_by_status?: Record<string, number> } }>(`/recruiter/jobs/${id}/applications`, {
    status: status || undefined,
    q: q || undefined,
    sort,
    has_interview: interview || undefined,
    page,
  });
  const [selected, setSelected] = useState<number | null>(null);
  const apps = list.data?.data ?? [];
  const counts = list.data?.meta.counts_by_status ?? {};
  const totalAll = Object.values(counts).reduce((a, b) => a + b, 0);
  const reset = () => { setPage(1); setSelected(null); };

  return (
    <>
      <Link href={`/recruteur/offres/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-ink">
        <ArrowLeft className="size-4" /> Retour à l&apos;offre
      </Link>
      <h1 className="mt-3 font-display text-3xl font-semibold">Candidatures</h1>
      <p className="mt-1 text-ink/60">{job.data?.data.title}</p>

      <div className="mt-6 flex gap-1 overflow-x-auto rounded-xl bg-black/[0.04] p-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => { setStatus(f); reset(); }}
            className={clsx("shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition", status === f ? "bg-white shadow-sm" : "text-ink/55 hover:text-ink")}
          >
            {f ? APPLICATION_STATUS_LABELS[f] : "Toutes"}
            <span className="ml-1.5 text-xs font-normal text-ink/45 tabular-nums">{f ? counts[f] ?? 0 : totalAll}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[360px_1fr]">
        <div className="space-y-2">
          <form onSubmit={(e) => { e.preventDefault(); setQ(search.trim()); reset(); }} className="flex gap-2">
            <Input className="h-10" placeholder="Nom du candidat…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Rechercher un candidat" />
            <Button type="submit" size="sm" variant="secondary" className="h-10">OK</Button>
          </form>
          <div className="flex gap-2">
            <Select className="h-10" value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); reset(); }} aria-label="Trier">
              <option value="newest">Plus récentes</option>
              <option value="oldest">Plus anciennes</option>
              <option value="status">Par étape</option>
              <option value="name">Par nom</option>
            </Select>
            <Select className="h-10" value={interview} onChange={(e) => { setInterview(e.target.value); reset(); }} aria-label="Entretien">
              <option value="">Entretien : tous</option>
              <option value="1">Avec entretien</option>
              <option value="0">Sans entretien</option>
            </Select>
          </div>
          {list.loading ? (
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)
          ) : apps.length === 0 ? (
            <EmptyState icon={<Users className="size-6" />} title="Aucune candidature" />
          ) : (
            apps.map((a) => {
              const name = `${a.candidate?.first_name ?? ""} ${a.candidate?.last_name ?? ""}`.trim() || "Candidat";
              return (
                <button
                  key={a.id}
                  onClick={() => setSelected(a.id)}
                  className={clsx(
                    "flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left ring-1 transition",
                    selected === a.id ? "ring-2 ring-brand-600" : "ring-black/[0.06] hover:ring-black/15",
                  )}
                >
                  <Avatar name={name} className="size-10 text-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{name}</p>
                    <p className="truncate text-xs text-ink/50">{a.candidate?.headline ?? "—"} · {timeAgo(a.created_at)}</p>
                  </div>
                  <StatusBadge status={a.status} label={a.status_label} />
                </button>
              );
            })
          )}
          {list.data && <Pager page={list.data.meta.current_page} lastPage={list.data.meta.last_page} onPage={(p) => { setPage(p); setSelected(null); }} />}
        </div>

        <div>
          {selected ? (
            <ApplicationPanel key={selected} id={selected} onChange={list.reload} />
          ) : (
            <div className="hidden h-full min-h-64 place-items-center rounded-2xl border border-dashed border-black/10 text-sm text-ink/45 xl:grid">
              Sélectionnez une candidature pour l&apos;examiner
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function ApplicationPanel({ id, onChange }: { id: number; onChange: () => void }) {
  const { data, loading, reload } = useApi<{ data: Application }>(`/recruiter/applications/${id}`);
  const [next, setNext] = useState("");
  const [note, setNote] = useState("");
  const [visible, setVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [showInterview, setShowInterview] = useState(false);

  if (loading || !data) return <Skeleton className="h-[500px]" />;
  const app = data.data;
  const c = app.candidate;
  const name = `${c?.first_name ?? ""} ${c?.last_name ?? ""}`.trim();

  const updateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!next) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/recruiter/applications/${app.id}/status`, {
        method: "PATCH",
        body: { status: next, note: note || null, visible_to_candidate: visible },
      });
      setNext("");
      setNote("");
      await reload();
      onChange();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={name || "?"} className="size-14 text-lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold">{name}</h2>
            {c?.headline && <p className="text-ink/60">{c.headline}</p>}
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/60">
              {c?.city && <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {c.city.name}</span>}
              {c?.email && <a href={`mailto:${c.email}`} className="flex items-center gap-1 hover:text-brand-800"><Mail className="size-3.5" /> {c.email}</a>}
              {c?.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1 hover:text-brand-800"><Phone className="size-3.5" /> {c.phone}</a>}
              {c?.whatsapp_link && <a href={`${c.whatsapp_link}?text=${encodeURIComponent(`Bonjour ${c.first_name}, je vous contacte via ZAOKI au sujet de ${app.job_offer?.title ?? "votre candidature"}.`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-brand-800"><WhatsAppIcon className="size-3.5 text-whatsapp-dark" /> WhatsApp</a>}
            </div>
          </div>
          <StatusBadge status={app.status} label={app.status_label} />
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl bg-paper p-3"><p className="text-xs text-ink/50">Études</p><p className="font-semibold">{c?.education_level ? EDUCATION_LABELS[c.education_level] : "—"}</p></div>
          <div className="rounded-xl bg-paper p-3"><p className="text-xs text-ink/50">Expérience</p><p className="font-semibold">{c?.years_of_experience != null ? `${c.years_of_experience} an(s)` : "—"}</p></div>
          <div className="rounded-xl bg-paper p-3"><p className="text-xs text-ink/50">Disponibilité</p><p className="font-semibold">{c?.availability ? AVAILABILITY_LABELS[c.availability] : "—"}</p></div>
        </div>

        {c?.skills && c.skills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {c.skills.map((s) => <span key={s.id} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-800">{s.name}</span>)}
          </div>
        )}

        {c?.bio && <p className="mt-4 whitespace-pre-line text-sm text-ink/70">{c.bio}</p>}

        {app.cover_message && (
          <div className="mt-5 rounded-xl border-l-4 border-sun-500 bg-sun-300/20 p-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink/50">Message du candidat</p>
            <p className="whitespace-pre-line text-sm">{app.cover_message}</p>
          </div>
        )}

        {app.resume && (
          <Button
            variant="secondary"
            size="sm"
            className="mt-5"
            onClick={() => downloadFile(`/recruiter/applications/${app.id}/resume`, app.resume!.original_name)}
          >
            <Download className="size-4" /> Télécharger le CV ({app.resume.original_name})
          </Button>
        )}
      </Card>

      {!app.is_final && (app.allowed_transitions?.length ?? 0) > 0 && (
        <Card className="p-6">
          <h3 className="font-semibold">Faire avancer la candidature</h3>
          <form onSubmit={updateStatus} className="mt-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {app.allowed_transitions!.filter((s) => s !== "withdrawn").map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setNext(s)}
                  className={clsx(
                    "rounded-xl px-3.5 py-2 text-sm font-semibold ring-1 transition",
                    next === s
                      ? s === "rejected" ? "bg-clay-600 text-white ring-clay-600" : "bg-brand-700 text-white ring-brand-700"
                      : "bg-white ring-black/10 hover:ring-black/25",
                  )}
                >
                  {APPLICATION_STATUS_LABELS[s] ?? s}
                </button>
              ))}
            </div>
            {next && (
              <>
                <Field label="Note (facultative)" error={error?.field("note")}>
                  <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Commentaire interne ou message au candidat" />
                </Field>
                <label className="flex items-center gap-2 text-sm text-ink/70">
                  <input type="checkbox" className="size-4 accent-brand-700" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
                  Étape visible par le candidat
                </label>
                {error && !error.field("note") && <Alert>{Object.values(error.errors).flat()[0] ?? error.message}</Alert>}
                <Button type="submit" loading={busy}>Confirmer : {APPLICATION_STATUS_LABELS[next]}</Button>
              </>
            )}
          </form>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Entretiens</h3>
          {!app.is_final && (
            <Button size="sm" variant="secondary" onClick={() => setShowInterview((v) => !v)}>
              <CalendarPlus className="size-4" /> Planifier
            </Button>
          )}
        </div>
        {showInterview && <InterviewForm applicationId={app.id} onDone={() => { setShowInterview(false); reload(); onChange(); }} />}
        {(app.interviews?.length ?? 0) === 0 ? (
          <p className="mt-3 text-sm text-ink/50">Aucun entretien planifié.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {app.interviews!.map((iv) => (
              <InterviewItem key={iv.id} iv={iv} onChange={() => { reload(); onChange(); }} />
            ))}
          </ul>
        )}
      </Card>

      {app.history && app.history.length > 0 && (
        <Card className="p-6">
          <h3 className="mb-4 font-semibold">Historique</h3>
          <ol className="space-y-3 border-l-2 border-black/[0.06] pl-5">
            {app.history.map((h, i) => (
              <li key={i} className="relative text-sm">
                <span className="absolute -left-[27px] top-1 size-3.5 rounded-full bg-brand-600 ring-4 ring-white" />
                <span className="font-semibold">{h.to_label}</span> <span className="text-ink/45">· {formatDate(h.date)}</span>
                {h.note && <p className="text-ink/65">{h.note}</p>}
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}

/** Datetime ISO → valeur d'un <input type="datetime-local"> (heure locale). */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function InterviewItem({ iv, onChange }: { iv: Interview; onChange: () => void }) {
  const [mode, setMode] = useState<"view" | "reschedule">("view");
  const [when, setWhen] = useState(() => toLocalInput(iv.scheduled_at));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  // Modifiable tant que l'entretien est ouvert (proposé, confirmé ou nouveau créneau demandé)
  const open = ["proposed", "confirmed", "reschedule_requested"].includes(iv.status);

  const patch = async (key: string, body: Record<string, unknown>) => {
    setBusy(key);
    setError(null);
    try {
      await api(`/recruiter/interviews/${iv.id}`, { method: "PATCH", body });
      setMode("view");
      onChange();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(null);
    }
  };

  return (
    <li className="rounded-xl bg-paper p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-semibold">{formatDateTime(iv.scheduled_at)}</span>
        <span className="text-ink/60">{iv.mode_label}{iv.duration_minutes ? ` · ${iv.duration_minutes} min` : ""}</span>
        <StatusBadge status={iv.status} label={iv.status_label} />
        {open && mode === "view" && (
          <span className="ml-auto flex flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => setMode("reschedule")}>Reprogrammer</Button>
            <Button size="sm" variant="ghost" loading={busy === "completed"} onClick={() => patch("completed", { status: "completed" })}>Terminé</Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-clay-600"
              loading={busy === "cancelled"}
              onClick={() => {
                const reason = prompt("Motif de l'annulation (transmis au candidat) :");
                if (reason && reason.trim().length >= 5) patch("cancelled", { status: "cancelled", cancellation_reason: reason.trim() });
                else if (reason !== null) alert("Merci d'indiquer un motif d'au moins 5 caractères.");
              }}
            >
              Annuler
            </Button>
          </span>
        )}
      </div>
      {iv.candidate_comment && (
        <p className="mt-1 text-ink/60">
          {iv.status === "declined" ? "Motif du candidat" : iv.status === "reschedule_requested" ? "Disponibilités proposées" : "Commentaire"} : « {iv.candidate_comment} »
        </p>
      )}
      {iv.status === "cancelled" && iv.cancellation_reason && <p className="mt-1 text-ink/60">Motif de l&apos;annulation : {iv.cancellation_reason}</p>}
      {iv.status === "declined" && <p className="mt-1 text-xs text-ink/50">Le candidat a décliné : proposez un autre entretien si vous le souhaitez.</p>}
      {iv.status === "proposed" && (
        <p className="mt-1 text-xs text-ink/50">En attente de réponse — le candidat est relancé après 48 h ; sans réponse à la date prévue, l&apos;entretien est annulé automatiquement.</p>
      )}
      {iv.status === "cancelled" && !iv.responded_at && new Date(iv.scheduled_at) <= new Date() && (
        <p className="mt-1 text-xs text-ink/50">Annulé automatiquement faute de réponse. Vous pouvez proposer un nouveau créneau.</p>
      )}
      {mode === "reschedule" && (
        <form
          onSubmit={(e) => { e.preventDefault(); patch("reschedule", { scheduled_at: new Date(when).toISOString() }); }}
          className="mt-3 flex flex-wrap items-end gap-2"
        >
          <Field label="Nouvelle date" error={error?.field("scheduled_at")}>
            <Input type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} />
          </Field>
          <Button type="submit" size="sm" loading={busy === "reschedule"}>Envoyer</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setMode("view")}>Fermer</Button>
        </form>
      )}
      {error && !error.field("scheduled_at") && <div className="mt-2"><Alert>{Object.values(error.errors).flat()[0] ?? error.message}</Alert></div>}
    </li>
  );
}

function InterviewForm({ applicationId, onDone }: { applicationId: number; onDone: () => void }) {
  const refs = useReferences();
  const [f, setF] = useState({ scheduled_at: "", duration_minutes: "30", mode: "in_person", location: "", meeting_url: "", phone: "", instructions: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/recruiter/applications/${applicationId}/interviews`, {
        method: "POST",
        body: {
          scheduled_at: new Date(f.scheduled_at).toISOString(),
          duration_minutes: Number(f.duration_minutes),
          mode: f.mode,
          location: f.location || null,
          meeting_url: f.meeting_url || null,
          phone: f.phone || null,
          instructions: f.instructions || null,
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
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl bg-paper p-4 sm:grid-cols-2">
      <Field label="Date et heure" error={error?.field("scheduled_at")}>
        <Input type="datetime-local" required value={f.scheduled_at} onChange={(e) => set("scheduled_at", e.target.value)} />
      </Field>
      <Field label="Durée (min)" error={error?.field("duration_minutes")}>
        <Input type="number" min={10} max={480} value={f.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} />
      </Field>
      <Field label="Mode">
        <Select value={f.mode} onChange={(e) => set("mode", e.target.value)}>
          {refs?.interview_modes.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      {f.mode === "in_person" && (
        <Field label="Lieu" error={error?.field("location")}><Input required value={f.location} onChange={(e) => set("location", e.target.value)} /></Field>
      )}
      {f.mode === "video" && (
        <Field label="Lien de visio (https)" error={error?.field("meeting_url")}><Input type="url" required value={f.meeting_url} onChange={(e) => set("meeting_url", e.target.value)} /></Field>
      )}
      {f.mode === "phone" && (
        <Field label="Numéro à appeler" error={error?.field("phone")}><Input type="tel" required value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
      )}
      <Field label="Instructions" className="sm:col-span-2">
        <Textarea rows={3} value={f.instructions} onChange={(e) => set("instructions", e.target.value)} placeholder="Documents à apporter, personne à demander…" />
      </Field>
      {error && Object.keys(error.errors).length === 0 && <div className="sm:col-span-2"><Alert>{error.message}</Alert></div>}
      <div className="sm:col-span-2"><Button type="submit" loading={busy}>Envoyer l&apos;invitation</Button></div>
    </form>
  );
}
