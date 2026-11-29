"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import clsx from "clsx";
import { Briefcase, UserRound } from "lucide-react";
import { api, ApiError, safeNext } from "@/lib/api";
import { AuthLayout } from "@/components/auth-layout";
import { useAuth } from "@/components/auth-provider";
import { Alert, Button, Field, Input } from "@/components/ui";

type Form = {
  account_type: "candidate" | "recruiter";
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
  password_confirmation: string;
  accept_terms: boolean;
  accept_privacy: boolean;
};

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();
  const [form, setForm] = useState<Form>({
    account_type: params.get("type") === "recruiter" ? "recruiter" : "candidate",
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
    accept_terms: false,
    accept_privacy: false,
  });
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ token: string }>("/auth/register", {
        method: "POST",
        body: { ...form, phone: form.phone || null, device_name: "web" },
        token: null,
      });
      await login(res.token);
      const next = safeNext(params.get("next"));
      router.push(next ?? (form.account_type === "recruiter" ? "/recruteur/entreprise?bienvenue=1" : "/candidat/profil?bienvenue=1"));
    } catch (err) {
      setError(err as ApiError);
      setLoading(false);
    }
  };

  const types = [
    { value: "candidate", icon: UserRound, title: "Je cherche un emploi", text: "Candidat, stagiaire, jeune diplômé" },
    { value: "recruiter", icon: Briefcase, title: "Je recrute", text: "Entreprise, ONG, administration" },
  ] as const;

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        {types.map(({ value, icon: Icon, title, text }) => (
          <button
            type="button"
            key={value}
            onClick={() => set("account_type", value)}
            className={clsx(
              "rounded-2xl p-4 text-left ring-1 transition",
              form.account_type === value ? "bg-brand-50 ring-2 ring-brand-600" : "bg-white ring-black/10 hover:ring-black/20",
            )}
          >
            <Icon className={clsx("size-5", form.account_type === value ? "text-brand-700" : "text-ink/40")} />
            <p className="mt-2 text-sm font-semibold">{title}</p>
            <p className="text-xs text-ink/55">{text}</p>
          </button>
        ))}
      </div>

      {error && Object.keys(error.errors).length === 0 && <Alert>{error.message}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Prénom" error={error?.field("first_name")}>
          <Input required autoComplete="given-name" value={form.first_name} onChange={(e) => set("first_name", e.target.value)} />
        </Field>
        <Field label="Nom" error={error?.field("last_name")}>
          <Input required autoComplete="family-name" value={form.last_name} onChange={(e) => set("last_name", e.target.value)} />
        </Field>
      </div>
      <Field label="Adresse e-mail" error={error?.field("email")}>
        <Input type="email" required autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
      </Field>
      <Field label="Téléphone" hint="Facultatif — ex. +242 06 123 45 67" error={error?.field("phone")}>
        <Input type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mot de passe" hint="8 caractères, lettres et chiffres" error={error?.field("password")}>
          <Input type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => set("password", e.target.value)} />
        </Field>
        <Field label="Confirmation">
          <Input
            type="password"
            required
            autoComplete="new-password"
            value={form.password_confirmation}
            onChange={(e) => set("password_confirmation", e.target.value)}
          />
        </Field>
      </div>

      <div className="space-y-2.5 text-sm">
        <label className="flex items-start gap-2.5">
          <input type="checkbox" required className="mt-0.5 size-4 accent-brand-700" checked={form.accept_terms} onChange={(e) => set("accept_terms", e.target.checked)} />
          <span className="text-ink/70">J&apos;accepte les conditions générales d&apos;utilisation</span>
        </label>
        <label className="flex items-start gap-2.5">
          <input type="checkbox" required className="mt-0.5 size-4 accent-brand-700" checked={form.accept_privacy} onChange={(e) => set("accept_privacy", e.target.checked)} />
          <span className="text-ink/70">J&apos;accepte la politique de confidentialité et le traitement de mes données</span>
        </label>
      </div>

      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Créer mon compte
      </Button>
      <p className="text-center text-sm text-ink/60">
        Déjà inscrit·e ?{" "}
        <Link href="/connexion" className="font-semibold text-brand-700 hover:underline">
          Se connecter
        </Link>
      </p>
    </form>
  );
}

export default function RegisterPage() {
  return (
    <AuthLayout title="Créer votre compte" subtitle="Gratuit pour les candidats. Quelques secondes suffisent.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthLayout>
  );
}
