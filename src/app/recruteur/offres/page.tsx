"use client";

import Link from "next/link";
import { useState } from "react";
import clsx from "clsx";
import { ArrowRight, Eye, FilePlus2, ListChecks, Users } from "lucide-react";
import type { JobOffer, Paginated } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Badge, ButtonLink, Card, EmptyState, PageHeader, Skeleton, StatusBadge } from "@/components/ui";
import { daysUntil, draftPurgeDate, expiringSoon, inDays } from "@/lib/automation";

const TABS = [
  { key: "", label: "Toutes" },
  { key: "draft", label: "Brouillons" },
  { key: "pending", label: "En modération" },
  { key: "published", label: "Publiées" },
  { key: "rejected", label: "Rejetées" },
  { key: "closed", label: "Clôturées" },
];

export default function RecruiterJobsPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading } = useApi<Paginated<JobOffer>>("/recruiter/jobs", { status: status || undefined, page });

  return (
    <>
      <PageHeader title="Mes offres" actions={<ButtonLink href="/recruteur/offres/nouvelle"><FilePlus2 className="size-4" /> Nouvelle offre</ButtonLink>} />
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-black/[0.04] p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => { setStatus(t.key); setPage(1); }}
            className={clsx("shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition", status === t.key ? "bg-white shadow-sm" : "text-ink/55 hover:text-ink")}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-72" />
      ) : !data?.data.length ? (
        <EmptyState icon={<ListChecks className="size-6" />} title="Aucune offre dans cette catégorie" />
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[1fr_130px_90px_90px_160px_20px] gap-4 border-b border-black/[0.06] bg-paper px-5 py-3 text-xs font-semibold uppercase tracking-wide text-ink/45 md:grid">
            <span>Offre</span><span>Créée le</span><span>Vues</span><span>Candidats</span><span>Statut</span><span />
          </div>
          {data.data.map((j) => (
            <Link key={j.id} href={`/recruteur/offres/${j.id}`} className="group grid items-center gap-2 border-b border-black/[0.04] px-5 py-4 last:border-0 hover:bg-black/[0.015] md:grid-cols-[1fr_130px_90px_90px_160px_20px] md:gap-4">
              <div className="min-w-0">
                <p className="truncate font-semibold group-hover:text-brand-800">{j.title}</p>
                <p className="truncate text-sm text-ink/50">{j.company?.public_name} · {j.type_label}</p>
              </div>
              <span className="text-sm text-ink/60">{formatDate(j.created_at)}</span>
              <span className="text-sm text-ink/60"><Eye className="mr-1 inline size-3.5" />{j.views_count ?? 0}</span>
              <span className="text-sm text-ink/60"><Users className="mr-1 inline size-3.5" />{j.applications_count ?? 0}</span>
              <span className="flex flex-wrap gap-1">
                <StatusBadge status={j.status} label={j.status_label} />
                {expiringSoon(j) !== null && <Badge tone="amber">Expire {inDays(expiringSoon(j)!)}</Badge>}
                {(() => {
                  const purge = draftPurgeDate(j);
                  const left = purge ? daysUntil(purge.toISOString()) : null;
                  return left !== null && left <= 60 ? <Badge tone="red">Suppression {inDays(left)}</Badge> : null;
                })()}
              </span>
              <ArrowRight className="hidden size-4 text-ink/30 md:block" />
            </Link>
          ))}
        </Card>
      )}
      {data && data.meta.last_page > 1 && (
        <div className="mt-6 flex justify-center gap-2 text-sm">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl bg-white px-4 py-2 font-semibold ring-1 ring-black/10 disabled:opacity-40">Précédent</button>
          <span className="px-3 py-2 text-ink/60">{page} / {data.meta.last_page}</span>
          <button disabled={page >= data.meta.last_page} onClick={() => setPage(page + 1)} className="rounded-xl bg-white px-4 py-2 font-semibold ring-1 ring-black/10 disabled:opacity-40">Suivant</button>
        </div>
      )}
    </>
  );
}
