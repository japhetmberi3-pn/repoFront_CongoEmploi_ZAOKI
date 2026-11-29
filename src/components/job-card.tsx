import Link from "next/link";
import { BadgeCheck, Banknote, Clock, Laptop, MapPin } from "lucide-react";
import type { JobOffer } from "@/lib/types";
import { formatSalary, timeAgo } from "@/lib/format";
import { Avatar, Badge } from "./ui";

const TYPE_TONE: Record<string, "green" | "amber" | "blue" | "violet" | "neutral"> = {
  job: "green",
  internship: "blue",
  first_job: "amber",
  apprenticeship: "violet",
  mission: "neutral",
};

export function JobCard({ job }: { job: JobOffer }) {
  const salary = formatSalary(job.salary);
  const company = job.company;

  return (
    <Link
      href={`/offres/${job.slug}`}
      className="group relative flex gap-4 rounded-2xl bg-white p-5 ring-1 ring-black/[0.06] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-900/5 hover:ring-brand-600/30"
    >
      <Avatar name={company?.public_name ?? job.title} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-ink group-hover:text-brand-800">{job.title}</h3>
            {company && (
              <p className="mt-0.5 flex items-center gap-1 text-sm text-ink/60">
                {company.public_name}
                {company.is_verified && <BadgeCheck className="size-4 text-brand-600" aria-label="Entreprise vérifiée" />}
              </p>
            )}
          </div>
          <Badge tone={TYPE_TONE[job.type] ?? "neutral"}>{job.type_label}</Badge>
        </div>

        {job.summary && <p className="mt-3 line-clamp-2 text-sm text-ink/65">{job.summary}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-ink/55">
          {(job.city || job.location) && (
            <span className="flex items-center gap-1">
              <MapPin className="size-3.5" /> {job.city?.name ?? job.location}
            </span>
          )}
          {job.is_remote && (
            <span className="flex items-center gap-1">
              <Laptop className="size-3.5" /> Télétravail
            </span>
          )}
          {job.contract_type_label && <span>{job.contract_type_label}</span>}
          {salary && (
            <span className="flex items-center gap-1 text-brand-800">
              <Banknote className="size-3.5" /> {salary}
            </span>
          )}
          {job.published_at && (
            <span className="ml-auto flex items-center gap-1">
              <Clock className="size-3.5" /> {timeAgo(job.published_at)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
