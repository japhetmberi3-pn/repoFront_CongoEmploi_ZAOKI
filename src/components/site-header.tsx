"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Bell, Briefcase, ChevronDown, CreditCard, LayoutDashboard, LogOut, Menu, Settings, X } from "lucide-react";
import { Logo } from "./logo";
import { homeFor, useAuth } from "./auth-provider";
import { Avatar, ButtonLink } from "./ui";

const NAV = [
  { href: "/offres", label: "Offres d'emploi" },
  { href: "/offres/type/internship", label: "Stages" },
  { href: "/offres/type/first_job", label: "Premier emploi" },
  { href: "/recruteurs", label: "Recruteurs" },
];

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Fermer les menus à chaque navigation
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
    setMenu(false);
  }

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === item.href.split("?")[0] && !item.href.includes("?")
                  ? "text-brand-800"
                  : "text-ink/65 hover:text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {loading ? (
            <div className="h-9 w-40 animate-pulse rounded-xl bg-black/5" />
          ) : user ? (
            <>
              <Link
                href="/notifications"
                className="relative grid size-10 place-items-center rounded-xl text-ink/70 hover:bg-black/[0.04] hover:text-ink"
                aria-label="Notifications"
              >
                <Bell className="size-5" />
                {user.unread_notifications > 0 && (
                  <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-clay-500 px-1 text-[10px] font-bold text-white">
                    {user.unread_notifications > 9 ? "9+" : user.unread_notifications}
                  </span>
                )}
              </Link>
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-2 rounded-xl py-1 pl-1 pr-2 hover:bg-black/[0.04]"
                >
                  <Avatar name={user.name} className="size-8 text-xs" />
                  <span className="hidden max-w-32 truncate text-sm font-semibold sm:block">{user.name}</span>
                  <ChevronDown className="size-4 text-ink/50" />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-black/[0.08] animate-fade-up">
                    <div className="px-3 py-2">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-ink/50">{user.email}</p>
                    </div>
                    <div className="my-1 h-px bg-black/[0.06]" />
                    {user.capabilities.is_candidate && (
                      <MenuLink href="/candidat" icon={<LayoutDashboard className="size-4" />}>
                        Espace candidat
                      </MenuLink>
                    )}
                    {user.capabilities.is_recruiter && (
                      <>
                        <MenuLink href="/recruteur" icon={<Briefcase className="size-4" />}>
                          Espace recruteur
                        </MenuLink>
                        <MenuLink href="/tarifs" icon={<CreditCard className="size-4" />}>
                          Formules et tarifs
                        </MenuLink>
                      </>
                    )}
                    {(user.capabilities.is_admin || user.capabilities.is_moderator) && (
                      <MenuLink href="/admin" icon={<LayoutDashboard className="size-4" />}>
                        Administration
                      </MenuLink>
                    )}
                    <MenuLink href="/compte" icon={<Settings className="size-4" />}>
                      Mon compte
                    </MenuLink>
                    <div className="my-1 h-px bg-black/[0.06]" />
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-clay-600 hover:bg-red-50"
                    >
                      <LogOut className="size-4" /> Se déconnecter
                    </button>
                  </div>
                )}
              </div>
              <ButtonLink href={homeFor(user)} size="sm" className="hidden md:inline-flex">
                Mon espace
              </ButtonLink>
            </>
          ) : (
            <>
              <ButtonLink href="/connexion" variant="ghost" size="sm" className="hidden sm:inline-flex">
                Se connecter
              </ButtonLink>
              <ButtonLink href="/inscription" size="sm">
                Créer un compte
              </ButtonLink>
            </>
          )}
          <button
            className="grid size-10 place-items-center rounded-xl hover:bg-black/[0.04] lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label="Menu"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-black/[0.06] bg-paper px-4 py-3 lg:hidden">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ink/80">
              {item.label}
            </Link>
          ))}
          {!user && (
            <Link href="/connexion" className="block rounded-lg px-3 py-2.5 text-sm font-medium text-brand-700">
              Se connecter
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink/80 hover:bg-black/[0.04]">
      <span className="text-ink/50">{icon}</span>
      {children}
    </Link>
  );
}
