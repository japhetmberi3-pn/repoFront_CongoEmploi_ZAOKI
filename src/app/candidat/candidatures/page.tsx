"use client";

import { useState } from "react";
import clsx from "clsx";
import { Send } from "lucide-react";
import type { Application, Paginated } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { ApplicationRow } from "@/components/application-row";
import { ButtonLink, EmptyState, PageHeader, Skeleton } from "@/components/ui";

const TABS = [
  { key: "all", label: "Toutes", match: () => true },
  { key: "active", label: "En cours", match: (a: Application) => !a.is_final },
  { key: "accepted", label: "Retenues", match: (a: Application) => a.status === "accepted" },
  { key: "closed", label: "Terminées", match: (a: Application) => ["rejected", "withdrawn"].includes(a.status) },
];

export default function ApplicationsPage() {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState("all");
  const { data, loading } = useApi<Paginated<Application>>("/candidate/applications", { page });
  const filter = TABS.find((t) => t.key === tab)!.match;
  const items = (data?.data ?? []).filter(filter);

  return (
    <>
      <PageHeader title="Mes candidatures" subtitle={data ? `${data.meta.total} candidature(s) au total` : undefined} />
      <div className="mb-5 flex gap-1 rounded-xl bg-black/[0.04] p-1 sm:inline-flex">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={clsx(
              "flex-1 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition",
              tab === t.key ? "bg-white shadow-sm" : "text-ink/55 hover:text-ink",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={<Send className="size-6" />} title="Rien à afficher ici" action={<ButtonLink href="/offres">Trouver une offre</ButtonLink>} />
      ) : (
        <div className="space-y-3">{items.map((a) => <ApplicationRow key={a.id} app={a} />)}</div>
      )}
      {data && data.meta.last_page > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold ring-1 ring-black/10 disabled:opacity-40">Précédent</button>
          <span className="px-3 py-2 text-sm text-ink/60">{page} / {data.meta.last_page}</span>
          <button disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold ring-1 ring-black/10 disabled:opacity-40">Suivant</button>
        </div>
      )}
    </>
  );
}
