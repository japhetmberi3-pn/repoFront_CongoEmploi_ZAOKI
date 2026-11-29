"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck, CheckCircle2, FileText, Send } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Application, JobOffer, Resume } from "@/lib/types";
import { useAuth } from "./auth-provider";
import { Alert, Button, ButtonLink, Card, Field, Select, Skeleton, Textarea } from "./ui";

export function ApplyPanel({ job }: { job: JobOffer }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <Card className="space-y-3 p-6">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-11 w-full" />
      </Card>
    );
  }

  if (!job.is_open) {
    return (
      <Card className="p-6">
        <h2 className="font-semibold">{job.is_full ? "Offre complète" : "Candidatures closes"}</h2>
        <p className="mt-1 text-sm text-ink/60">
          {job.is_full
            ? "Toutes les places de candidature ont été prises."
            : <>Cette offre n&apos;accepte plus de candidatures.</>}
        </p>
        <ButtonLink href="/offres" variant="secondary" className="mt-4 w-full">
          Voir d&apos;autres offres
        </ButtonLink>
      </Card>
    );
  }

  if (!user) {
    const next = encodeURIComponent(pathname);
    return (
      <Card className="overflow-hidden">
        <div className="bg-brand-800 p-6 text-white">
          <h2 className="font-display text-xl font-semibold">Intéressé·e par ce poste ?</h2>
          <p className="mt-1 text-sm text-white/70">Créez votre profil gratuit pour postuler et suivre votre candidature.</p>
        </div>
        <div className="space-y-2 p-6">
          <ButtonLink href={`/inscription?next=${next}`} variant="sun" className="w-full">
            Créer un compte candidat
          </ButtonLink>
          <ButtonLink href={`/connexion?next=${next}`} variant="secondary" className="w-full">
            J&apos;ai déjà un compte
          </ButtonLink>
        </div>
      </Card>
    );
  }

  if (!user.capabilities.is_candidate) {
    return (
      <Card className="p-6">
        <h2 className="font-semibold">Postuler</h2>
        <p className="mt-1 text-sm text-ink/60">Seuls les comptes candidats peuvent postuler à une offre.</p>
      </Card>
    );
  }

  return <CandidateApply job={job} />;
}

function CandidateApply({ job }: { job: JobOffer }) {
  const [resumes, setResumes] = useState<Resume[] | null>(null);
  const [resumeId, setResumeId] = useState<string>("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<Application | null>(null);
  const [full, setFull] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ data: Resume[] }>("/candidate/resumes")
      .then(({ data }) => {
        setResumes(data);
        const def = data.find((r) => r.is_default) ?? data[0];
        if (def) setResumeId(String(def.id));
      })
      .catch(() => setResumes([]));
  }, []);

  const apply = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const { data } = await api<{ data: Application }>("/candidate/applications", {
        method: "POST",
        body: { job_offer_id: job.id, resume_id: resumeId ? Number(resumeId) : null, cover_message: message || null },
      });
      setDone(data);
    } catch (err) {
      // 409 : un autre candidat a obtenu la dernière place au même moment
      if ((err as ApiError).status === 409) setFull(true);
      setError(err as ApiError);
    } finally {
      setSending(false);
    }
  };

  const toggleSave = async () => {
    setSaving(true);
    try {
      await api(`/candidate/saved-jobs/${job.id}`, { method: saved ? "DELETE" : "POST" });
      setSaved(!saved);
    } finally {
      setSaving(false);
    }
  };

  if (full) {
    return (
      <Card className="p-6">
        <h2 className="font-semibold">Offre complète</h2>
        <p className="mt-1 text-sm text-ink/60">
          Désolé, la dernière place vient d&apos;être prise par un autre candidat. Votre candidature n&apos;a pas été envoyée.
        </p>
        <ButtonLink href="/offres" variant="secondary" className="mt-4 w-full">
          Voir d&apos;autres offres
        </ButtonLink>
      </Card>
    );
  }

  if (done) {
    return (
      <Card className="p-6 text-center">
        <CheckCircle2 className="mx-auto size-12 text-brand-600" />
        <h2 className="mt-3 font-display text-xl font-semibold">Candidature envoyée !</h2>
        <p className="mt-1 text-sm text-ink/60">Vous serez notifié·e à chaque évolution de son statut.</p>
        <ButtonLink href={`/candidat/candidatures/${done.id}`} className="mt-5 w-full">
          Suivre ma candidature
        </ButtonLink>
      </Card>
    );
  }

  const fieldErrors = error ? Object.values(error.errors).flat() : [];

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">Postuler</h2>
        <Button variant="ghost" size="sm" onClick={toggleSave} loading={saving} aria-label="Sauvegarder l'offre">
          {saved ? <BookmarkCheck className="size-4 text-brand-700" /> : <Bookmark className="size-4" />}
          {saved ? "Sauvegardée" : "Sauvegarder"}
        </Button>
      </div>

      <form onSubmit={apply} className="mt-4 space-y-4">
        {resumes === null ? (
          <Skeleton className="h-11 w-full" />
        ) : resumes.length === 0 ? (
          <Alert tone="amber">
            Aucun CV enregistré.{" "}
            <Link href="/candidat/cv" className="font-semibold underline">
              Ajouter un CV
            </Link>{" "}
            pour renforcer votre candidature.
          </Alert>
        ) : (
          <Field label="CV joint">
            <Select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title || r.original_name}
                  {r.is_default ? " (par défaut)" : ""}
                </option>
              ))}
            </Select>
          </Field>
        )}

        <Field label="Message au recruteur" hint="Facultatif — 3000 caractères max.">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={3000}
            placeholder="Présentez-vous en quelques lignes et expliquez votre motivation…"
          />
        </Field>

        {error && (
          <Alert>
            {fieldErrors.length ? fieldErrors.map((m) => <p key={m}>{m}</p>) : error.message}
          </Alert>
        )}

        <Button type="submit" size="lg" className="w-full" loading={sending}>
          <Send className="size-4" /> Envoyer ma candidature
        </Button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-ink/45">
          <FileText className="size-3.5" /> Vos documents restent privés et ne sont visibles que par le recruteur.
        </p>
      </form>
    </Card>
  );
}
