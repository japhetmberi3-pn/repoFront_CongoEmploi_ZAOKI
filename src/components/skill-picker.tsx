"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import type { Reference } from "@/lib/types";
import { Input } from "./ui";

/** Sélecteur de compétences avec autocomplétion sur /references/skills. */
export function SkillPicker({ value, onChange }: { value: Reference[]; onChange: (s: Reference[]) => void }) {
  const [q, setQ] = useState("");
  const [suggestions, setSuggestions] = useState<Reference[]>([]);

  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => {
      api<{ data: Reference[] }>("/references/skills", { query: { q: q.trim() }, token: null })
        .then((r) => setSuggestions(r.data))
        .catch(() => setSuggestions([]));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const add = (s: Reference) => {
    if (!value.some((v) => v.name.toLowerCase() === s.name.toLowerCase()) && value.length < 20) onChange([...value, s]);
    setQ("");
    setSuggestions([]);
  };

  const visible = q.trim().length >= 2 ? suggestions.filter((s) => !value.some((v) => v.id === s.id)) : [];

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        {value.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-3 pr-1.5 text-sm font-medium text-brand-800 ring-1 ring-brand-200">
            {s.name}
            <button type="button" onClick={() => onChange(value.filter((v) => v.name !== s.name))} className="rounded-full p-0.5 hover:bg-brand-100" aria-label={`Retirer ${s.name}`}>
              <X className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
      <div className="relative">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && q.trim()) {
              e.preventDefault();
              add({ id: -Date.now(), name: q.trim() });
            }
          }}
          placeholder="Tapez une compétence puis Entrée…"
        />
        {visible.length > 0 && (
          <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-xl bg-white p-1 shadow-xl ring-1 ring-black/[0.08]">
            {visible.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => add(s)} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-50">
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

