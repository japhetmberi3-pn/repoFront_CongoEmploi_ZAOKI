"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Search, Users } from "lucide-react";
import { api, ApiError, can, errorMessage } from "@/lib/api";
import type { AdminUser, AdminUserDetail, Paginated } from "@/lib/types";
import { ACCOUNT_STATUS_LABELS, MEMBER_ROLE_LABELS, ROLE_LABELS, formatDate, formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { Alert, Avatar, Badge, Button, Card, EmptyState, Field, Input, PageHeader, Pager, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui";

const ROLES = ["candidate", "recruiter", "moderator", "admin"];

function UsersInner() {
  const params = useSearchParams();
  const focusId = Number(params.get("id")) || null;
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState({ q: "", role: "", status: "", with_trashed: "" });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(focusId);
  const { data, loading, error, reload } = useApi<Paginated<AdminUser>>("/admin/users", {
    q: filters.q || undefined,
    role: filters.role || undefined,
    status: filters.status || undefined,
    with_trashed: filters.with_trashed || undefined,
    page,
  });
  const update = (patch: Partial<typeof filters>) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); setOpen(null); };

  return (
    <>
      <PageHeader title="Utilisateurs" subtitle="Comptes, statuts et rôles. Chaque action sensible exige un motif et est tracée." />

      {focusId && !data?.data.some((u) => u.id === focusId) && (
        <Card className="mb-5 p-5">
          <p className="text-sm font-semibold">Utilisateur #{focusId}</p>
          <UserPanel id={focusId} onDone={reload} />
        </Card>
      )}

      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_180px_180px_auto]">
        <form onSubmit={(e) => { e.preventDefault(); update({ q }); }} className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
          <Input className="pl-9" placeholder="Nom ou e-mail…" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>
        <Select value={filters.role} onChange={(e) => update({ role: e.target.value })}>
          <option value="">Tous les rôles</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
        </Select>
        <Select value={filters.status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">Tous les statuts</option>
          {Object.entries(ACCOUNT_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-sm text-ink/70">
          <input type="checkbox" className="size-4 accent-brand-700" checked={!!filters.with_trashed} onChange={(e) => update({ with_trashed: e.target.checked ? "1" : "" })} />
          Inclure supprimés
        </label>
      </div>

      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading && !data ? (
        <Skeleton className="h-72" />
      ) : !data?.data.length ? (
        <EmptyState icon={<Users className="size-6" />} title="Aucun utilisateur" />
      ) : (
        <>
          <p className="mb-3 text-sm text-ink/55">{data.meta.total} compte{data.meta.total > 1 ? "s" : ""}</p>
          <div className="space-y-2">
            {data.data.map((u) => (
              <Card key={u.id} className="p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={u.name} className="size-10 text-sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{u.name}</p>
                    <p className="truncate text-sm text-ink/55">{u.email} · inscrit le {formatDate(u.created_at)}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">{u.roles.map((r) => <Badge key={r}>{ROLE_LABELS[r] ?? r}</Badge>)}</div>
                  <StatusBadge status={u.status} label={ACCOUNT_STATUS_LABELS[u.status]} />
                  <Button size="sm" variant="secondary" onClick={() => setOpen(open === u.id ? null : u.id)}>{open === u.id ? "Fermer" : "Gérer"}</Button>
                </div>
                {open === u.id && <UserPanel id={u.id} onDone={reload} />}
              </Card>
            ))}
          </div>
          <Pager page={data.meta.current_page} lastPage={data.meta.last_page} onPage={(p) => { setPage(p); setOpen(null); }} />
        </>
      )}
    </>
  );
}

function UserPanel({ id, onDone }: { id: number; onDone: () => void }) {
  const { user: me } = useAuth();
  const { data, loading, error: loadError, reload } = useApi<AdminUserDetail>(`/admin/users/${id}`);
  const [reason, setReason] = useState("");
  const [roles, setRoles] = useState<string[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (loadError) return <div className="mt-4"><Alert>{loadError.message}</Alert></div>;
  if (loading || !data) return <Skeleton className="mt-4 h-40" />;
  const u = data.data;
  const self = me?.id === u.id;
  const currentRoles = roles ?? u.roles;

  const run = async (key: string, fn: () => Promise<unknown>, msg: string, refetch = true) => {
    setBusy(key);
    setError(null);
    setDone(null);
    try {
      await fn();
      setDone(msg);
      setReason("");
      if (refetch) await reload();
      onDone();
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const setStatus = (status: "active" | "suspended") =>
    run(status, () => api(`/admin/users/${id}/status`, { method: "PATCH", body: { status, reason } }), status === "active" ? "Compte réactivé." : "Compte suspendu.");
  const saveRoles = () =>
    run("roles", () => api(`/admin/users/${id}/roles`, { method: "PATCH", body: { roles: currentRoles, reason } }), "Rôles mis à jour.");
  const destroy = () => {
    if (!confirm(`Supprimer le compte de ${u.name} ?`)) return;
    run("delete", () => api(`/admin/users/${id}`, { method: "DELETE", body: { reason } }), "Compte supprimé.", false);
  };

  return (
    <div className="mt-4 space-y-5 border-t border-black/[0.06] pt-4 text-sm">
      <dl className="grid gap-3 sm:grid-cols-4">
        <div><dt className="text-ink/50">Téléphone</dt><dd className="font-medium">{u.phone || "—"}</dd></div>
        <div><dt className="text-ink/50">E-mail vérifié</dt><dd className="font-medium">{u.email_verified ? "Oui" : "Non"}</dd></div>
        <div><dt className="text-ink/50">Dernière connexion</dt><dd className="font-medium">{formatDateTime(data.last_login_at)}</dd></div>
        <div><dt className="text-ink/50">CGU acceptées</dt><dd className="font-medium">{data.terms.accepted_at ? `${formatDate(data.terms.accepted_at)} (v${data.terms.version})` : "—"}</dd></div>
        {data.companies.length > 0 && (
          <div className="sm:col-span-4">
            <dt className="text-ink/50">Entreprises</dt>
            <dd className="font-medium">{data.companies.map((c) => `${c.public_name} (${MEMBER_ROLE_LABELS[c.role] ?? c.role})`).join(", ")}</dd>
          </div>
        )}
      </dl>

      {self ? (
        <Alert tone="amber">Vous ne pouvez pas modifier votre propre compte depuis cet écran.</Alert>
      ) : (
        <>
          <Field label="Motif (obligatoire pour toute action)" error={error?.field("reason")}>
            <Textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ex. : comportement frauduleux signalé (signalement #12)" />
          </Field>

          {can(me, "roles.manage") && (
            <div>
              <p className="mb-2 font-medium text-ink/80">Rôles</p>
              <div className="flex flex-wrap gap-3">
                {ROLES.map((r) => (
                  <label key={r} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-4 accent-brand-700"
                      checked={currentRoles.includes(r)}
                      disabled={r === "admin" && !me?.capabilities.is_admin}
                      onChange={(e) => setRoles(e.target.checked ? [...currentRoles, r] : currentRoles.filter((x) => x !== r))}
                    />
                    {ROLE_LABELS[r]}
                  </label>
                ))}
                <Button size="sm" variant="secondary" loading={busy === "roles"} onClick={saveRoles} disabled={!roles}>Enregistrer les rôles</Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {u.status !== "active" && <Button loading={busy === "active"} onClick={() => setStatus("active")}>Réactiver</Button>}
            {u.status !== "suspended" && <Button variant="secondary" loading={busy === "suspended"} onClick={() => setStatus("suspended")}>Suspendre</Button>}
            <Button variant="danger" loading={busy === "delete"} onClick={destroy}>Supprimer le compte</Button>
          </div>
        </>
      )}
      {done && <Alert tone="green">{done}</Alert>}
      {error && !error.field("reason") && <Alert>{errorMessage(error)}</Alert>}
    </div>
  );
}

export default function UsersPage() {
  return (
    <Suspense>
      <UsersInner />
    </Suspense>
  );
}
