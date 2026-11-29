"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { CandidateProfile, Reference } from "@/lib/types";
import { useApi, useReferences } from "@/lib/use-api";
import { SkillPicker } from "@/components/skill-picker";
import { ProfileSections } from "@/components/profile-sections";
import { Alert, Button, Card, Field, Input, PageHeader, Select, Skeleton, Textarea } from "@/components/ui";

type Form = {
  first_name: string;
  last_name: string;
  headline: string;
  bio: string;
  phone: string;
  whatsapp: string;
  city_id: string;
  address: string;
  birth_date: string;
  availability: string;
  education_level: string;
  years_of_experience: string;
  visibility: string;
  contact_consent: boolean;
  portfolio_links: { label: string; url: string }[];
};

function toForm(p: CandidateProfile): Form {
  return {
    first_name: p.first_name ?? "",
    last_name: p.last_name ?? "",
    headline: p.headline ?? "",
    bio: p.bio ?? "",
    phone: p.phone ?? "",
    whatsapp: p.whatsapp ?? "",
    city_id: p.city?.id ? String(p.city.id) : "",
    address: p.address ?? "",
    birth_date: p.birth_date ?? "",
    availability: p.availability ?? "",
    education_level: p.education_level ?? "",
    years_of_experience: p.years_of_experience?.toString() ?? "",
    visibility: p.visibility ?? "recruiters",
    contact_consent: p.contact_consent,
    portfolio_links: p.portfolio_links ?? [],
  };
}

const nullable = (v: string) => (v.trim() === "" ? null : v.trim());

function ProfileEditor() {
  const params = useSearchParams();
  const refs = useReferences();
  const { data, loading } = useApi<{ data: CandidateProfile }>("/candidate/profile");
  const [form, setForm] = useState<Form | null>(null);
  const [skills, setSkills] = useState<Reference[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [saved, setSaved] = useState(false);

  // Initialise le formulaire une fois le profil chargé
  const [loadedId, setLoadedId] = useState<number | null>(null);
  if (data && data.data.id !== loadedId) {
    setLoadedId(data.data.id);
    setForm(toForm(data.data));
    setSkills(data.data.skills ?? []);
  }

  if (loading || !form) return <Skeleton className="h-[600px]" />;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setSaved(false);
    setForm((f) => (f ? { ...f, [k]: v } : f));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api("/candidate/profile", {
        method: "PATCH",
        body: {
          first_name: form.first_name,
          last_name: form.last_name,
          headline: nullable(form.headline),
          bio: nullable(form.bio),
          phone: nullable(form.phone),
          whatsapp: nullable(form.whatsapp),
          city_id: form.city_id ? Number(form.city_id) : null,
          address: nullable(form.address),
          birth_date: nullable(form.birth_date),
          availability: nullable(form.availability),
          education_level: nullable(form.education_level),
          years_of_experience: form.years_of_experience === "" ? null : Number(form.years_of_experience),
          visibility: form.visibility,
          contact_consent: form.contact_consent,
          portfolio_links: form.portfolio_links.filter((l) => l.label && l.url),
        },
      });
      await api("/candidate/profile/skills", { method: "PUT", body: { skills: skills.map((s) => ({ name: s.name, level: s.level ?? null })) } });
      setSaved(true);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setSaving(false);
    }
  };

  const err = (f: string) => error?.field(f);

  return (
    <>
    <form onSubmit={submit} className="space-y-6">
      {params.get("bienvenue") && (
        <Alert tone="green">
          <span className="flex items-center gap-2 font-semibold"><Sparkles className="size-4" /> Bienvenue sur ZAOKI !</span>
          Complétez votre profil pour être repéré·e par les recruteurs.
        </Alert>
      )}

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">Identité</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prénom" error={err("first_name")}><Input value={form.first_name} onChange={(e) => set("first_name", e.target.value)} required /></Field>
          <Field label="Nom" error={err("last_name")}><Input value={form.last_name} onChange={(e) => set("last_name", e.target.value)} required /></Field>
          <Field label="Titre du profil" hint="Ex. : Comptable junior, Développeur web" className="sm:col-span-2" error={err("headline")}>
            <Input value={form.headline} maxLength={150} onChange={(e) => set("headline", e.target.value)} />
          </Field>
          <Field label="Présentation" className="sm:col-span-2" error={err("bio")}>
            <Textarea value={form.bio} maxLength={3000} rows={5} onChange={(e) => set("bio", e.target.value)} placeholder="Votre parcours, vos objectifs, ce qui vous motive…" />
          </Field>
          <Field label="Date de naissance" error={err("birth_date")}><Input type="date" value={form.birth_date} onChange={(e) => set("birth_date", e.target.value)} /></Field>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">Coordonnées</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Téléphone" error={err("phone")}><Input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="WhatsApp" error={err("whatsapp")}><Input type="tel" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} /></Field>
          <Field label="Ville" error={err("city_id")}>
            <Select value={form.city_id} onChange={(e) => set("city_id", e.target.value)}>
              <option value="">—</option>
              {refs?.cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Adresse" error={err("address")}><Input value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">Parcours et disponibilité</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Niveau d'études" error={err("education_level")}>
            <Select value={form.education_level} onChange={(e) => set("education_level", e.target.value)}>
              <option value="">—</option>
              {refs?.education_levels.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <Field label="Années d'expérience" error={err("years_of_experience")}>
            <Input type="number" min={0} max={60} value={form.years_of_experience} onChange={(e) => set("years_of_experience", e.target.value)} />
          </Field>
          <Field label="Disponibilité" error={err("availability")}>
            <Select value={form.availability} onChange={(e) => set("availability", e.target.value)}>
              <option value="">—</option>
              {refs?.availabilities.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-5">
          <span className="mb-1.5 block text-sm font-medium text-ink/80">Compétences</span>
          <SkillPicker value={skills} onChange={(s) => { setSaved(false); setSkills(s); }} />
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">Liens (portfolio, LinkedIn…)</h2>
        <div className="space-y-3">
          {form.portfolio_links.map((l, i) => (
            <div key={i} className="flex gap-2">
              <Input className="w-40" placeholder="Libellé" value={l.label} onChange={(e) => set("portfolio_links", form.portfolio_links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
              <Input placeholder="https://…" type="url" value={l.url} onChange={(e) => set("portfolio_links", form.portfolio_links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
              <Button type="button" variant="ghost" onClick={() => set("portfolio_links", form.portfolio_links.filter((_, j) => j !== i))} aria-label="Supprimer"><Trash2 className="size-4" /></Button>
            </div>
          ))}
          {form.portfolio_links.length < 10 && (
            <Button type="button" variant="secondary" size="sm" onClick={() => set("portfolio_links", [...form.portfolio_links, { label: "", url: "" }])}>
              <Plus className="size-4" /> Ajouter un lien
            </Button>
          )}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-5 font-semibold">Confidentialité</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Visibilité du profil" error={err("visibility")}>
            <Select value={form.visibility} onChange={(e) => set("visibility", e.target.value)}>
              {refs?.profile_visibilities.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Select>
          </Field>
          <label className="flex items-start gap-3 self-end rounded-xl bg-paper p-3.5 text-sm ring-1 ring-black/[0.06]">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand-700" checked={form.contact_consent} onChange={(e) => set("contact_consent", e.target.checked)} />
            J&apos;accepte que les recruteurs voient mes coordonnées et me contactent directement.
          </label>
        </div>
      </Card>

      {error && Object.keys(error.errors).length === 0 && <Alert>{error.message}</Alert>}

      <div className="sticky bottom-4 flex items-center justify-end gap-3 rounded-2xl bg-white/90 p-3 shadow-lg ring-1 ring-black/[0.06] backdrop-blur">
        {saved && <span className="text-sm font-semibold text-brand-700">Profil enregistré ✓</span>}
        <Button type="submit" loading={saving}>Enregistrer</Button>
      </div>
    </form>

    {data && (
      <div className="mt-10">
        <h2 className="mb-1 font-display text-2xl font-semibold">Parcours</h2>
        <p className="mb-5 text-sm text-ink/60">Chaque élément est enregistré immédiatement.</p>
        <ProfileSections profile={data.data} />
      </div>
    )}
    </>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Mon profil" subtitle="Ces informations sont présentées aux recruteurs selon vos réglages de confidentialité." />
      <Suspense>
        <ProfileEditor />
      </Suspense>
    </>
  );
}
