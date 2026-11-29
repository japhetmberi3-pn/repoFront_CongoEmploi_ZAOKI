"use client";

import { useState } from "react";
import { Mail, MapPin, Phone, Search, UserRoundSearch } from "lucide-react";
import type { CandidateProfile, Paginated } from "@/lib/types";
import { AVAILABILITY_LABELS, EDUCATION_LABELS, LANGUAGE_LEVEL_LABELS, formatDate, timeAgo } from "@/lib/format";
import { useApi, useReferences } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { WhatsAppIcon } from "@/components/brand-icons";
import { Alert, Avatar, Button, Card, EmptyState, Input, PageHeader, Pager, Select, Skeleton } from "@/components/ui";

export default function CandidateSearchPage() {
  const refs = useReferences();
  const { user } = useAuth();
  const [form, setForm] = useState({ q: "", city_id: "", skill: "" });
  const [filters, setFilters] = useState(form);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const { data, loading, error } = useApi<Paginated<CandidateProfile>>("/recruiter/candidates", {
    q: filters.q || undefined,
    city_id: filters.city_id || undefined,
    skill: filters.skill || undefined,
    page,
  });

  const verified = user?.companies.some((c) => c.verification_status === "verified");

  return (
    <>
      <PageHeader title="Rechercher des profils" subtitle="Candidats ayant choisi de rendre leur profil visible aux recruteurs." />

      {!verified && (
        <div className="mb-5">
          <Alert tone="amber">
            Seuls les profils publics sont visibles. Faites vérifier votre entreprise pour accéder aussi aux profils réservés aux recruteurs vérifiés.
          </Alert>
        </div>
      )}

      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); setOpen(null); setFilters(form); }}
        className="mb-6 grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.06] sm:grid-cols-[1fr_200px_200px_auto]"
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
          <Input className="pl-9" placeholder="Titre, mots-clés…" value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} />
        </div>
        <Select value={form.city_id} onChange={(e) => setForm({ ...form, city_id: e.target.value })}>
          <option value="">Toutes les villes</option>
          {refs?.cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input placeholder="Compétence" value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })} />
        <Button type="submit">Rechercher</Button>
      </form>

      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading && !data ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={<UserRoundSearch className="size-6" />} title="Aucun profil trouvé">Essayez d&apos;élargir vos critères.</EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink/55">{data.meta.total} profil{data.meta.total > 1 ? "s" : ""}</p>
          <div className="space-y-3">
            {data.data.map((c) => (
              <CandidateCard key={c.id} c={c} open={open === c.id} onToggle={() => setOpen(open === c.id ? null : c.id)} />
            ))}
          </div>
          <Pager page={data.meta.current_page} lastPage={data.meta.last_page} onPage={(p) => { setPage(p); setOpen(null); }} />
        </>
      )}
    </>
  );
}

function CandidateCard({ c, open, onToggle }: { c: CandidateProfile; open: boolean; onToggle: () => void }) {
  const name = `${c.first_name} ${c.last_name}`.trim();
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={name} className="size-12 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{name}</p>
          <p className="truncate text-sm text-ink/60">{c.headline ?? "—"}</p>
          <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink/50">
            {c.city && <span className="flex items-center gap-1"><MapPin className="size-3" /> {c.city.name}</span>}
            {c.education_level && <span>{EDUCATION_LABELS[c.education_level]}</span>}
            {c.years_of_experience != null && <span>{c.years_of_experience} an(s) d&apos;expérience</span>}
            {c.availability && <span>Dispo : {AVAILABILITY_LABELS[c.availability]}</span>}
            <span>mis à jour {timeAgo(c.updated_at)}</span>
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={onToggle}>{open ? "Fermer" : "Voir le profil"}</Button>
      </div>

      {c.skills && c.skills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {c.skills.map((s) => <span key={s.id} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-800">{s.name}</span>)}
        </div>
      )}

      {open && (
        <div className="mt-5 space-y-4 border-t border-black/[0.06] pt-5 text-sm">
          {c.bio && <p className="whitespace-pre-line text-ink/70">{c.bio}</p>}
          {c.contact_consent ? (
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-ink/70">
              {c.email && <a href={`mailto:${c.email}`} className="flex items-center gap-1.5 hover:text-brand-800"><Mail className="size-4" /> {c.email}</a>}
              {c.phone && <a href={`tel:${c.phone}`} className="flex items-center gap-1.5 hover:text-brand-800"><Phone className="size-4" /> {c.phone}</a>}
              {c.whatsapp_link && <a href={`${c.whatsapp_link}?text=${encodeURIComponent(`Bonjour ${c.first_name}, je vous contacte via ZAOKI au sujet de ${"votre profil"}.`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-brand-800"><WhatsAppIcon className="size-4 text-whatsapp-dark" /> WhatsApp</a>}
            </div>
          ) : (
            <p className="text-ink/50">Ce candidat n&apos;a pas autorisé l&apos;affichage de ses coordonnées.</p>
          )}
          {c.experiences && c.experiences.length > 0 && (
            <div>
              <h4 className="mb-1 font-semibold">Expériences</h4>
              <ul className="space-y-1 text-ink/70">
                {c.experiences.map((x) => (
                  <li key={x.id}>{x.title} · {x.company_name} <span className="text-ink/45">({formatDate(x.start_date)}{x.is_current ? " → aujourd'hui" : x.end_date ? ` → ${formatDate(x.end_date)}` : ""})</span></li>
                ))}
              </ul>
            </div>
          )}
          {c.educations && c.educations.length > 0 && (
            <div>
              <h4 className="mb-1 font-semibold">Formations</h4>
              <ul className="space-y-1 text-ink/70">{c.educations.map((x) => <li key={x.id}>{x.degree} · {x.institution}</li>)}</ul>
            </div>
          )}
          {c.languages && c.languages.length > 0 && (
            <p className="text-ink/70"><span className="font-semibold text-ink">Langues : </span>{c.languages.map((l) => `${l.language} (${LANGUAGE_LEVEL_LABELS[l.level] ?? l.level})`).join(", ")}</p>
          )}
          {c.portfolio_links.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {c.portfolio_links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 hover:underline">{l.label}</a>)}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
