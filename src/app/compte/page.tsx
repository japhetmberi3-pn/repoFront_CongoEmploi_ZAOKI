"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, BellRing, Download, KeyRound, LogOut } from "lucide-react";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { Me, NotificationPreferences } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/format";
import { useAuth } from "@/components/auth-provider";
import { Alert, Badge, Button, Card, Field, Input, PageHeader } from "@/components/ui";

// Événements de notification (miroir de App\Notifications\*::event())
const EVENTS: { key: string; label: string; hint: string; show: (u: Me) => boolean }[] = [
  {
    key: "application_status_changed",
    label: "Suivi de mes candidatures",
    hint: "Lorsqu'un recruteur fait avancer une de vos candidatures.",
    show: (u) => u.capabilities.is_candidate,
  },
  {
    key: "interview_scheduled",
    label: "Invitations à un entretien",
    hint: "Entretien proposé, reprogrammé ou annulé.",
    show: (u) => u.capabilities.is_candidate,
  },
  {
    key: "interview_reminder",
    label: "Rappels d'entretien",
    hint: "Invitation sans réponse après 48 h, et rappel la veille d'un entretien confirmé.",
    show: (u) => u.capabilities.is_candidate,
  },
  {
    key: "profile_reminder",
    label: "Conseils pour compléter mon profil",
    hint: "Rappel si vous n'avez pas encore déposé de CV.",
    show: (u) => u.capabilities.is_candidate,
  },
  {
    key: "report_processed",
    label: "Suite donnée à mes signalements",
    hint: "Quand l'équipe de modération a traité un contenu que vous avez signalé.",
    show: () => true,
  },
  {
    key: "application_received",
    label: "Nouvelles candidatures",
    hint: "Lorsqu'un candidat postule à une de vos offres.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "interview_responded",
    label: "Réponses aux entretiens",
    hint: "Lorsqu'un candidat confirme ou demande à reprogrammer.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "moderation_decision",
    label: "Décisions de modération",
    hint: "Validation de vos offres et vérification de votre entreprise.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "job_expiring",
    label: "Offres bientôt expirées",
    hint: "Quelques jours avant la clôture automatique d'une offre publiée.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "draft_reminder",
    label: "Brouillons inactifs",
    hint: "Rappel avant la suppression automatique d'un brouillon non modifié.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "interview_unanswered",
    label: "Entretiens annulés faute de réponse",
    hint: "Quand un candidat n'a pas répondu avant la date prévue.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "document_to_renew",
    label: "Justificatifs à renouveler",
    hint: "Quand un document de votre entreprise a dépassé sa date de validité.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "subscription_requested",
    label: "Demandes de formule et factures",
    hint: "Facture émise après le choix d'une formule.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "subscription_status",
    label: "Activation de formule et paiements",
    hint: "Paiement constaté, formule activée ou renouvelée.",
    show: (u) => u.capabilities.is_recruiter,
  },
  {
    key: "subscription_expiring",
    label: "Échéance de la formule",
    hint: "7 jours avant la fin de votre formule, puis à son expiration.",
    show: (u) => u.capabilities.is_recruiter,
  },
];

export default function AccountPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      <PageHeader title="Mon compte" subtitle="Informations, sécurité, notifications et données personnelles." />
      <div className="space-y-6">
        <AccountInfo user={user} />
        <Security />
        <DataExport />
        <Preferences user={user} />
        <DeleteAccount />
      </div>
    </>
  );
}

function AccountInfo({ user }: { user: Me }) {
  const { refresh } = useAuth();
  const [f, setF] = useState({ name: user.name, phone: user.phone ?? "", email: user.email, current_password: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const emailChanged = f.email.trim().toLowerCase() !== user.email.toLowerCase();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const body: Record<string, unknown> = { name: f.name.trim(), phone: f.phone.trim() || null };
      if (emailChanged) Object.assign(body, { email: f.email.trim(), current_password: f.current_password });
      const res = await api<{ message: string }>("/me", { method: "PATCH", body });
      setMsg(res.message);
      setF((s) => ({ ...s, current_password: "" }));
      await refresh();
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <h2 className="mb-4 font-semibold">Informations du compte</h2>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nom affiché" error={error?.field("name")}><Input required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Téléphone" error={error?.field("phone")}><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+242 06 000 00 00" /></Field>
        <Field
          label="Adresse e-mail"
          error={error?.field("email")}
          hint={user.email_verified ? "Vérifiée" : "Non vérifiée : consultez le lien reçu par e-mail"}
        >
          <Input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </Field>
        {emailChanged && (
          <Field label="Mot de passe actuel (pour changer d'e-mail)" error={error?.field("current_password")} hint="Un lien de confirmation sera envoyé à la nouvelle adresse.">
            <Input type="password" required autoComplete="current-password" value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} />
          </Field>
        )}
        <div className="sm:col-span-2">
          <p className="mb-1 text-sm text-ink/50">Rôles</p>
          <div className="flex flex-wrap gap-1.5">{user.roles.map((r) => <Badge key={r}>{ROLE_LABELS[r] ?? r}</Badge>)}</div>
        </div>
        {error && Object.keys(error.errors).length === 0 && <div className="sm:col-span-2"><Alert>{error.message}</Alert></div>}
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" loading={busy}>Enregistrer</Button>
          {msg && <span className="text-sm font-semibold text-brand-700">{msg}</span>}
        </div>
      </form>
    </Card>
  );
}

function Security() {
  const router = useRouter();
  const { logout } = useAuth();
  const [f, setF] = useState({ current_password: "", password: "", password_confirmation: "" });
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("password");
    setError(null);
    setMsg(null);
    try {
      const res = await api<{ message: string }>("/me/password", { method: "PUT", body: f });
      setMsg(res.message);
      setF({ current_password: "", password: "", password_confirmation: "" });
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setBusy(null);
    }
  };

  const logoutEverywhere = async () => {
    if (!confirm("Fermer toutes vos sessions, y compris celle-ci ? Vous devrez vous reconnecter sur chaque appareil.")) return;
    setBusy("all");
    try {
      await api("/auth/logout-all", { method: "POST" });
    } finally {
      await logout({ remote: false }).catch(() => undefined);
      router.replace("/connexion");
    }
  };

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-center gap-2">
        <KeyRound className="size-5 text-brand-700" />
        <h2 className="font-semibold">Sécurité</h2>
      </div>
      <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-3">
        <Field label="Mot de passe actuel" error={error?.field("current_password")}>
          <Input type="password" required autoComplete="current-password" value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} />
        </Field>
        <Field label="Nouveau mot de passe" error={error?.field("password")} hint="8 caractères minimum, avec lettres et chiffres">
          <Input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </Field>
        <Field label="Confirmation" error={error?.field("password_confirmation")}>
          <Input type="password" required autoComplete="new-password" value={f.password_confirmation} onChange={(e) => setF({ ...f, password_confirmation: e.target.value })} />
        </Field>
        {error && Object.keys(error.errors).length === 0 && <div className="sm:col-span-3"><Alert>{error.message}</Alert></div>}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-3">
          <Button type="submit" loading={busy === "password"}>Changer le mot de passe</Button>
          {msg && <span className="text-sm font-semibold text-brand-700">{msg}</span>}
        </div>
      </form>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-black/[0.06] pt-5 text-sm">
        <LogOut className="size-5 text-ink/45" />
        <span className="flex-1 text-ink/65">Appareil perdu ou session ouverte ailleurs ? Fermez toutes vos sessions en une fois.</span>
        <Button variant="secondary" loading={busy === "all"} onClick={logoutEverywhere}>Se déconnecter de tous les appareils</Button>
      </div>
    </Card>
  );
}

function DataExport() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ data: unknown }>("/me/export");
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "zaoki-mes-donnees.json";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center gap-3">
        <Download className="size-5 text-brand-700" />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Mes données personnelles</h2>
          <p className="text-sm text-ink/60">Téléchargez une copie de vos données (profil, candidatures, préférences…) au format JSON. Vos fichiers sont listés, pas joints.</p>
        </div>
        <Button variant="secondary" loading={busy} onClick={download}>Exporter mes données</Button>
      </div>
      {error && <div className="mt-3"><Alert>{error}</Alert></div>}
    </Card>
  );
}

function Preferences({ user }: { user: Me }) {
  const { refresh } = useAuth();
  const events = EVENTS.filter((e) => e.show(user));
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => ({ ...(user.notification_preferences ?? {}) }));
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  // Par défaut (aucune préférence enregistrée), l'e-mail est activé
  const wants = (key: string) => prefs[key]?.mail ?? true;

  const toggle = (key: string, on: boolean) => {
    setSaved(false);
    setPrefs((p) => ({ ...p, [key]: { ...p[key], mail: on } }));
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const notification_preferences = Object.fromEntries(events.map((e) => [e.key, { mail: wants(e.key) }]));
      await api("/me/preferences", {
        method: "PATCH",
        body: { notification_preferences: { ...prefs, ...notification_preferences } },
      });
      await refresh();
      setSaved(true);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  };

  if (events.length === 0) return null;

  return (
    <Card className="p-6">
      <div className="mb-1 flex items-center gap-2">
        <BellRing className="size-5 text-brand-700" />
        <h2 className="font-semibold">Notifications par e-mail</h2>
      </div>
      <p className="mb-5 text-sm text-ink/55">Les notifications restent toujours visibles sur la plateforme ; choisissez celles que vous recevez aussi par e-mail.</p>
      <ul className="divide-y divide-black/[0.06]">
        {events.map((e) => (
          <li key={e.key}>
            <label className="flex cursor-pointer items-start gap-3 py-3.5">
              <input type="checkbox" className="mt-0.5 size-4 accent-brand-700" checked={wants(e.key)} onChange={(ev) => toggle(e.key, ev.target.checked)} />
              <span>
                <span className="block text-sm font-semibold">{e.label}</span>
                <span className="block text-xs text-ink/55">{e.hint}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && <div className="mt-3"><Alert>{error.message}</Alert></div>}
      <div className="mt-4 flex items-center gap-3">
        <Button onClick={save} loading={busy}>Enregistrer</Button>
        {saved && <span className="text-sm font-semibold text-brand-700">Préférences enregistrées ✓</span>}
      </div>
    </Card>
  );
}

function DeleteAccount() {
  const router = useRouter();
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/me", { method: "DELETE", body: { password } });
      await logout({ remote: false }).catch(() => undefined);
      router.replace("/");
    } catch (err) {
      setError(err as ApiError);
      setBusy(false);
    }
  };

  return (
    <Card className="p-6 ring-red-200">
      <div className="flex items-center gap-2">
        <AlertTriangle className="size-5 text-clay-600" />
        <h2 className="font-semibold">Supprimer mon compte</h2>
      </div>
      <p className="mt-1 text-sm text-ink/60">
        Votre compte sera fermé et vous serez déconnecté·e de tous vos appareils. Vos données personnelles seront anonymisées
        à l&apos;issue de la durée légale de conservation.
      </p>
      {!open ? (
        <Button variant="secondary" className="mt-4 text-clay-600" onClick={() => setOpen(true)}>Supprimer mon compte…</Button>
      ) : (
        <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
          <Field label="Confirmez avec votre mot de passe" error={error?.field("password")} className="min-w-64 flex-1">
            <Input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Button type="submit" variant="danger" loading={busy}>Supprimer définitivement</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Annuler</Button>
          {error && !error.field("password") && <div className="w-full"><Alert>{error.message}</Alert></div>}
        </form>
      )}
    </Card>
  );
}
