"use client";

import { Bookmark, BookmarkX } from "lucide-react";
import { api } from "@/lib/api";
import type { JobOffer, Paginated } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { JobCard } from "@/components/job-card";
import { Button, ButtonLink, EmptyState, PageHeader, Skeleton } from "@/components/ui";

export default function SavedJobsPage() {
  const { data, loading, reload } = useApi<Paginated<JobOffer>>("/candidate/saved-jobs");

  const remove = async (id: number) => {
    await api(`/candidate/saved-jobs/${id}`, { method: "DELETE" });
    reload();
  };

  return (
    <>
      <PageHeader title="Offres sauvegardées" subtitle="Retrouvez les offres que vous avez mises de côté." />
      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={<Bookmark className="size-6" />} title="Aucune offre sauvegardée" action={<ButtonLink href="/offres">Parcourir les offres</ButtonLink>}>
          Cliquez sur « Sauvegarder » depuis une offre pour la retrouver ici.
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {data.data.map((job) => (
            <div key={job.id}>
              <JobCard job={job} />
              <div className="mt-1.5 flex justify-end">
                <Button variant="ghost" size="sm" onClick={() => remove(job.id)}>
                  <BookmarkX className="size-4" /> Retirer des favoris
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
