import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Application } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Avatar, StatusBadge } from "./ui";

/** Ligne de candidature côté candidat. */
export function ApplicationRow({ app }: { app: Application }) {
  const job = app.job_offer;
  return (
    <Link
      href={`/candidat/candidatures/${app.id}`}
      className="group flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/[0.06] transition hover:ring-brand-600/30"
    >
      <Avatar name={job?.company?.public_name ?? job?.title ?? "?"} className="size-11 text-sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold group-hover:text-brand-800">{job?.title ?? "Offre supprimée"}</p>
        <p className="truncate text-sm text-ink/55">
          {job?.company?.public_name}
          {job?.city && ` · ${job.city.name}`} · envoyée le {formatDate(app.created_at)}
        </p>
      </div>
      <StatusBadge status={app.status} label={app.status_label} />
      <ChevronRight className="size-4 text-ink/30" />
    </Link>
  );
}
