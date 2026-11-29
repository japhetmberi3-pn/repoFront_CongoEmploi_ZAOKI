import type { Metadata } from "next";
import { AdminShell } from "./shell";

// Espace privé : jamais indexé par les moteurs de recherche
export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Administration · ZAOKI" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
