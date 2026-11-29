import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Pagination par liens (pages serveur). `params` = paramètres de recherche courants. */
export function Pagination({
  page,
  lastPage,
  basePath,
  params,
}: {
  page: number;
  lastPage: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (lastPage <= 1) return null;

  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    return `${basePath}${sp.size ? `?${sp}` : ""}`;
  };

  const pages: (number | "…")[] = [];
  for (let p = 1; p <= lastPage; p++) {
    if (p === 1 || p === lastPage || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }

  const item = "grid h-10 min-w-10 place-items-center rounded-xl px-3 text-sm font-semibold";

  return (
    <nav className="mt-10 flex items-center justify-center gap-1.5" aria-label="Pagination">
      {page > 1 && (
        <Link href={href(page - 1)} className={clsx(item, "bg-white ring-1 ring-black/10 hover:bg-black/[0.03]")} aria-label="Page précédente">
          <ChevronLeft className="size-4" />
        </Link>
      )}
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1 text-ink/40">…</span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            className={clsx(item, p === page ? "bg-brand-700 text-white" : "bg-white ring-1 ring-black/10 hover:bg-black/[0.03]")}
            aria-current={p === page ? "page" : undefined}
          >
            {p}
          </Link>
        ),
      )}
      {page < lastPage && (
        <Link href={href(page + 1)} className={clsx(item, "bg-white ring-1 ring-black/10 hover:bg-black/[0.03]")} aria-label="Page suivante">
          <ChevronRight className="size-4" />
        </Link>
      )}
    </nav>
  );
}
