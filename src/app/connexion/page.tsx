"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, ApiError, safeNext } from "@/lib/api";
import { AuthLayout, AuthSwitch } from "@/components/auth-layout";
import { GoogleAuthButton, OrSeparator } from "@/components/google-auth-button";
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
      await api("/auth/login", {
        method: "POST",
        body: { email, password, device_name: "web" },
        token: null,
      });
      const me = await login();
      router.push(safeNext(params.get("next")) ?? (me ? homeFor(me) : "/"));
    } catch (err) {
      setError(err as ApiError);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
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
      <OrSeparator />
      <GoogleAuthButton label="signin_with" />
      <AuthSwitch
        question="Pas encore de compte ?"
        href={`/inscription${params.get("next") ? `?next=${encodeURIComponent(params.get("next")!)}` : ""}`}
        action="Inscrivez-vous gratuitement"
      />
    </form>
    </div>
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
