"use client";

import { useRef, useState } from "react";
import { Download, FileText, Star, Trash2, UploadCloud } from "lucide-react";
import { api, ApiError, downloadFile } from "@/lib/api";
import type { Resume } from "@/lib/types";
import { formatDate, formatSize } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Alert, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Skeleton } from "@/components/ui";

export default function ResumesPage() {
  const { data, loading, reload } = useApi<{ data: Resume[] }>("/candidate/resumes");
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    if (title) fd.append("title", title);
    try {
      await api("/candidate/resumes", { method: "POST", body: fd });
      setFile(null);
      setTitle("");
      if (fileRef.current) fileRef.current.value = "";
      reload();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setUploading(false);
    }
  };

  const action = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      reload();
    } catch (err) {
      setError(err as ApiError);
    }
  };

  return (
    <>
      <PageHeader title="Mes CV" subtitle="Formats acceptés : PDF, DOC, DOCX. Vos fichiers restent privés." />

      <Card className="mb-6 p-6">
        <form onSubmit={upload} className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <Field label="Fichier" error={error?.field("file")}>
            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-brand-600/40 bg-brand-50/50 px-3.5 text-sm text-brand-800 hover:bg-brand-50">
              <UploadCloud className="size-4 shrink-0" />
              <span className="truncate">{file ? file.name : "Choisir un fichier…"}</span>
              <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          </Field>
          <Field label="Titre (facultatif)" error={error?.field("title")}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : CV Comptabilité 2026" />
          </Field>
          <Button type="submit" disabled={!file} loading={uploading}>Ajouter</Button>
        </form>
        {error && !error.field("file") && !error.field("title") && <div className="mt-4"><Alert>{error.message}</Alert></div>}
      </Card>

      {loading ? (
        <Skeleton className="h-40" />
      ) : !data?.data.length ? (
        <EmptyState icon={<FileText className="size-6" />} title="Aucun CV pour le moment">
          Ajoutez votre CV pour postuler plus rapidement.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {data.data.map((r) => (
            <Card key={r.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="grid size-11 place-items-center rounded-xl bg-red-50 text-clay-600">
                <FileText className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate font-semibold">
                  {r.title || r.original_name}
                  {r.is_default && <Badge tone="green">Par défaut</Badge>}
                </p>
                <p className="text-sm text-ink/50">{r.original_name} · {formatSize(r.size)} · ajouté le {formatDate(r.created_at)}</p>
              </div>
              <div className="flex gap-1">
                {!r.is_default && (
                  <Button variant="ghost" size="sm" onClick={() => action(() => api(`/candidate/resumes/${r.id}/default`, { method: "POST" }))}>
                    <Star className="size-4" /> Par défaut
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => action(() => downloadFile(`/candidate/resumes/${r.id}/download`, r.original_name))} aria-label="Télécharger">
                  <Download className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-clay-600"
                  aria-label="Supprimer"
                  onClick={() => confirm("Supprimer ce CV ?") && action(() => api(`/candidate/resumes/${r.id}`, { method: "DELETE" }))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
