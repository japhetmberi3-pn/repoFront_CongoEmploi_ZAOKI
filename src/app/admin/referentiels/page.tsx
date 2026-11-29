"use client";

import { useState } from "react";
import { Check, Pencil, Plus, X } from "lucide-react";
import { api, ApiError, can, errorMessage } from "@/lib/api";
import type { RefItem, Setting } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { Alert, Badge, Button, Card, Field, Input, PageHeader, Select, Skeleton, Tabs } from "@/components/ui";

type RefType = "cities" | "departments" | "sectors" | "skills";
type TabKey = RefType | "settings";

const TABS: { value: TabKey; label: string }[] = [
  { value: "cities", label: "Villes" },
  { value: "departments", label: "Départements" },
  { value: "sectors", label: "Secteurs" },
  { value: "skills", label: "Compétences" },
  { value: "settings", label: "Paramètres" },
];

export default function ReferencesAdminPage() {
  const { user } = useAuth();
  const canRefs = can(user, "references.manage");
  const canSettings = can(user, "settings.manage");
  const tabs = TABS.filter((t) => (t.value === "settings" ? canSettings : canRefs));
  const [tab, setTab] = useState<TabKey>(tabs[0]?.value ?? "cities");

  return (
    <>
      <PageHeader title="Référentiels et paramètres" subtitle="Listes utilisées dans les formulaires et réglages de la plateforme." />
      <div className="mb-5"><Tabs value={tab} options={tabs} onChange={setTab} /></div>
      {tab === "settings" ? <SettingsTab /> : <RefTab key={tab} type={tab} />}
    </>
  );
}

/* ------------------------------------------------------------------ Référentiels */

function RefTab({ type }: { type: RefType }) {
  const { data, loading, error, setData } = useApi<{ data: RefItem[] }>(`/admin/references/${type}`);
  const departments = useApi<{ data: RefItem[] }>(type === "cities" ? "/admin/references/departments" : null);
  const [filter, setFilter] = useState("");
  const [name, setName] = useState("");
  const [deptId, setDeptId] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<ApiError | null>(null);
  const flag = type === "skills" ? "is_validated" : "is_active";
  const flagLabel = type === "skills" ? ["Validée", "À valider"] : ["Active", "Désactivée"];

  const replace = (item: RefItem) => setData((d) => (d ? { data: d.data.map((x) => (x.id === item.id ? item : x)) } : d));

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      const { data: item } = await api<{ data: RefItem }>(`/admin/references/${type}`, {
        method: "POST",
        body: { name, department_id: deptId ? Number(deptId) : null, [flag]: true },
      });
      setData((d) => ({ data: [...(d?.data ?? []), item].sort((a, b) => a.name.localeCompare(b.name)) }));
      setName("");
    } catch (err) {
      setFormError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <Alert>{error.message}</Alert>;
  if (loading && !data) return <Skeleton className="h-72" />;

  const items = (data?.data ?? []).filter((i) => i.name.toLowerCase().includes(filter.toLowerCase()));
  const deptName = (id?: number | null) => departments.data?.data.find((d) => d.id === id)?.name;

  return (
    <>
      <Card className="mb-4 p-4">
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
          <Field label="Ajouter" error={formError?.field("name")}><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom" /></Field>
          {type === "cities" ? (
            <Field label="Département" error={formError?.field("department_id")}>
              <Select required value={deptId} onChange={(e) => setDeptId(e.target.value)}>
                <option value="">Choisir…</option>
                {departments.data?.data.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          ) : <span />}
          <Button type="submit" loading={busy}><Plus className="size-4" /> Ajouter</Button>
        </form>
        {formError && Object.keys(formError.errors).length === 0 && <div className="mt-3"><Alert>{formError.message}</Alert></div>}
      </Card>

      <div className="mb-3 flex items-center justify-between gap-3">
        <Input className="max-w-xs" placeholder="Filtrer…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <span className="text-sm text-ink/50">{items.length} élément(s)</span>
      </div>
      <Card className="divide-y divide-black/[0.06]">
        {items.map((item) => (
          <RefRow key={item.id} type={type} item={item} flag={flag} flagLabel={flagLabel} dept={deptName(item.department_id)} onSaved={replace} />
        ))}
      </Card>
    </>
  );
}

function RefRow({
  type,
  item,
  flag,
  flagLabel,
  dept,
  onSaved,
}: {
  type: RefType;
  item: RefItem;
  flag: "is_active" | "is_validated";
  flagLabel: string[];
  dept?: string;
  onSaved: (i: RefItem) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const on = Boolean(item[flag]);

  const patch = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const { data } = await api<{ data: RefItem }>(`/admin/references/${type}/${item.id}`, { method: "PATCH", body });
      onSaved(data);
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
      {editing ? (
        <form onSubmit={(e) => { e.preventDefault(); patch({ name }); }} className="flex flex-1 items-center gap-2">
          <Input className="h-9" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <Button size="sm" type="submit" loading={busy} aria-label="Enregistrer"><Check className="size-4" /></Button>
          <Button size="sm" type="button" variant="ghost" onClick={() => { setEditing(false); setName(item.name); }} aria-label="Annuler"><X className="size-4" /></Button>
        </form>
      ) : (
        <>
          <span className="min-w-0 flex-1 font-medium">{item.name}{dept && <span className="font-normal text-ink/45"> · {dept}</span>}</span>
          <Badge tone={on ? "green" : "neutral"}>{on ? flagLabel[0] : flagLabel[1]}</Badge>
          <Button size="sm" variant="ghost" loading={busy} onClick={() => patch({ [flag]: !on })}>
            {type === "skills" ? (on ? "Invalider" : "Valider") : on ? "Désactiver" : "Activer"}
          </Button>
          <Button size="sm" variant="ghost" aria-label="Renommer" onClick={() => setEditing(true)}><Pencil className="size-4" /></Button>
        </>
      )}
      {error && <span className="w-full text-xs text-clay-600">{error}</span>}
    </div>
  );
}

/* ------------------------------------------------------------------ Paramètres */

function SettingsTab() {
  const { data, loading, error, setData } = useApi<{ data: Setting[] }>("/admin/settings");
  if (error) return <Alert>{error.message}</Alert>;
  if (loading && !data) return <Skeleton className="h-72" />;
  return (
    <Card className="divide-y divide-black/[0.06]">
      {data?.data.map((s) => (
        <SettingRow key={s.key} setting={s} onSaved={(n) => setData((d) => (d ? { data: d.data.map((x) => (x.key === n.key ? n : x)) } : d))} />
      ))}
    </Card>
  );
}

function SettingRow({ setting, onSaved }: { setting: Setting; onSaved: (s: Setting) => void }) {
  const kind = typeof setting.value === "boolean" ? "boolean" : typeof setting.value === "number" ? "number" : "text";
  const [value, setValue] = useState<string | boolean>(kind === "boolean" ? Boolean(setting.value) : setting.value == null ? "" : String(setting.value));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setMsg(null);
    const v = kind === "boolean" ? value : kind === "number" ? Number(value) : value === "" ? null : value;
    try {
      const { data } = await api<{ data: Setting }>(`/admin/settings/${encodeURIComponent(setting.key)}`, { method: "PATCH", body: { value: v } });
      onSaved(data);
      setMsg({ ok: true, text: "Enregistré ✓" });
    } catch (err) {
      setMsg({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_280px_auto] sm:items-center">
      <div>
        <p className="text-sm font-semibold">{setting.description ?? setting.key}</p>
        <p className="text-xs text-ink/45"><code>{setting.key}</code> · modifié {formatDateTime(setting.updated_at)}</p>
      </div>
      {kind === "boolean" ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-brand-700" checked={value as boolean} onChange={(e) => setValue(e.target.checked)} />
          {value ? "Activé" : "Désactivé"}
        </label>
      ) : (
        <Input type={kind === "number" ? "number" : "text"} value={value as string} onChange={(e) => setValue(e.target.value)} />
      )}
      <div className="flex items-center gap-2">
        <Button size="sm" type="submit" variant="secondary" loading={busy}>Enregistrer</Button>
        {msg && <span className={msg.ok ? "text-xs font-semibold text-brand-700" : "text-xs text-clay-600"}>{msg.text}</span>}
      </div>
    </form>
  );
}
