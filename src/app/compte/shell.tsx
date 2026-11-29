"use client";

import { Bell, Briefcase, LayoutDashboard, Settings, ShieldCheck } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard-shell";

const NAV: NavItem[] = [
  { href: "/compte", label: "Mon compte", icon: Settings, exact: true },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/candidat", label: "Espace candidat", icon: LayoutDashboard, show: (u) => u.capabilities.is_candidate },
  { href: "/recruteur", label: "Espace recruteur", icon: Briefcase, show: (u) => u.capabilities.is_recruiter },
  { href: "/admin", label: "Administration", icon: ShieldCheck, show: (u) => u.capabilities.is_admin || u.capabilities.is_moderator },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell title="Mon compte" nav={NAV} allow={() => true}>
      {children}
    </DashboardShell>
  );
}
