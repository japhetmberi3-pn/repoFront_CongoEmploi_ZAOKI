import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Briefcase,
  CalendarClock,
  Globe,
  GraduationCap,
  Laptop,
  MapPin,
  Users,
} from "lucide-react";
import { apiWithStatus } from "@/lib/api";
import type { JobOffer } from "@/lib/types";
import { EDUCATION_LABELS, formatDate, formatSalary, timeAgo } from "@/lib/format";
import { ApplyPanel } from "@/components/apply-panel";
import { ReportButton } from "@/components/report-button";
import { ShareButtons } from "@/components/share-buttons";
import { type SeoBlock, seoMetadata, SeoJsonLd } from "@/lib/seo";
import { RichText } from "@/components/rich-text";
import { JobCard } from "@/components/job-card";
import { cityHref } from "@/lib/listing";
import { Avatar, Badge, ButtonLink, Card } from "@/components/ui";

type Props = { params: Promise<{ slug: string }> };

type Gone = {
  message: string;
  data: { slug: string; title: string; company: { public_name: string; slug: string }; city: { id: number; name: string; slug: string } | null; closed_at: string | null };
  similar: { data: JobOffer[] } | JobOffer[];
  seo: SeoBlock;
};

/** 200 : offre ouverte · 410 : offre clôturée/expirée (avec offres similaires) · sinon introuvable. */
async function getJob(slug: string) {
  const res = await apiWithStatus<{ data: JobOffer; seo?: SeoBlock } | Gone>(`/jobs/${encodeURIComponent(slug)}`, 60);
  if (res.status === 200 && res.body) return { kind: "open" as const, ...(res.body as { data: JobOffer; seo?: SeoBlock }) };
  if (res.status === 410 && res.body) return { kind: "gone" as const, ...(res.body as Gone) };
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const res = await getJob(slug);
  if (!res) return { title: "Offre introuvable", robots: { index: false } };
  if (res.seo) return seoMetadata(res.seo);
  return { title: res.data.title };
}

export default async function JobPage({ params }: Props) {
  const { slug } = await params;
  const res = await getJob(slug);
  if (!res) notFound();
  if (res.kind === "gone") return <ClosedJob gone={res} />;
  const job = res.data;
  const company = job.company;
  const salary = formatSalary(job.salary);

  const facts = [
    { icon: Briefcase, label: "Contrat", value: job.contract_type_label ?? job.type_label },
    { icon: MapPin, label: "Lieu", value: [job.city?.name, job.location].filter(Boolean).join(" · ") || "Non précisé" },
    salary && { icon: Banknote, label: "Rémunération", value: salary },
    job.education_level && { icon: GraduationCap, label: "Niveau", value: EDUCATION_LABELS[job.education_level] },
    job.min_experience_years != null && {
      icon: CalendarClock,
      label: "Expérience",
      value: job.min_experience_years === 0 ? "Débutant accepté" : `${job.min_experience_years} an${job.min_experience_years > 1 ? "s" : ""} minimum`,
    },
    job.positions > 1 && { icon: Users, label: "Postes", value: `${job.positions} postes` },
    job.is_remote && { icon: Laptop, label: "Télétravail", value: "Possible" },
  ].filter(Boolean) as { icon: typeof Briefcase; label: string; value: string }[];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <SeoJsonLd seo={res.seo} />
      <Link href="/offres" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-ink">
        <ArrowLeft className="size-4" /> Retour aux offres
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <article>
          <div className="flex flex-wrap items-start gap-5">
            <Avatar name={company?.public_name ?? job.title} className="size-16 text-xl" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-2">
                <Badge tone="green">{job.type_label}</Badge>
                {!job.is_open && <Badge tone="red">Candidatures closes</Badge>}
              </div>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{job.title}</h1>
              {company && (
                <Link
                  href={`/entreprises/${company.slug}`}
                  className="mt-2 inline-flex items-center gap-1.5 font-medium text-ink/70 hover:text-brand-800"
                >
                  {company.public_name}
                  {company.is_verified && <BadgeCheck className="size-4 text-brand-600" />}
                </Link>
              )}
              <p className="mt-1 text-sm text-ink/50">
                Publiée {timeAgo(job.published_at)}
                {job.expires_at && ` · expire le ${formatDate(job.expires_at)}`}
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.06]">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-ink/50">{label}</p>
                  <p className="truncate text-sm font-semibold">{value}</p>
                </div>
              </div>
            ))}
          </div>

          <Card className="mt-8 p-6 sm:p-8">
            <h2 className="mb-4 text-lg font-semibold">Description du poste</h2>
            <RichText text={job.description} />

            {job.skills && job.skills.length > 0 && (
              <>
                <h2 className="mb-3 mt-8 text-lg font-semibold">Compétences recherchées</h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-full bg-paper px-3 py-1 text-sm font-medium text-ink/80 ring-1 ring-black/[0.08]"
                    >
                      {s.name}
                      {s.is_required && <span className="ml-1 text-clay-600">*</span>}
                    </span>
                  ))}
                </div>
              </>
            )}
          </Card>
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <ApplyPanel job={job} />

          <Card className="p-5">
            <ShareButtons
              path={`/offres/${job.slug}`}
              text={`Offre : ${job.title}${company ? ` chez ${company.public_name}` : ""}${job.city ? ` (${job.city.name})` : ""} — sur ZAOKI`}
              title="Partager cette offre à un proche"
            />
          </Card>

          {company && (
            <Card className="p-6">
              <div className="flex items-center gap-3">
                <Avatar name={company.public_name} className="size-11 text-sm" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate font-semibold">
                    {company.public_name}
                    {company.is_verified && <BadgeCheck className="size-4 shrink-0 text-brand-600" />}
                  </p>
                  {company.city && <p className="text-sm text-ink/55">{company.city.name}</p>}
                </div>
              </div>
              {company.description && <p className="mt-4 line-clamp-4 text-sm text-ink/65">{company.description}</p>}
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                <Link href={`/entreprises/${company.slug}`} className="font-semibold text-brand-700 hover:underline">
                  Voir l&apos;entreprise
                </Link>
                {company.website && (
                  <a href={company.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ink/60 hover:text-ink">
                    <Globe className="size-3.5" /> Site web
                  </a>
                )}
              </div>
            </Card>
          )}

          <div className="px-1">
            <ReportButton type="job_offer" id={job.id} label="Signaler cette offre" />
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Offre expirée ou clôturée (410) : on garde la page utile en proposant des offres proches. */
function ClosedJob({ gone }: { gone: Gone }) {
  const similar = Array.isArray(gone.similar) ? gone.similar : gone.similar.data;
  const { data } = gone;
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SeoJsonLd seo={gone.seo} />
      <Link href="/offres" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-ink">
        <ArrowLeft className="size-4" /> Toutes les offres
      </Link>
      <Card className="mt-6 p-8 text-center">
        <Badge tone="neutral">Offre clôturée</Badge>
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">{data.title}</h1>
        <p className="mt-2 text-ink/60">
          <Link href={`/entreprises/${data.company.slug}`} className="font-medium hover:text-brand-800">{data.company.public_name}</Link>
          {data.city && ` · ${data.city.name}`}
        </p>
        <p className="mt-4 text-ink/70">
          {gone.message}
          {data.closed_at && ` Elle a été clôturée le ${formatDate(data.closed_at)}.`}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {data.city && <ButtonLink href={cityHref(data.city.slug)}>Offres à {data.city.name}</ButtonLink>}
          <ButtonLink href={`/entreprises/${data.company.slug}`} variant="secondary">Autres offres de {data.company.public_name}</ButtonLink>
        </div>
      </Card>
      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-semibold">Offres similaires</h2>
          <div className="grid gap-3">
            {similar.map((j) => <JobCard key={j.id} job={j} />)}
          </div>
        </section>
      )}
    </div>
  );
}
