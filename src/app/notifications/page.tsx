"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import clsx from "clsx";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";
import type { AppNotification } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { Button, EmptyState, PageHeader, Skeleton, Spinner } from "@/components/ui";

/** Transforme une URL absolue du frontend (envoyée par l'API) en chemin interne. */
function internalPath(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url, window.location.origin);
    return u.pathname + u.search;
  } catch {
    return null;
  }
}

/** Destination par défaut quand la notification n'a pas de lien (ex. justificatif à renouveler). */
const FALLBACK_LINKS: Record<string, string> = {
  document_to_renew: "/recruteur/entreprise",
  moderation_decision: "/recruteur/offres",
  profile_reminder: "/candidat/cv",
  subscription_requested: "/recruteur/abonnement",
  subscription_status: "/recruteur/abonnement",
  subscription_expiring: "/recruteur/abonnement",
  security_alert: "/compte",
  account_registered: "/compte",
};

/** Notifications envoyées automatiquement par la plateforme (relances, échéances). */
const AUTOMATIC = new Set(["job_expiring", "draft_reminder", "interview_reminder", "interview_unanswered", "document_to_renew", "profile_reminder", "subscription_expiring"]);

export default function NotificationsPage() {
  const { user, loading: authLoading, refresh } = useAuth();
  const router = useRouter();
  const { data, loading, reload } = useApi<{ data: AppNotification[]; meta: { unread: number } }>(user ? "/notifications" : null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/connexion?next=/notifications");
  }, [authLoading, user, router]);

  if (authLoading || !user) return <div className="grid min-h-[50vh] place-items-center"><Spinner className="size-8 text-brand-700" /></div>;

  const markAll = async () => {
    await api("/notifications/read-all", { method: "POST" });
    reload();
    refresh();
  };

  const open = async (n: AppNotification) => {
    if (!n.read_at) {
      api(`/notifications/${n.id}/read`, { method: "POST" }).then(() => refresh());
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Notifications"
        subtitle={data ? `${data.meta.unread} non lue(s)` : undefined}
        actions={data && data.meta.unread > 0 ? <Button variant="secondary" size="sm" onClick={markAll}><CheckCheck className="size-4" /> Tout marquer comme lu</Button> : null}
      />
      {loading ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : !data?.data.length ? (
        <EmptyState icon={<Bell className="size-6" />} title="Aucune notification">Vous serez prévenu·e ici de chaque nouveauté.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {data.data.map((n) => {
            const href = internalPath(n.action_url) ?? FALLBACK_LINKS[n.type] ?? null;
            const body = (
              <div className={clsx("flex gap-4 rounded-2xl p-4 ring-1 transition", n.read_at ? "bg-white/60 ring-black/[0.05]" : "bg-white ring-brand-600/20 shadow-sm")}>
                <span className={clsx("mt-1.5 size-2.5 shrink-0 rounded-full", n.read_at ? "bg-transparent" : "bg-clay-500")} />
                <div className="min-w-0 flex-1">
                  <p className={clsx("text-sm", n.read_at ? "text-ink/70" : "font-semibold")}>{n.title}</p>
                  {n.body && <p className="mt-0.5 text-sm text-ink/60">{n.body}</p>}
                  <p className="mt-1 text-xs text-ink/40">
                    {timeAgo(n.created_at)}
                    {AUTOMATIC.has(n.type) && <span className="ml-2 rounded-full bg-black/[0.05] px-2 py-0.5 text-ink/50">Rappel automatique</span>}
                  </p>
                </div>
              </div>
            );
            return (
              <li key={n.id} onClick={() => open(n)}>
                {href ? <Link href={href}>{body}</Link> : body}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
