"use client";

import { Building2, CreditCard, FilePlus2, LayoutDashboard, ListChecks, Search, Settings } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";

const NAV = [
  { href: "/recruteur", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/recruteur/offres", label: "Mes offres", icon: ListChecks },
  { href: "/recruteur/offres/nouvelle", label: "Nouvelle offre", icon: FilePlus2, exact: true },
  { href: "/recruteur/candidats", label: "Rechercher des profils", icon: Search },
  { href: "/recruteur/entreprise", label: "Mon entreprise", icon: Building2 },
  { href: "/recruteur/abonnement", label: "Abonnement et factures", icon: CreditCard },
  { href: "/compte", label: "Mon compte", icon: Settings },
];

export function RecruiterShell({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell title="Espace recruteur" nav={NAV} allow={(u) => u.capabilities.is_recruiter}>
      {children}
    </DashboardShell>
  );
}
