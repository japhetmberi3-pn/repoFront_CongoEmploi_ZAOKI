import type { Metadata } from "next";
import { RecruiterShell } from "./shell";

// Espace privé : jamais indexé par les moteurs de recherche
export const metadata: Metadata = {
  title: { default: "Espace recruteur", template: "%s · Espace recruteur · ZAOKI" },
  robots: { index: false, follow: false },
};

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  return <RecruiterShell>{children}</RecruiterShell>;
}
