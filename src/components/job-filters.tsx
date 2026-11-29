"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { References } from "@/lib/types";
import { listingHref } from "@/lib/listing";
import { Button, Field, Select, Spinner } from "./ui";

const KEYS = ["q", "city", "sector", "type", "contract_type", "education_level", "published_since", "is_remote"] as const;

/** `fixed` : critère imposé par une page d'atterrissage (ex. { city: "brazzaville" } sur /emplois/brazzaville). */
export function JobFilters({ refs, fixed = {} }: { refs: References | null; fixed?: Record<string, string> }) {
  const router = useRouter();
  const search = useSearchParams();
  // Filtres effectifs = critère de la page d'atterrissage + paramètres de l'URL
  const params = new URLSearchParams({ ...fixed, ...Object.fromEntries(search) });
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => router.push(listingHref(Object.fromEntries(next)), { scroll: false }));
  };

  const active = KEYS.filter((k) => params.get(k)).length;

  const reset = () => {
    setQ("");
    startTransition(() => router.push("/offres"));
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          update("q", q.trim());
        }}
        className="relative"
      >
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Mot-clé…"
          className="h-11 w-full rounded-xl bg-white pl-10 pr-3 text-sm ring-1 ring-black/10 focus:outline-none focus:ring-2 focus:ring-brand-600"
        />
      </form>

      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="size-4" /> Filtres
          {pending && <Spinner className="size-3.5 text-brand-700" />}
        </h2>
        {active > 0 && (
          <button onClick={reset} className="flex items-center gap-1 text-xs font-semibold text-clay-600 hover:underline">
            <X className="size-3.5" /> Réinitialiser ({active})
          </button>
        )}
      </div>

      <Field label="Type d'offre">
        <Select value={params.get("type") ?? ""} onChange={(e) => update("type", e.target.value)}>
          <option value="">Tous</option>
          {refs?.job_offer_types.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Ville">
        <Select value={params.get("city") ?? ""} onChange={(e) => update("city", e.target.value)}>
          <option value="">Toutes</option>
          {refs?.cities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </Select>
      </Field>
      <Field label="Secteur">
        <Select value={params.get("sector") ?? ""} onChange={(e) => update("sector", e.target.value)}>
          <option value="">Tous</option>
          {refs?.sectors.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
        </Select>
      </Field>
      <Field label="Contrat">
        <Select value={params.get("contract_type") ?? ""} onChange={(e) => update("contract_type", e.target.value)}>
          <option value="">Tous</option>
          {refs?.contract_types.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Niveau d'études">
        <Select value={params.get("education_level") ?? ""} onChange={(e) => update("education_level", e.target.value)}>
          <option value="">Tous</option>
          {refs?.education_levels.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </Field>
      <Field label="Date de publication">
        <Select value={params.get("published_since") ?? ""} onChange={(e) => update("published_since", e.target.value)}>
          <option value="">Toutes</option>
          <option value="1">Dernières 24 h</option>
          <option value="7">7 derniers jours</option>
          <option value="30">30 derniers jours</option>
        </Select>
      </Field>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-white px-3.5 py-3 text-sm ring-1 ring-black/10">
        <input
          type="checkbox"
          className="size-4 accent-brand-700"
          checked={params.get("is_remote") === "1"}
          onChange={(e) => update("is_remote", e.target.checked ? "1" : "")}
        />
        Télétravail possible
      </label>

      <Button variant="secondary" className="w-full lg:hidden" onClick={() => document.getElementById("results")?.scrollIntoView()}>
        Voir les résultats
      </Button>
    </div>
  );
}
