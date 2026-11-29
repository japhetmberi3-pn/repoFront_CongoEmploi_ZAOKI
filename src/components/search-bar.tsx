"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { Button } from "./ui";

/** Barre de recherche principale (accueil). */
export function SearchBar({ cities }: { cities: { name: string; slug: string }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (city) params.set("city", city);
    router.push(`/offres${params.size ? `?${params}` : ""}`);
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-black/20 sm:flex-row sm:items-center"
    >
      <label className="flex flex-1 items-center gap-3 px-3">
        <Search className="size-5 shrink-0 text-brand-700" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Métier, compétence, entreprise…"
          className="h-12 w-full bg-transparent text-ink placeholder:text-ink/40 focus:outline-none"
        />
      </label>
      <div className="hidden h-8 w-px bg-black/10 sm:block" />
      <label className="flex items-center gap-3 px-3 sm:w-56">
        <MapPin className="size-5 shrink-0 text-brand-700" />
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="h-12 w-full bg-transparent text-ink focus:outline-none"
        >
          <option value="">Tout le Congo</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" size="lg" variant="sun" className="sm:px-8">
        Rechercher
      </Button>
    </form>
  );
}
