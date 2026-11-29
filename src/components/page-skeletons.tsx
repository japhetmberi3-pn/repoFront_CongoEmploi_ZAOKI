import { Skeleton } from "./ui";

// Squelettes affichés instantanément pendant le chargement d'une page (fichiers loading.tsx)

export function ListingSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-busy="true" aria-label="Chargement des offres">
      <Skeleton className="h-10 w-80 max-w-full" />
      <Skeleton className="mt-3 h-5 w-40" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <div className="hidden space-y-4 lg:block">
          <Skeleton className="h-11" />
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}
        </div>
        <div className="grid gap-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Chargement">
      <Skeleton className="h-5 w-32" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="flex gap-5">
            <Skeleton className="size-16 shrink-0" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-9 w-3/4" />
              <Skeleton className="h-5 w-1/3" />
            </div>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[72px]" />)}</div>
          <Skeleton className="mt-8 h-96" />
        </div>
        <div className="space-y-4"><Skeleton className="h-56" /><Skeleton className="h-40" /></div>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-busy="true" aria-label="Chargement">
      <Skeleton className="h-10 w-72 max-w-full" />
      <Skeleton className="mt-3 h-5 w-96 max-w-full" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-40" />)}</div>
    </div>
  );
}
