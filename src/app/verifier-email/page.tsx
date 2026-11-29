"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { publicApiUrl } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";
import { ButtonLink, Spinner } from "@/components/ui";

function Verify() {
  const params = useSearchParams();
  const { refresh } = useAuth();
  const [result, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const url = params.get("url");
  // Le lien signé doit pointer vers notre API, jamais vers un domaine tiers
  const valid = !!url && url.startsWith(publicApiUrl() + "/");
  const state = valid ? result : { ok: false, message: "Lien de vérification invalide." };

  useEffect(() => {
    if (!valid || !url) return;
    fetch(url, { headers: { Accept: "application/json" } })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        setState({
          ok: res.ok,
          message: data.message ?? (res.ok ? "Adresse e-mail vérifiée." : "Lien expiré ou invalide."),
        });
        if (res.ok) refresh();
      })
      .catch(() => setState({ ok: false, message: "Impossible de joindre le serveur." }));
  }, [valid, url, refresh]);

  if (!state) {
    return (
      <div className="flex flex-col items-center gap-3 text-ink/60">
        <Spinner className="size-8 text-brand-700" /> Vérification en cours…
      </div>
    );
  }

  return (
    <div className="text-center">
      {state.ok ? <CheckCircle2 className="mx-auto size-14 text-brand-600" /> : <XCircle className="mx-auto size-14 text-clay-500" />}
      <h1 className="mt-4 font-display text-2xl font-semibold">{state.message}</h1>
      <ButtonLink href="/" className="mt-6">Continuer</ButtonLink>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-24">
      <Suspense>
        <Verify />
      </Suspense>
    </div>
  );
}
