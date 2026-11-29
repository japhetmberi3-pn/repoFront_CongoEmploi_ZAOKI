import clsx from "clsx";

// Même liste blanche que App\Support\HtmlSanitizer côté backend.
const ALLOWED = new Set(["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "h3", "h4", "blockquote"]);

/**
 * Nettoyage défensif (le backend nettoie déjà à l'enregistrement, mais d'anciennes données peuvent
 * le précéder) : blocs dangereux supprimés, balises hors liste retirées, tous les attributs supprimés.
 */
export function sanitizeHtml(html: string): string {
  return html
    .replace(/<(script|style|iframe|object|embed|svg|math|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\/?([a-zA-Z0-9]+)\b[^>]*>/g, (tag, name: string) => {
      const n = name.toLowerCase();
      if (!ALLOWED.has(n)) return "";
      return tag.startsWith("</") ? `</${n}>` : n === "br" ? "<br>" : `<${n}>`;
    });
}

const hasHtml = (s: string) => /<\/?(p|br|strong|b|em|i|u|ul|ol|li|h3|h4|blockquote)\b/i.test(s);

/** Description riche (offre, entreprise) : HTML nettoyé, ou texte brut avec retours à la ligne. */
export function RichText({ text, className }: { text: string | null | undefined; className?: string }) {
  if (!text) return null;
  if (!hasHtml(text)) return <div className={clsx("prose-job whitespace-pre-line", className)}>{text}</div>;
  return <div className={clsx("prose-job prose-html", className)} dangerouslySetInnerHTML={{ __html: sanitizeHtml(text) }} />;
}
