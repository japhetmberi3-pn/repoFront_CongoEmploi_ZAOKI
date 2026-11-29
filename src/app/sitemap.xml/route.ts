import { apiBaseUrl } from "@/lib/api";

// Plan du site généré par le backend (GET /api/v1/sitemap.xml), servi sur le domaine public.
// Les URL qu'il contient pointent déjà vers FRONTEND_URL (config/congo.php → seo.site_url).
export const revalidate = 1800;

export async function GET() {
  try {
    const res = await fetch(`${apiBaseUrl().replace(/\/$/, "")}/sitemap.xml`, {
      headers: { Accept: "application/xml" },
      next: { revalidate },
    });
    if (!res.ok) throw new Error(String(res.status));
    return new Response(await res.text(), {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" },
    });
  } catch {
    return new Response("Plan du site momentanément indisponible", { status: 503 });
  }
}
