"use client";

import { useState } from "react";
import { ScrollText } from "lucide-react";
import type { AuditLog, LaravelPage } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { Alert, Button, Card, EmptyState, Field, Input, PageHeader, Pager, Skeleton } from "@/components/ui";

const json = (v: unknown) => (v && Object.keys(v as object).length ? JSON.stringify(v, null, 2) : null);

export default function AuditLogPage() {
  const [form, setForm] = useState({ action: "", from: "", to: "" });
  const [filters, setFilters] = useState(form);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(null);
  const { data, loading, error } = useApi<LaravelPage<AuditLog>>("/admin/audit-logs", {
    action: filters.action || undefined,
    from: filters.from || undefined,
    to: filters.to ? `${filters.to} 23:59:59` : undefined,
    page,
  });

  return (
    <>
      <PageHeader title="Journal d'audit" subtitle="Toutes les opérations sensibles effectuées par l'équipe." />
      <form
        onSubmit={(e) => { e.preventDefault(); setPage(1); setFilters(form); }}
        className="mb-5 grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.06] sm:grid-cols-[1fr_170px_170px_auto] sm:items-end"
      >
        <Field label="Action (préfixe)"><Input placeholder="ex. user., company., job_offer." value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} /></Field>
        <Field label="Du"><Input type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></Field>
        <Field label="Au"><Input type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></Field>
        <Button type="submit">Filtrer</Button>
      </form>

      {error ? (
        <Alert>{error.message}</Alert>
      ) : loading && !data ? (
        <Skeleton className="h-72" />
      ) : !data?.data.length ? (
        <EmptyState icon={<ScrollText className="size-6" />} title="Aucune entrée" />
      ) : (
        <>
          <Card className="divide-y divide-black/[0.06]">
            {data.data.map((log) => {
              const oldV = json(log.old_values);
              const newV = json(log.new_values);
              return (
                <div key={log.id} className="p-4 text-sm">
                  <button type="button" onClick={() => setOpen(open === log.id ? null : log.id)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-left">
                    <code className="rounded-md bg-black/[0.05] px-2 py-0.5 text-xs font-semibold">{log.action}</code>
                    <span className="text-ink/70">{log.user?.name ?? "Système"}</span>
                    {log.auditable_type && <span className="text-ink/45">{log.auditable_type} #{log.auditable_id}</span>}
                    <span className="ml-auto text-xs text-ink/45">{formatDateTime(log.created_at)}</span>
                    {log.reason && <span className="w-full text-ink/60">Motif : {log.reason}</span>}
                  </button>
                  {open === log.id && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div><p className="mb-1 text-xs font-semibold text-ink/50">Avant</p><pre className="max-h-64 overflow-auto rounded-lg bg-paper p-3 text-xs">{oldV ?? "—"}</pre></div>
                      <div><p className="mb-1 text-xs font-semibold text-ink/50">Après</p><pre className="max-h-64 overflow-auto rounded-lg bg-paper p-3 text-xs">{newV ?? "—"}</pre></div>
                      <p className="text-xs text-ink/45 sm:col-span-2">IP : {log.ip_address ?? "—"}{log.user && ` · ${log.user.email}`}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
          <Pager page={data.current_page} lastPage={data.last_page} onPage={setPage} />
        </>
      )}
    </>
  );
}
