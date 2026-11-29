"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { JobOffer, Reference } from "@/lib/types";
import { useReferences } from "@/lib/use-api";
import { SkillPicker } from "./skill-picker";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "./ui";

type Props = {
  companies: { id: number; public_name: string }[];
  initial?: JobOffer;
  onSaved: (job: JobOffer) => void;
};

/** Formulaire de création / modification d'une offre (StoreJobOfferRequest). */
export function JobForm({ companies, initial, onSaved }: Props) {
  const refs = useReferences();
  const editing = !!initial;
  const [f, setF] = useState({
    company_id: String(companies[0]?.id ?? ""),
    title: initial?.title ?? "",
    summary: initial?.summary ?? "",
    description: initial?.description ?? "",
    type: initial?.type ?? "job",
    contract_type: initial?.contract_type ?? "",
    city_id: initial?.city?.id ? String(initial.city.id) : "",
    sector_id: initial?.sector?.id ? String(initial.sector.id) : "",
    location: initial?.location ?? "",
    is_remote: initial?.is_remote ?? false,
    education_level: initial?.education_level ?? "",
    min_experience_years: initial?.min_experience_years?.toString() ?? "",
    salary_min: initial?.salary?.min?.toString() ?? "",
    salary_max: initial?.salary?.max?.toString() ?? "",
    salary_currency: initial?.salary?.currency ?? "XAF",
    salary_period: initial?.salary?.period ?? "month",
    positions: initial?.positions?.toString() ?? "1",
    max_applications: initial?.max_applications?.toString() ?? "",
    expires_at: initial?.expires_at?.slice(0, 10) ?? "",
  });
  const [skills, setSkills] = useState<Reference[]>(initial?.skills ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const n = (v: string) => (v === "" ? null : Number(v));
  const s = (v: string) => (v.trim() === "" ? null : v.trim());
  const err = (k: string) => error?.field(k);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = {
      ...(editing ? {} : { company_id: Number(f.company_id) }),
      title: f.title,
      summary: s(f.summary),
      description: f.description,
      type: f.type,
      contract_type: s(f.contract_type),
      city_id: n(f.city_id),
      sector_id: n(f.sector_id),
      location: s(f.location),
      is_remote: f.is_remote,
      education_level: s(f.education_level),
      min_experience_years: n(f.min_experience_years),
      salary_min: n(f.salary_min),
      salary_max: n(f.salary_max),
      salary_currency: f.salary_currency,
      salary_period: f.salary_min || f.salary_max ? f.salary_period : null,
      positions: n(f.positions) ?? 1,
      max_applications: n(f.max_applications),
      expires_at: s(f.expires_at),
      skills: skills.map((k) => k.name),
    };
    try {
      const { data } = await api<{ data: JobOffer }>(editing ? `/recruiter/jobs/${initial!.id}` : "/recruiter/jobs", {
        method: editing ? "PATCH" : "POST",
        body,
      });
      onSaved(data);
    } catch (e) {
      setError(e as ApiError);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {error && <Alert>{Object.keys(error.errors).length ? "Certains champs sont à corriger." : error.message}</Alert>}

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">L&apos;essentiel</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {!editing && companies.length > 1 && (
            <Field label="Entreprise" className="sm:col-span-2" error={err("company_id")}>
              <Select value={f.company_id} onChange={(e) => set("company_id", e.target.value)}>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.public_name}</option>)}
              </Select>
            </Field>
          )}
          <Field label="Intitulé du poste" className="sm:col-span-2" error={err("title")}>
            <Input required minLength={5} maxLength={150} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Ex. : Assistant(e) comptable" />
          </Field>
          <Field label="Type d'offre" error={err("type")}>
            <Select value={f.type} onChange={(e) => set("type", e.target.value)}>
              {refs?.job_offer_types.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Contrat" error={err("contract_type")}>
            <Select value={f.contract_type} onChange={(e) => set("contract_type", e.target.value)}>
              <option value="">—</option>
              {refs?.contract_types.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Résumé" hint="Affiché dans les listes (500 caractères max.)" className="sm:col-span-2" error={err("summary")}>
            <Input maxLength={500} value={f.summary} onChange={(e) => set("summary", e.target.value)} />
          </Field>
          <Field label="Description complète" hint="Missions, profil recherché, avantages… (30 caractères min.)" className="sm:col-span-2" error={err("description")}>
            <Textarea required minLength={30} rows={10} value={f.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">Lieu et profil</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ville" error={err("city_id")}>
            <Select value={f.city_id} onChange={(e) => set("city_id", e.target.value)}>
              <option value="">—</option>
              {refs?.cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Secteur" error={err("sector_id")}>
            <Select value={f.sector_id} onChange={(e) => set("sector_id", e.target.value)}>
              <option value="">—</option>
              {refs?.sectors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Adresse / quartier" error={err("location")}>
            <Input value={f.location} onChange={(e) => set("location", e.target.value)} placeholder="Ex. : Centre-ville, Poto-Poto" />
          </Field>
          <label className="flex items-center gap-3 self-end rounded-xl bg-paper px-3.5 py-3 text-sm ring-1 ring-black/[0.06]">
            <input type="checkbox" className="size-4 accent-brand-700" checked={f.is_remote} onChange={(e) => set("is_remote", e.target.checked)} />
            Télétravail possible
          </label>
          <Field label="Niveau d'études" error={err("education_level")}>
            <Select value={f.education_level} onChange={(e) => set("education_level", e.target.value)}>
              <option value="">Non exigé</option>
              {refs?.education_levels.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Expérience minimale (années)" error={err("min_experience_years")}>
            <Input type="number" min={0} max={40} value={f.min_experience_years} onChange={(e) => set("min_experience_years", e.target.value)} />
          </Field>
          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-ink/80">Compétences</span>
            <SkillPicker value={skills} onChange={setSkills} />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">Rémunération et durée</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Salaire min." error={err("salary_min")}>
            <Input type="number" min={0} value={f.salary_min} onChange={(e) => set("salary_min", e.target.value)} />
          </Field>
          <Field label="Salaire max." error={err("salary_max")}>
            <Input type="number" min={0} value={f.salary_max} onChange={(e) => set("salary_max", e.target.value)} />
          </Field>
          <Field label="Devise">
            <Select value={f.salary_currency} onChange={(e) => set("salary_currency", e.target.value)}>
              <option value="XAF">FCFA (XAF)</option>
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
            </Select>
          </Field>
          <Field label="Période">
            <Select value={f.salary_period} onChange={(e) => set("salary_period", e.target.value)}>
              <option value="month">Par mois</option>
              <option value="day">Par jour</option>
              <option value="hour">Par heure</option>
              <option value="mission">Par mission</option>
            </Select>
          </Field>
          <Field label="Nombre de postes" error={err("positions")}>
            <Input type="number" min={1} max={500} value={f.positions} onChange={(e) => set("positions", e.target.value)} />
          </Field>
          <Field label="Candidatures maximum" hint="Vide = illimité. L'offre devient « complète » une fois ce nombre atteint." error={err("max_applications")}>
            <Input type="number" min={1} max={100000} value={f.max_applications} onChange={(e) => set("max_applications", e.target.value)} />
          </Field>
          <Field label="Date limite" hint="Sinon fixée selon votre plan" className="sm:col-span-2" error={err("expires_at")}>
            <Input type="date" value={f.expires_at} onChange={(e) => set("expires_at", e.target.value)} />
          </Field>
        </div>
      </Card>

      <div className="sticky bottom-4 flex justify-end gap-3 rounded-2xl bg-white/90 p-3 shadow-lg ring-1 ring-black/[0.06] backdrop-blur">
        <Button type="submit" loading={saving}>{editing ? "Enregistrer les modifications" : "Enregistrer le brouillon"}</Button>
      </div>
    </form>
  );
}
