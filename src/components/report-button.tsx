"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Flag, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { ReportableType } from "@/lib/types";
import { useReferences } from "@/lib/use-api";
import { useAuth } from "./auth-provider";
import { Alert, Button, Field, Select, Textarea } from "./ui";

/** Signaler une offre, une entreprise ou un utilisateur à la modération (POST /reports). */
export function ReportButton({ type, id, label = "Signaler" }: { type: ReportableType; id: number; label?: string }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const refs = useReferences();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const trigger = "inline-flex items-center gap-1.5 text-sm font-medium text-ink/50 hover:text-clay-600";

  if (!user) {
    return (
      <Link href={`/connexion?next=${encodeURIComponent(pathname)}`} className={trigger}>
        <Flag className="size-3.5" /> {label}
      </Link>
    );
  }

  if (done) return <p className="text-sm font-medium text-brand-700">{done}</p>;

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={trigger}>
        <Flag className="size-3.5" /> {label}
      </button>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ message: string }>("/reports", {
        method: "POST",
        body: { reportable_type: type, reportable_id: id, category, description },
      });
      setDone(res.message);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.08]">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold"><Flag className="size-4 text-clay-600" /> Signaler un contenu</p>
        <button type="button" onClick={() => setOpen(false)} aria-label="Fermer" className="text-ink/40 hover:text-ink"><X className="size-4" /></button>
      </div>
      <Field label="Motif" error={error?.field("category")}>
        <Select required value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Choisir…</option>
          {refs?.report_categories.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Précisions" hint="10 caractères minimum" error={error?.field("description")}>
        <Textarea required minLength={10} maxLength={3000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Décrivez le problème constaté…" />
      </Field>
      {error && Object.keys(error.errors).length === 0 && <Alert>{error.message}</Alert>}
      <Button type="submit" size="sm" variant="danger" loading={busy}>Envoyer le signalement</Button>
    </form>
  );
}
