import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/components/auth-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WhatsAppFloat } from "@/components/whatsapp-float";
import { site } from "@/lib/site";
import { JsonLd, siteLd } from "@/lib/seo";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"] });

const DESCRIPTION =
  "Trouvez un emploi, un stage ou un premier emploi à Brazzaville, Pointe-Noire et partout au Congo. Entreprises vérifiées, suivi de candidature en temps réel.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "ZAOKI — Offres d'emploi et de stage au Congo",
    template: "%s · ZAOKI",
  },
  description: DESCRIPTION,
  applicationName: "ZAOKI",
  keywords: [
    "emploi Congo",
    "offre d'emploi Brazzaville",
    "emploi Pointe-Noire",
    "stage Congo",
    "recrutement Congo-Brazzaville",
    "premier emploi",
    "job Congo",
  ],
  openGraph: {
    type: "website",
    siteName: "ZAOKI",
    locale: "fr_FR",
    title: "ZAOKI — Offres d'emploi et de stage au Congo",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  robots:
    process.env.NEXT_PUBLIC_ALLOW_INDEXING === "false"
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#223820" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${jakarta.variable} ${fraunces.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <JsonLd data={siteLd()} />
        <AuthProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
          <WhatsAppFloat />
        </AuthProvider>
      </body>
    </html>
  );
}
