"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BadgeCheck, Building2, Download, FileText, Plus, UploadCloud, UserMinus, UserPlus, Users } from "lucide-react";
import { api, ApiError, downloadFile } from "@/lib/api";
import type { Company } from "@/lib/types";
import { formatDate, MEMBER_ROLE_LABELS, VERIFICATION_LABELS } from "@/lib/format";
import { useApi, useReferences } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { Alert, Button, Card, Field, Input, PageHeader, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui";

type Doc = {
  id: number;
  type: string;
  type_label: string;
  original_name: string;
  status: string;
  decision_reason: string | null;
  created_at: string;
  expires_at: string | null;
};

type CompanyFull = Company & { documents?: Doc[] };

const DOC_LABELS: Record<string, string> = { pending: "En attente", approved: "Approuvé", rejected: "Rejeté", to_renew: "À renouveler" };
const DOC_TONE: Record<string, string> = { pending: "pending", approved: "published", rejected: "rejected", to_renew: "suspended" };

function CompanyPageInner() {
  const params = useSearchParams();
  const { refresh } = useAuth();
  const list = useApi<{ data: Company[] }>("/my/companies");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  if (list.loading && !list.data) return <Skeleton className="h-96" />;
  const companies = list.data?.data ?? [];
  const current = selectedId ?? companies[0]?.id ?? null;

  if (companies.length === 0 || creating) {
    return (
      <>
        {params.get("bienvenue") && companies.length === 0 && (
          <div className="mb-6"><Alert tone="green">Bienvenue ! Enregistrez votre entreprise pour commencer à recruter.</Alert></div>
        )}
        <CompanyForm
          onSaved={async (c) => {
            await list.reload();
            await refresh();
            setCreating(false);
            setSelectedId(c.id);
          }}
          onCancel={companies.length ? () => setCreating(false) : undefined}
        />
      </>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {companies.length > 1 &&
          companies.map((c) => (
            <Button key={c.id} size="sm" variant={c.id === current ? "primary" : "secondary"} onClick={() => setSelectedId(c.id)}>
              {c.public_name}
            </Button>
          ))}
        <Button size="sm" variant="ghost" onClick={() => setCreating(true)}><Plus className="size-4" /> Ajouter une entreprise</Button>
      </div>
      {current && <CompanyDetail key={current} id={current} onUpdated={list.reload} />}
    </>
  );
}

function CompanyDetail({ id, onUpdated }: { id: number; onUpdated: () => void }) {
  const refs = useReferences();
  const { data, loading, reload } = useApi<{ data: CompanyFull }>(`/my/companies/${id}`);
  const [editing, setEditing] = useState(false);
  const [docType, setDocType] = useState("rccm");
  const [file, setFile] = useState<File | null>(null);
  const [docExpiry, setDocExpiry] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  if (loading || !data) return <Skeleton className="h-96" />;
  const c = data.data;

  if (editing) {
    return <CompanyForm initial={c} onSaved={() => { setEditing(false); reload(); onUpdated(); }} onCancel={() => setEditing(false)} />;
  }

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError(null);
    const fd = new FormData();
    fd.append("type", docType);
    fd.append("file", file);
    if (docExpiry) fd.append("expires_at", docExpiry);
    try {
      await api(`/companies/${c.id}/documents`, { method: "POST", body: fd });
      setFile(null);
      setDocExpiry("");
      (e.target as HTMLFormElement).reset();
      reload();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-display text-2xl font-semibold">{c.public_name}</h2>
              {c.is_verified && <BadgeCheck className="size-5 text-brand-600" />}
            </div>
            <p className="text-ink/60">{c.legal_name}{c.registration_number && ` · RCCM ${c.registration_number}`}</p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={c.verification_status} label={VERIFICATION_LABELS[c.verification_status ?? ""] ?? c.verification_status} />
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>Modifier</Button>
          </div>
        </div>
        {!c.can_publish && (
          <div className="mt-5">
            <Alert tone="amber">
              Votre entreprise doit être vérifiée avant de pouvoir publier des offres. Déposez vos justificatifs ci-dessous ;
              notre équipe les examinera rapidement.
            </Alert>
          </div>
        )}
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-3">
          {[
            ["Secteur", c.sector?.name],
            ["Ville", c.city?.name],
            ["Taille", c.size_range],
            ["E-mail", c.email],
            ["Téléphone", c.phone],
            ["Site web", c.website],
          ].map(([k, v]) => (
            <div key={k}><dt className="text-ink/50">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>
          ))}
        </dl>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold">Justificatifs</h3>
        <p className="mt-1 text-sm text-ink/55">PDF, JPG ou PNG. Visibles uniquement par votre équipe et les modérateurs.</p>
        {refs?.company_verification && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              { title: "Obligatoires pour la vérification", items: refs.company_verification.required_documents, required: true },
              { title: "Pouvant être demandés", items: refs.company_verification.optional_documents, required: false },
            ].map(({ title, items, required }) => (
              <div key={title} className="rounded-xl bg-paper p-3.5 text-sm ring-1 ring-black/[0.05]">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">{title}</p>
                <ul className="space-y-1">
                  {items.map((o) => {
                    const docs = (c.documents ?? []).filter((d) => d.type === o.value);
                    const ok = docs.some((d) => d.status === "approved");
                    const waiting = docs.some((d) => d.status === "pending");
                    return (
                      <li key={o.value} className="flex items-center gap-2">
                        <span className={`size-2 rounded-full ${ok ? "bg-brand-600" : waiting ? "bg-amber-500" : required ? "bg-clay-500" : "bg-black/20"}`} />
                        <span className="flex-1">{o.label}</span>
                        <span className="text-xs text-ink/50">{ok ? "Approuvé" : waiting ? "En examen" : docs.length ? DOC_LABELS[docs[0].status] : required ? "À déposer" : "Facultatif"}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
        {(c.documents ?? []).some((d) => d.status === "to_renew") && (
          <div className="mt-4">
            <Alert tone="amber">
              Un ou plusieurs justificatifs ont dépassé leur date de validité. Déposez une version à jour pour conserver la
              vérification de votre entreprise.
            </Alert>
          </div>
        )}
        <form onSubmit={upload} className="mt-4 grid gap-3 sm:grid-cols-[200px_1fr_170px_auto] sm:items-end">
          <Field label="Type" error={error?.field("type")}>
            <Select value={docType} onChange={(e) => setDocType(e.target.value)}>
              {refs?.company_document_types.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Fichier" error={error?.field("file")}>
            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-brand-600/40 bg-brand-50/50 px-3.5 text-sm text-brand-800 hover:bg-brand-50">
              <UploadCloud className="size-4 shrink-0" />
              <span className="truncate">{file ? file.name : "Choisir un fichier…"}</span>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </label>
          </Field>
          <Field label="Valide jusqu'au" hint="Facultatif" error={error?.field("expires_at")}>
            <Input type="date" value={docExpiry} onChange={(e) => setDocExpiry(e.target.value)} />
          </Field>
          <Button type="submit" disabled={!file} loading={uploading}>Déposer</Button>
        </form>
        {error && Object.keys(error.errors).length === 0 && <div className="mt-3"><Alert>{error.message}</Alert></div>}

        <ul className="mt-6 divide-y divide-black/[0.06]">
          {(c.documents ?? []).length === 0 && <li className="py-3 text-sm text-ink/50">Aucun document déposé.</li>}
          {(c.documents ?? []).map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
              <FileText className="size-5 text-ink/40" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{d.type_label}</p>
                <p className="truncate text-xs text-ink/50">
                  {d.original_name} · déposé le {formatDate(d.created_at)}
                  {d.expires_at && ` · valide jusqu'au ${formatDate(d.expires_at)}`}
                </p>
                {d.decision_reason && <p className="text-xs text-clay-600">{d.decision_reason}</p>}
              </div>
              <StatusBadge status={DOC_TONE[d.status]} label={DOC_LABELS[d.status] ?? d.status} />
              <Button size="sm" variant="ghost" aria-label="Télécharger" onClick={() => downloadFile(`/company-documents/${d.id}/download`, d.original_name)}>
                <Download className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      </Card>

      <TeamCard company={c} onChange={reload} />
    </div>
  );
}

function TeamCard({ company, onChange }: { company: CompanyFull; onChange: () => void }) {
  const { user } = useAuth();
  const myRole = user?.companies.find((x) => x.id === company.id)?.role;
  const canAdminister = myRole === "owner" || myRole === "admin";
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("recruiter");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("add");
    setError(null);
    setMessage(null);
    try {
      const res = await api<{ message: string }>(`/companies/${company.id}/members`, { method: "POST", body: { email, role } });
      setMessage(res.message);
      setEmail("");
      onChange();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (memberId: number, name: string) => {
    if (!confirm(`Retirer ${name} de l'équipe ?`)) return;
    setBusy(`rm${memberId}`);
    setError(null);
    try {
      await api(`/companies/${company.id}/members/${memberId}`, { method: "DELETE" });
      onChange();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const members = company.members ?? [];

  return (
    <Card className="p-6">
      <div className="mb-3 flex items-center gap-2">
        <Users className="size-5 text-brand-700" />
        <h3 className="font-semibold">Équipe</h3>
      </div>
      <ul className="divide-y divide-black/[0.06] text-sm">
        {members.length === 0 && <li className="py-2.5 text-ink/50">Aucun membre.</li>}
        {members.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1"><span className="font-medium">{m.name}</span> <span className="text-ink/50">· {m.email}</span></span>
            <span className="text-ink/60">{MEMBER_ROLE_LABELS[m.role] ?? m.role}</span>
            {canAdminister && m.role !== "owner" && m.id !== user?.id && (
              <Button size="sm" variant="ghost" aria-label="Retirer" loading={busy === `rm${m.id}`} onClick={() => remove(m.id, m.name)}>
                <UserMinus className="size-4" />
              </Button>
            )}
          </li>
        ))}
      </ul>

      {canAdminister && (
        <form onSubmit={add} className="mt-5 grid gap-3 border-t border-black/[0.06] pt-5 sm:grid-cols-[1fr_180px_auto] sm:items-end">
          <Field label="Ajouter un recruteur (e-mail de son compte)" error={error?.field("email")}>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="collegue@entreprise.cg" />
          </Field>
          <Field label="Rôle" error={error?.field("role")}>
            <Select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="recruiter">Recruteur</option>
              <option value="admin">Administrateur</option>
            </Select>
          </Field>
          <Button type="submit" loading={busy === "add"}><UserPlus className="size-4" /> Ajouter</Button>
          <p className="text-xs text-ink/50 sm:col-span-3">La personne doit déjà avoir créé un compte ZAOKI.</p>
        </form>
      )}
      {message && <div className="mt-3"><Alert tone="green">{message}</Alert></div>}
      {error && !error.field("email") && !error.field("role") && <div className="mt-3"><Alert>{Object.values(error.errors).flat()[0] ?? error.message}</Alert></div>}
    </Card>
  );
}

function CompanyForm({ initial, onSaved, onCancel }: { initial?: Company; onSaved: (c: Company) => void; onCancel?: () => void }) {
  const refs = useReferences();
  const [f, setF] = useState({
    public_name: initial?.public_name ?? "",
    legal_name: initial?.legal_name ?? "",
    registration_number: initial?.registration_number ?? "",
    sector_id: initial?.sector?.id ? String(initial.sector.id) : "",
    city_id: initial?.city?.id ? String(initial.city.id) : "",
    address: initial?.address ?? "",
    email: initial?.email ?? "",
    phone: initial?.phone ?? "",
    whatsapp: "",
    website: initial?.website ?? "",
    size_range: initial?.size_range ?? "",
    description: initial?.description ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((s) => ({ ...s, [k]: v }));
  const err = (k: string) => error?.field(k);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(f)) {
      if (k === "whatsapp" && !v && initial) continue; // ne pas effacer un numéro existant non affiché
      body[k] = k.endsWith("_id") ? (v ? Number(v) : null) : v.trim() || null;
    }
    try {
      const { data } = await api<{ data: Company }>(initial ? `/companies/${initial.id}` : "/companies", {
        method: initial ? "PATCH" : "POST",
        body,
      });
      onSaved(data);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Card className="p-6">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl bg-brand-50 text-brand-700"><Building2 className="size-5" /></div>
          <h2 className="text-lg font-semibold">{initial ? "Modifier l'entreprise" : "Enregistrer votre entreprise"}</h2>
        </div>
        {error && Object.keys(error.errors).length === 0 && <div className="mb-4"><Alert>{error.message}</Alert></div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom public" error={err("public_name")}><Input required value={f.public_name} onChange={(e) => set("public_name", e.target.value)} /></Field>
          <Field label="Raison sociale" error={err("legal_name")}><Input required value={f.legal_name} onChange={(e) => set("legal_name", e.target.value)} /></Field>
          <Field label="N° RCCM" error={err("registration_number")}><Input value={f.registration_number} onChange={(e) => set("registration_number", e.target.value)} /></Field>
          <Field label="Taille" error={err("size_range")}>
            <Select value={f.size_range} onChange={(e) => set("size_range", e.target.value)}>
              <option value="">—</option>
              {["1-10", "11-50", "51-200", "201-500", "500+"].map((s) => <option key={s} value={s}>{s} salariés</option>)}
            </Select>
          </Field>
          <Field label="Secteur" error={err("sector_id")}>
            <Select value={f.sector_id} onChange={(e) => set("sector_id", e.target.value)}>
              <option value="">—</option>
              {refs?.sectors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Ville" error={err("city_id")}>
            <Select value={f.city_id} onChange={(e) => set("city_id", e.target.value)}>
              <option value="">—</option>
              {refs?.cities.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Adresse" className="sm:col-span-2" error={err("address")}><Input value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
          <Field label="E-mail de contact" error={err("email")}><Input type="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Téléphone" error={err("phone")}><Input type="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="WhatsApp" error={err("whatsapp")}><Input type="tel" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></Field>
          <Field label="Site web" error={err("website")}><Input type="url" placeholder="https://" value={f.website} onChange={(e) => set("website", e.target.value)} /></Field>
          <Field label="Présentation" className="sm:col-span-2" error={err("description")}>
            <Textarea rows={5} value={f.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </div>
        <div className="mt-6 flex gap-2">
          <Button type="submit" loading={busy}>{initial ? "Enregistrer" : "Créer l'entreprise"}</Button>
          {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Annuler</Button>}
        </div>
      </Card>
    </form>
  );
}

export default function MyCompanyPage() {
  return (
    <>
      <PageHeader title="Mon entreprise" subtitle="Informations publiques, vérification et équipe." />
      <Suspense>
        <CompanyPageInner />
      </Suspense>
    </>
  );
}
