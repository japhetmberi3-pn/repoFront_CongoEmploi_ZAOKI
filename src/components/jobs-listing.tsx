import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { apiSafe } from "@/lib/api";
import type { JobOffer, Paginated, References } from "@/lib/types";
import { type SeoBlock, seoMetadata, SeoJsonLd } from "@/lib/seo";
import { listingHref, type ListingParams } from "@/lib/listing";
import { JobCard } from "./job-card";
import { JobFilters } from "./job-filters";
import { Pagination } from "./pagination";
import { ButtonLink, EmptyState } from "./ui";

type JobsResponse = Paginated<JobOffer> & { seo?: SeoBlock };

/** Même requête pour la page et ses métadonnées : Next la déduplique (cache fetch). */
function fetchJobs(filters: ListingParams) {
  return apiSafe<JobsResponse>("/jobs", {
    query: {
      q: filters.q,
      city: filters.city,
      sector: filters.sector,
      type: filters.type,
      contract_type: filters.contract_type,
      education_level: filters.education_level,
      published_since: filters.published_since,
      is_remote: filters.is_remote,
      sort: filters.q ? "relevance" : "recent",
      per_page: 15,
      page: Math.max(1, Number(filters.page) || 1),
    },
    revalidate: 30,
  });
}

export async function listingMetadata(filters: ListingParams): Promise<Metadata> {
  const res = await fetchJobs(filters);
  if (res?.seo) return seoMetadata(res.seo);
  return { title: "Offres d'emploi et de stage au Congo" };
}

/**
 * Liste d'offres filtrée. `fixed` = critère de la page d'atterrissage (ville, type ou secteur),
 * `sp` = paramètres d'URL supplémentaires (page, ou filtres ajoutés par l'utilisateur).
 */
export async function JobsListing({ fixed = {}, sp }: { fixed?: Record<string, string>; sp: ListingParams }) {
  const filters = { ...sp, ...fixed };
  const [jobs, refs] = await Promise.all([
    fetchJobs(filters),
    apiSafe<{ data: References }>("/references", { revalidate: 3600 }),
  ]);

  const heading = jobs?.seo?.heading ?? "Toutes les offres";
  const basePath = listingHref({ ...fixed }).split("?")[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <SeoJsonLd seo={jobs?.seo} />
      <div className="mb-8">
        <h1 className="font-display text-4xl font-semibold tracking-tight">{heading}</h1>
        <p className="mt-2 text-ink/60">
          {jobs
            ? `${jobs.meta.total} offre${jobs.meta.total > 1 ? "s" : ""}${filters.q ? ` pour « ${filters.q} »` : ""}`
            : "Recherche dans les offres publiées au Congo"}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Suspense>
            <JobFilters refs={refs?.data ?? null} fixed={fixed} />
          </Suspense>
        </aside>

        <section id="results">
          {!jobs ? (
            <EmptyState title="Service momentanément indisponible">
              Impossible de charger les offres. Vérifiez que l&apos;API ZAOKI est démarrée.
            </EmptyState>
          ) : jobs.data.length === 0 ? (
            <EmptyState
              icon={<SearchX className="size-6" />}
              title="Aucune offre ne correspond"
              action={<ButtonLink href="/offres" variant="secondary">Voir toutes les offres</ButtonLink>}
            >
              Essayez d&apos;élargir votre recherche ou de retirer quelques filtres.
            </EmptyState>
          ) : (
            <>
              <div className="grid gap-3">
                {jobs.data.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
              <Pagination page={jobs.meta.current_page} lastPage={jobs.meta.last_page} basePath={basePath} params={sp} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
