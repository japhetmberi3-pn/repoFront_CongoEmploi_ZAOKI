"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, ApiError, safeNext } from "@/lib/api";
import type { Me } from "@/lib/types";
import { AuthLayout } from "@/components/auth-layout";
import { homeFor, useAuth } from "@/components/auth-provider";
import { Alert, Button, Field, Input } from "@/components/ui";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ token: string; user: Me }>("/auth/login", {
        method: "POST",
        body: { email, password, device_name: "web" },
        token: null,
      });
      const me = await login(res.token);
      router.push(safeNext(params.get("next")) ?? (me ? homeFor(me) : "/"));
    } catch (err) {
      setError(err as ApiError);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {params.get("session") === "expiree" && !error && (
        <Alert tone="amber">Votre session a expiré (par sécurité, au bout de 30 jours). Reconnectez-vous pour continuer.</Alert>
      )}
      {error && !error.field("email") && <Alert>{error.message}</Alert>}
      <Field label="Adresse e-mail" error={error?.field("email")}>
        <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Mot de passe" error={error?.field("password")}>
        <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <div className="flex justify-end">
        <Link href="/mot-de-passe-oublie" className="text-sm font-medium text-brand-700 hover:underline">
          Mot de passe oublié ?
        </Link>
      </div>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Se connecter
      </Button>
      <p className="text-center text-sm text-ink/60">
        Pas encore de compte ?{" "}
        <Link href={`/inscription${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
          Inscrivez-vous gratuitement
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout title="Bon retour parmi nous" subtitle="Connectez-vous pour accéder à votre espace.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
