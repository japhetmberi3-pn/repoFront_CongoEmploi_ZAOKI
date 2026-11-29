import { ImageResponse } from "next/og";
import { apiWithStatus } from "@/lib/api";
import type { JobOffer } from "@/lib/types";
import { OG_SIZE, OgCard } from "@/lib/og";

export const alt = "Offre d'emploi sur ZAOKI";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function JobImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const res = await apiWithStatus<{ data: JobOffer }>(`/jobs/${encodeURIComponent(slug)}`, 300);
  const job = res.body?.data;
  if (!job) return new ImageResponse(<OgCard eyebrow="Offre" title="Offre introuvable" />, size);
  if (res.status === 410) {
    return new ImageResponse(<OgCard eyebrow="Offre clôturée" title={job.title} footer={job.company?.public_name} />, size);
  }

  const where = [job.city?.name, job.is_remote ? "Télétravail possible" : null].filter(Boolean).join(" · ");
  return new ImageResponse(
    <OgCard
      eyebrow={`${job.type_label}${job.contract_type_label ? ` · ${job.contract_type_label}` : ""}`}
      title={job.title.length > 90 ? `${job.title.slice(0, 88)}…` : job.title}
      footer={[job.company?.public_name, where].filter(Boolean).join(" — ")}
    />,
    size,
  );
}
