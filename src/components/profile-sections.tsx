"use client";

import { useState } from "react";
import { Award, Briefcase, GraduationCap, Languages, Pencil, Plus, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { CandidateProfile } from "@/lib/types";
import { EDUCATION_LABELS, LANGUAGE_LEVEL_LABELS, formatDate } from "@/lib/format";
import { useReferences } from "@/lib/use-api";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "./ui";

type SectionKey = "educations" | "experiences" | "languages" | "certifications";
type Item = Record<string, unknown> & { id: number };
type Values = Record<string, string | boolean>;

type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "date" | "textarea" | "checkbox" | "url" | "select";
  required?: boolean;
  options?: "education_levels" | "contract_types" | "language_levels";
  wide?: boolean;
};

type SectionDef = {
  key: SectionKey;
  title: string;
  add: string;
  icon: React.ReactNode;
  fields: FieldDef[];
  title_of: (i: Item) => string;
  sub_of: (i: Item) => string;
};

const period = (i: Item, from: string, to: string) => {
  const start = i[from] ? formatDate(String(i[from])) : null;
  const end = i.is_current ? "aujourd'hui" : i[to] ? formatDate(String(i[to])) : null;
  return [start, end].filter(Boolean).join(" → ");
};

const SECTIONS: SectionDef[] = [
  {
    key: "experiences",
    title: "Expériences professionnelles",
    add: "Ajouter une expérience",
    icon: <Briefcase className="size-5" />,
    fields: [
      { name: "title", label: "Poste", required: true },
      { name: "company_name", label: "Entreprise", required: true },
      { name: "location", label: "Lieu" },
      { name: "contract_type", label: "Type de contrat", type: "select", options: "contract_types" },
      { name: "start_date", label: "Début", type: "date", required: true },
      { name: "end_date", label: "Fin", type: "date" },
      { name: "is_current", label: "Poste actuel", type: "checkbox" },
      { name: "description", label: "Missions et réalisations", type: "textarea", wide: true },
    ],
    title_of: (i) => `${i.title} · ${i.company_name}`,
    sub_of: (i) => [period(i, "start_date", "end_date"), i.location].filter(Boolean).join(" · "),
  },
  {
    key: "educations",
    title: "Formations",
    add: "Ajouter une formation",
    icon: <GraduationCap className="size-5" />,
    fields: [
      { name: "degree", label: "Diplôme", required: true },
      { name: "institution", label: "Établissement", required: true },
      { name: "field_of_study", label: "Domaine d'études" },
      { name: "level", label: "Niveau", type: "select", options: "education_levels" },
      { name: "start_date", label: "Début", type: "date" },
      { name: "end_date", label: "Fin", type: "date" },
      { name: "is_current", label: "En cours", type: "checkbox" },
      { name: "description", label: "Description", type: "textarea", wide: true },
    ],
    title_of: (i) => `${i.degree} · ${i.institution}`,
    sub_of: (i) =>
      [i.level ? EDUCATION_LABELS[String(i.level)] ?? i.level : null, i.field_of_study, period(i, "start_date", "end_date")]
        .filter(Boolean)
        .join(" · "),
  },
  {
    key: "languages",
    title: "Langues",
    add: "Ajouter une langue",
    icon: <Languages className="size-5" />,
    fields: [
      { name: "language", label: "Langue", required: true },
      { name: "level", label: "Niveau", type: "select", options: "language_levels", required: true },
    ],
    title_of: (i) => String(i.language),
    sub_of: (i) => LANGUAGE_LEVEL_LABELS[String(i.level)] ?? String(i.level),
  },
  {
    key: "certifications",
    title: "Certifications",
    add: "Ajouter une certification",
    icon: <Award className="size-5" />,
    fields: [
      { name: "name", label: "Intitulé", required: true },
      { name: "issuer", label: "Organisme" },
      { name: "issued_at", label: "Obtenue le", type: "date" },
      { name: "expires_at", label: "Expire le", type: "date" },
      { name: "credential_url", label: "Lien de vérification", type: "url", wide: true },
    ],
    title_of: (i) => String(i.name),
    sub_of: (i) => [i.issuer, i.issued_at ? `obtenue le ${formatDate(String(i.issued_at))}` : null].filter(Boolean).join(" · "),
  },
];

/** Sections du parcours, enregistrées individuellement via /candidate/profile/{section}. */
export function ProfileSections({ profile }: { profile: CandidateProfile }) {
  return (
    <div className="space-y-6">
      {SECTIONS.map((def) => (
        <SectionCard key={def.key} def={def} initial={(profile[def.key] ?? []) as unknown as Item[]} />
      ))}
    </div>
  );
}

function SectionCard({ def, initial }: { def: SectionDef; initial: Item[] }) {
  const [items, setItems] = useState<Item[]>(initial);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const remove = async (id: number) => {
    if (!confirm("Supprimer cet élément ?")) return;
    setDeleting(id);
    try {
      await api(`/candidate/profile/${def.key}/${id}`, { method: "DELETE" });
      setItems((xs) => xs.filter((x) => x.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">{def.icon}</div>
        <h2 className="flex-1 font-semibold">{def.title}</h2>
        {editing === null && (
          <Button type="button" size="sm" variant="secondary" onClick={() => setEditing("new")}>
            <Plus className="size-4" /> {def.add}
          </Button>
        )}
      </div>

      {editing === "new" && (
        <ItemForm
          def={def}
          onCancel={() => setEditing(null)}
          onSaved={(item) => {
            setItems((xs) => [item, ...xs]);
            setEditing(null);
          }}
        />
      )}

      <ul className="divide-y divide-black/[0.06]">
        {items.length === 0 && editing !== "new" && <li className="py-2 text-sm text-ink/50">Rien pour le moment.</li>}
        {items.map((item) =>
          editing === item.id ? (
            <li key={item.id} className="py-3">
              <ItemForm
                def={def}
                item={item}
                onCancel={() => setEditing(null)}
                onSaved={(saved) => {
                  setItems((xs) => xs.map((x) => (x.id === saved.id ? saved : x)));
                  setEditing(null);
                }}
              />
            </li>
          ) : (
            <li key={item.id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{def.title_of(item)}</p>
                {def.sub_of(item) && <p className="text-xs text-ink/55">{def.sub_of(item)}</p>}
                {typeof item.description === "string" && item.description && (
                  <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-ink/65">{item.description}</p>
                )}
              </div>
              <Button type="button" size="sm" variant="ghost" aria-label="Modifier" onClick={() => setEditing(item.id)}>
                <Pencil className="size-4" />
              </Button>
              <Button type="button" size="sm" variant="ghost" aria-label="Supprimer" loading={deleting === item.id} onClick={() => remove(item.id)}>
                <Trash2 className="size-4" />
              </Button>
            </li>
          ),
        )}
      </ul>
    </Card>
  );
}

function ItemForm({ def, item, onSaved, onCancel }: { def: SectionDef; item?: Item; onSaved: (i: Item) => void; onCancel: () => void }) {
  const refs = useReferences();
  const [v, setV] = useState<Values>(() =>
    Object.fromEntries(
      def.fields.map((f) => {
        const raw = item?.[f.name];
        if (f.type === "checkbox") return [f.name, Boolean(raw)];
        if (f.type === "date" && typeof raw === "string") return [f.name, raw.slice(0, 10)];
        return [f.name, raw == null ? "" : String(raw)];
      }),
    ),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const options = (o: FieldDef["options"]) => {
    if (o === "language_levels") return Object.entries(LANGUAGE_LEVEL_LABELS).map(([value, label]) => ({ value, label }));
    if (o === "education_levels") return refs?.education_levels ?? [];
    if (o === "contract_types") return refs?.contract_types ?? [];
    return [];
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body: Record<string, unknown> = {};
    for (const f of def.fields) {
      const val = v[f.name];
      body[f.name] = typeof val === "boolean" ? val : val.trim() === "" ? null : val.trim();
    }
    if (body.is_current) body.end_date = null;
    try {
      const { data } = await api<{ data: Item }>(
        item ? `/candidate/profile/${def.key}/${item.id}` : `/candidate/profile/${def.key}`,
        { method: item ? "PATCH" : "POST", body },
      );
      onSaved(data);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mb-4 grid gap-3 rounded-xl bg-paper p-4 sm:grid-cols-2">
      {def.fields.map((f) => {
        const err = error?.field(f.name);
        const val = v[f.name];
        const set = (x: string | boolean) => setV((s) => ({ ...s, [f.name]: x }));
        if (f.type === "checkbox") {
          return (
            <label key={f.name} className="flex items-center gap-2 self-end pb-3 text-sm">
              <input type="checkbox" className="size-4 accent-brand-700" checked={Boolean(val)} onChange={(e) => set(e.target.checked)} />
              {f.label}
            </label>
          );
        }
        const disabled = f.name === "end_date" && Boolean(v.is_current);
        return (
          <Field key={f.name} label={f.label + (f.required ? " *" : "")} error={err} className={f.wide ? "sm:col-span-2" : undefined}>
            {f.type === "textarea" ? (
              <Textarea rows={3} value={String(val)} onChange={(e) => set(e.target.value)} />
            ) : f.type === "select" ? (
              <Select value={String(val)} onChange={(e) => set(e.target.value)}>
                <option value="">—</option>
                {options(f.options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </Select>
            ) : (
              <Input type={f.type ?? "text"} disabled={disabled} value={disabled ? "" : String(val)} onChange={(e) => set(e.target.value)} placeholder={f.type === "url" ? "https://" : undefined} />
            )}
          </Field>
        );
      })}
      {error && Object.keys(error.errors).length === 0 && <div className="sm:col-span-2"><Alert>{error.message}</Alert></div>}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" loading={busy}>{item ? "Enregistrer" : "Ajouter"}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  );
}
