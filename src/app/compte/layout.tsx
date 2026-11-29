import type { Metadata } from "next";
import { AccountShell } from "./shell";

// Espace privé : jamais indexé par les moteurs de recherche
export const metadata: Metadata = {
  title: { default: "Mon compte", template: "%s · Mon compte · ZAOKI" },
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
