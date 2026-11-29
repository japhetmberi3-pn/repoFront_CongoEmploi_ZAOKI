"use client";

import { BarChart3, BookOpen, Building2, CreditCard, Flag, ScrollText, ShieldCheck, Users } from "lucide-react";
import { can } from "@/lib/api";
import { DashboardShell, type NavItem } from "@/components/dashboard-shell";

const NAV: NavItem[] = [
  { href: "/admin", label: "Statistiques", icon: BarChart3, exact: true, show: (u) => can(u, "stats.view") },
  { href: "/admin/offres", label: "Modération des offres", icon: ShieldCheck, show: (u) => can(u, "jobs.moderate") },
  { href: "/admin/entreprises", label: "Vérification entreprises", icon: Building2, show: (u) => can(u, "companies.verify") },
  { href: "/admin/signalements", label: "Signalements", icon: Flag, show: (u) => can(u, "reports.manage") },
  { href: "/admin/utilisateurs", label: "Utilisateurs", icon: Users, show: (u) => can(u, "users.manage") },
  { href: "/admin/abonnements", label: "Plans et abonnements", icon: CreditCard, show: (u) => can(u, "plans.manage") },
  { href: "/admin/referentiels", label: "Référentiels et paramètres", icon: BookOpen, show: (u) => can(u, "references.manage") || can(u, "settings.manage") },
  { href: "/admin/journal", label: "Journal d'audit", icon: ScrollText, show: (u) => can(u, "audit.view") },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell title="Administration" nav={NAV} allow={(u) => u.capabilities.is_admin || u.capabilities.is_moderator}>
      {children}
    </DashboardShell>
  );
}
