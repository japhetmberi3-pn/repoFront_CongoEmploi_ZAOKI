"use client";

import Link from "next/link";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { AuthLayout } from "@/components/auth-layout";
import { Alert, Button, Field, Input } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ message: string }>("/auth/forgot-password", { method: "POST", body: { email }, token: null });
      setSent(res.message);
    } catch (err) {
      setError(err as ApiError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Mot de passe oublié" subtitle="Indiquez votre e-mail, nous vous enverrons un lien de réinitialisation.">
      {sent ? (
        <div className="rounded-2xl bg-white p-6 text-center ring-1 ring-black/[0.06]">
          <MailCheck className="mx-auto size-10 text-brand-600" />
          <p className="mt-3 text-sm text-ink/70">{sent}</p>
          <Link href="/connexion" className="mt-5 inline-block text-sm font-semibold text-brand-700 hover:underline">
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          {error && !error.field("email") && <Alert>{error.message}</Alert>}
          <Field label="Adresse e-mail" error={error?.field("email")}>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Envoyer le lien
          </Button>
          <p className="text-center text-sm">
            <Link href="/connexion" className="font-medium text-brand-700 hover:underline">Retour à la connexion</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
