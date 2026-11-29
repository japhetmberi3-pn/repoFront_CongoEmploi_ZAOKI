import type { Metadata } from "next";
import { CandidateShell } from "./shell";

// Espace privé : jamais indexé par les moteurs de recherche
export const metadata: Metadata = {
  title: { default: "Espace candidat", template: "%s · Espace candidat · ZAOKI" },
  robots: { index: false, follow: false },
};

export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  return <CandidateShell>{children}</CandidateShell>;
}
