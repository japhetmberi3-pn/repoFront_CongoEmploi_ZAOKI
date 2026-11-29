"use client";

import { useCallback, useEffect, useState } from "react";
import { absoluteUrl, shareUrls } from "./site";

/**
 * Partage d'une page : liens WhatsApp / Facebook / LinkedIn / e-mail, copie du lien
 * et partage natif du téléphone (Web Share API) quand il est disponible.
 */
export function useShare(path: string, text: string) {
  // L'URL publique peut différer de l'origine courante (préproduction, tunnel…) : on privilégie l'origine réelle côté client
  const [url, setUrl] = useState(() => absoluteUrl(path));
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- valeurs disponibles uniquement dans le navigateur
    setUrl(window.location.origin + path);
    setCanNativeShare(typeof navigator.share === "function");
  }, [path]);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Copiez ce lien :", url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [url]);

  const nativeShare = useCallback(async () => {
    try {
      await navigator.share({ title: text, text, url });
    } catch {
      /* partage annulé */
    }
  }, [text, url]);

  return { url, links: shareUrls(url, text), copy, copied, canNativeShare, nativeShare };
}
