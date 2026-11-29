"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Briefcase, UserRound } from "lucide-react";
import { api, ApiError, errorMessage, safeNext } from "@/lib/api";
import { homeFor, useAuth } from "./auth-provider";
import { Alert, Button, Field, Select, Spinner } from "./ui";
import { GoogleIcon } from "./brand-icons";

/** Identifiant client OAuth Google (même valeur que GOOGLE_CLIENT_ID côté backend). Vide = bouton inactif (message au clic). */
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const GSI_SRC = "https://accounts.google.com/gsi/client";

type AccountType = "candidate" | "recruiter";

type GoogleResponse =
  | { needs_registration: true; message: string; profile: { email: string; first_name: string; last_name: string } }
  | { needs_registration?: false; created: boolean; message: string }; // jeton posé en cookie httpOnly par /bff

// Bibliothèque Google Identity Services (chargée une seule fois)
type Gsi = {
  accounts: {
    id: {
      initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: string; locale?: string; cancel_on_tap_outside?: boolean }) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
};
declare global {
  interface Window {
    google?: Gsi;
  }
}

let gsiPromise: Promise<Gsi> | null = null;
function loadGsi(): Promise<Gsi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google);
  gsiPromise ??= new Promise<Gsi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = GSI_SRC;
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error("gsi")));
    s.onerror = () => {
      gsiPromise = null;
      reject(new Error("gsi"));
    };
    document.head.appendChild(s);
  });
  return gsiPromise;
}

/**
 * « Continuer avec Google » : le jeton d'identité Google est vérifié par l'API (POST /auth/google).
 * Première connexion : choix du type de compte et acceptation des conditions, puis création du compte.
 */
export function GoogleAuthButton({ defaultType = "candidate", label = "continue_with" }: { defaultType?: AccountType; label?: "signin_with" | "signup_with" | "continue_with" }) {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ credential: string; email: string; name: string } | null>(null);
  const [accountType, setAccountType] = useState<AccountType>(defaultType);
  const [shownDefault, setShownDefault] = useState(defaultType);
  if (defaultType !== shownDefault) {
    setShownDefault(defaultType);
    setAccountType(defaultType);
  }
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);

  const finish = async (created: boolean, type: AccountType) => {
    const me = await login();
    const next = safeNext(params.get("next"));
    if (created) router.push(next ?? (type === "recruiter" ? "/recruteur/entreprise?bienvenue=1" : "/candidat/profil?bienvenue=1"));
    else router.push(next ?? (me ? homeFor(me) : "/"));
  };

  const send = async (credential: string, extra: Record<string, unknown> = {}) => {
    setBusy(true);
    setError(null);
    try {
      const res = await api<GoogleResponse>("/auth/google", { method: "POST", body: { credential, device_name: "web-google", ...extra }, token: null });
      if (res.needs_registration) {
        const p = res.profile;
        setPending({ credential, email: p.email, name: `${p.first_name} ${p.last_name}`.trim() });
        setBusy(false);
        return;
      }
      await finish(res.created, (extra.account_type as AccountType) ?? accountType);
    } catch (e) {
      setError(e instanceof ApiError ? (e.field("credential") ?? errorMessage(e)) : errorMessage(e));
      setBusy(false);
    }
  };

  // Le rappel Google doit toujours appeler la dernière version de `send`
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });

  useEffect(() => {
    if (!CLIENT_ID || !holder.current) return;
    let cancelled = false;
    loadGsi()
      .then((g) => {
        if (cancelled || !holder.current) return;
        g.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (r) => sendRef.current(r.credential),
          ux_mode: "popup",
          cancel_on_tap_outside: true,
        });
        g.accounts.id.renderButton(holder.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: label,
          logo_alignment: "center",
          locale: "fr",
          width: Math.min(400, holder.current.offsetWidth || 400),
        });
        setReady(true);
      })
      .catch(() => !cancelled && setError("Impossible de charger la connexion Google. Vérifiez votre connexion internet."));
    return () => {
      cancelled = true;
    };
  }, [label]);

  const TEXTS = { signin_with: "Se connecter avec Google", signup_with: "S'inscrire avec Google", continue_with: "Continuer avec Google" };

  // Identifiant Google pas encore renseigné : même apparence, message explicite au clic
  if (!CLIENT_ID) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setError("La connexion avec Google sera disponible très prochainement. Utilisez votre e-mail en attendant.")}
          className="flex h-11 w-full items-center justify-center gap-3 rounded-full bg-white text-sm font-medium text-[#1f1f1f] ring-1 ring-[#dadce0] transition hover:bg-[#f8f9fa] hover:ring-[#d2e3fc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4285f4]"
        >
          <GoogleIcon className="size-5" />
          {TEXTS[label]}
        </button>
        {error && <Alert tone="amber">{error}</Alert>}
      </div>
    );
  }

  // Première connexion avec Google : compléter l'inscription
  if (pending) {
    return (
      <div className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-black/[0.08]">
        <div>
          <p className="font-semibold">Encore une étape{pending.name ? `, ${pending.name.split(" ")[0]}` : ""} !</p>
          <p className="text-sm text-ink/60">Créez votre compte ZAOKI avec <strong>{pending.email}</strong>.</p>
        </div>
        <Field label="Je m'inscris en tant que">
          <div className="relative">
            {accountType === "recruiter" ? (
              <Briefcase className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-700" />
            ) : (
              <UserRound className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-brand-700" />
            )}
            <Select className="h-12 pl-12 text-[15px] font-medium" value={accountType} onChange={(e) => setAccountType(e.target.value as AccountType)}>
              <option value="candidate">Candidat · emploi ou stage</option>
              <option value="recruiter">Recruteur · je publie des offres</option>
            </Select>
          </div>
        </Field>
        <div className="space-y-2 text-sm">
          <label className="flex items-start gap-2.5">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand-700" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            <span className="text-ink/70">J&apos;accepte les conditions générales d&apos;utilisation</span>
          </label>
          <label className="flex items-start gap-2.5">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand-700" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
            <span className="text-ink/70">J&apos;accepte la politique de confidentialité et le traitement de mes données</span>
          </label>
        </div>
        {error && <Alert>{error}</Alert>}
        <div className="flex gap-2">
          <Button
            className="flex-1"
            disabled={!terms || !privacy}
            loading={busy}
            onClick={() => send(pending.credential, { account_type: accountType, accept_terms: true, accept_privacy: true })}
          >
            Créer mon compte
          </Button>
          <Button variant="ghost" onClick={() => { setPending(null); setError(null); }}>Annuler</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative flex min-h-11 justify-center">
        <div ref={holder} className={clsx("w-full max-w-[400px] [&>div]:mx-auto", busy && "pointer-events-none opacity-50")} />
        {(!ready || busy) && !error && (
          <div className="absolute inset-0 grid place-items-center"><Spinner className="size-5 text-brand-700" /></div>
        )}
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}

/** Séparateur « ou » entre le bouton Google et le formulaire classique. */
export function OrSeparator() {
  return (
    <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-ink/40">
      <span className="h-px flex-1 bg-black/10" /> ou <span className="h-px flex-1 bg-black/10" />
    </div>
  );
}
