"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { AuthLayout } from "@/components/auth-layout";
import { Alert, Button, ButtonLink, Field, Input } from "@/components/ui";

function ResetForm() {
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  const token = params.get("token");
  const email = params.get("email");

  if (!token || !email) {
    return (
      <Alert>
        Lien incomplet. <Link href="/mot-de-passe-oublie" className="font-semibold underline">Demander un nouveau lien</Link>
      </Alert>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: { token, email, password, password_confirmation: confirmation },
        token: null,
      });
      setDone(res.message);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="space-y-4">
        <Alert tone="green">{done}</Alert>
        <ButtonLink href="/connexion" className="w-full" size="lg">Se connecter</ButtonLink>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error?.field("email") && <Alert>{error.field("email")}</Alert>}
      <Field label="Nouveau mot de passe" hint="8 caractères minimum, lettres et chiffres" error={error?.field("password")}>
        <Input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Field label="Confirmation">
        <Input type="password" required autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Réinitialiser
      </Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout title="Nouveau mot de passe" subtitle="Choisissez un mot de passe solide.">
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthLayout>
  );
}
