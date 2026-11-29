import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, Building2, Globe, Mail, MapPin, Phone, Users } from "lucide-react";
import { apiSafe } from "@/lib/api";
import type { Company, JobOffer } from "@/lib/types";
import { JobCard } from "@/components/job-card";
import { ReportButton } from "@/components/report-button";
import { ShareButtons } from "@/components/share-buttons";
import { type SeoBlock, seoMetadata, SeoJsonLd } from "@/lib/seo";
import { RichText } from "@/components/rich-text";
import { WhatsAppIcon } from "@/components/brand-icons";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui";

type Props = { params: Promise<{ slug: string }> };

// L'API renvoie l'entreprise, ses offres en ligne et le bloc SEO en une seule réponse
const getCompany = (slug: string) =>
  apiSafe<{ data: Company; jobs: { data: JobOffer[] } | JobOffer[]; seo?: SeoBlock }>(`/companies/${encodeURIComponent(slug)}`, { revalidate: 300 });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const res = await getCompany(slug);
  if (!res) return { title: "Entreprise introuvable", robots: { index: false } };
  if (res.seo) return seoMetadata(res.seo);
  return { title: res.data.public_name };
}

export default async function CompanyPage({ params }: Props) {
  const { slug } = await params;
  const res = await getCompany(slug);
  if (!res) notFound();
  const c = res.data;
  const jobs = Array.isArray(res.jobs) ? res.jobs : (res.jobs?.data ?? []);

  return (
    <>
      <SeoJsonLd seo={res.seo} />
      <section className="relative overflow-hidden bg-brand-900">
        <div className="flag-band absolute inset-x-0 bottom-0 h-1" />
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-4 py-14 sm:px-6">
          <Avatar name={c.public_name} className="size-20 text-2xl ring-4 ring-white/10" />
          <div className="text-white">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{c.public_name}</h1>
              {c.is_verified && (
                <Badge tone="green">
                  <BadgeCheck className="size-3.5" /> Vérifiée
                </Badge>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/65">
              {c.sector && <span className="flex items-center gap-1.5"><Building2 className="size-4" /> {c.sector.name}</span>}
              {c.city && <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {c.city.name}</span>}
              {c.size_range && <span className="flex items-center gap-1.5"><Users className="size-4" /> {c.size_range} salariés</span>}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_320px]">
        <div>
          {c.description && (
            <Card className="mb-8 p-6 sm:p-8">
              <h2 className="mb-3 text-lg font-semibold">À propos</h2>
              <RichText text={c.description} />
            </Card>
          )}
          <h2 className="mb-4 font-display text-2xl font-semibold">
            Offres en cours <span className="text-ink/40">({jobs.length})</span>
          </h2>
          {jobs.length > 0 ? (
            <div className="grid gap-3">
              {jobs.map((j) => (
                <JobCard key={j.id} job={{ ...j, company: j.company ?? c }} />
              ))}
            </div>
          ) : (
            <EmptyState title="Aucune offre en cours">Cette entreprise n&apos;a pas d&apos;offre publiée actuellement.</EmptyState>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="space-y-3 p-6 text-sm">
            <h2 className="font-semibold">Contact</h2>
            {c.address && <p className="flex gap-2 text-ink/70"><MapPin className="size-4 shrink-0" /> {c.address}</p>}
            {c.email && <a href={`mailto:${c.email}`} className="flex gap-2 text-ink/70 hover:text-brand-800"><Mail className="size-4" /> {c.email}</a>}
            {c.phone && <a href={`tel:${c.phone}`} className="flex gap-2 text-ink/70 hover:text-brand-800"><Phone className="size-4" /> {c.phone}</a>}
            {c.whatsapp_link && (
              <a
                href={`${c.whatsapp_link}?text=${encodeURIComponent(`Bonjour ${c.public_name}, je vous contacte via ZAOKI.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-whatsapp font-semibold text-white hover:bg-whatsapp-dark"
              >
                <WhatsAppIcon className="size-4" /> Écrire sur WhatsApp
              </a>
            )}
            {c.website && (
              <a href={c.website} target="_blank" rel="noopener noreferrer" className="flex gap-2 text-ink/70 hover:text-brand-800">
                <Globe className="size-4" /> {c.website.replace(/^https?:\/\//, "")}
              </a>
            )}
          </Card>
          <Card className="mt-4 p-5">
            <ShareButtons path={`/entreprises/${c.slug}`} text={`${c.public_name} recrute sur ZAOKI`} title="Partager cette entreprise" />
          </Card>
          <div className="mt-4 px-1">
            <ReportButton type="company" id={c.id} label="Signaler cette entreprise" />
          </div>
        </aside>
      </div>
    </>
  );
}
