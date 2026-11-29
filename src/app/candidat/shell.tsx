"use client";

import { Bookmark, FileText, LayoutDashboard, Send, Settings, UserRound } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";

const NAV = [
  { href: "/candidat", label: "Tableau de bord", icon: LayoutDashboard, exact: true },
  { href: "/candidat/candidatures", label: "Mes candidatures", icon: Send },
  { href: "/candidat/favoris", label: "Offres sauvegardées", icon: Bookmark },
  { href: "/candidat/profil", label: "Mon profil", icon: UserRound },
  { href: "/candidat/cv", label: "Mes CV", icon: FileText },
  { href: "/compte", label: "Mon compte", icon: Settings },
];

export function CandidateShell({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell title="Espace candidat" nav={NAV} allow={(u) => u.capabilities.is_candidate}>
      {children}
    </DashboardShell>
  );
}
