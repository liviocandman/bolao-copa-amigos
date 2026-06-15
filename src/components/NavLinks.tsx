"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  ListOrdered,
  ShieldCheck,
  Trophy
} from "lucide-react";

type NavLinksProps = {
  isAdmin: boolean;
  variant: "desktop" | "mobile";
};

const links = [
  { href: "/palpites", label: "Palpites", icon: ClipboardList },
  { href: "/tabela", label: "Tabela", icon: ListOrdered },
  { href: "/ranking", label: "Ranking", icon: Trophy },
  { href: "/regras", label: "Regras", icon: BookOpen }
];

export function NavLinks({ isAdmin, variant }: NavLinksProps) {
  const pathname = usePathname();
  const navLinks = isAdmin
    ? [...links, { href: "/admin", label: "Admin", icon: ShieldCheck }]
    : links;

  if (variant === "desktop") {
    return (
      <nav className="hidden gap-2 overflow-x-auto pb-1 sm:flex" aria-label="Principal">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={active ? "btn nav-link-active shrink-0" : "btn btn-secondary shrink-0"}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={16} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="mobile-tab-bar" aria-label="Navegação principal">
      <div className="flex h-16 items-stretch justify-around px-1">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={
                active
                  ? "mobile-tab mobile-tab-active"
                  : "mobile-tab text-muted"
              }
              aria-current={active ? "page" : undefined}
            >
              <span
                className={
                  active
                    ? "flex h-8 min-w-12 items-center justify-center rounded-full bg-emerald-100 px-3 text-pitch"
                    : "flex h-8 min-w-12 items-center justify-center px-3"
                }
              >
                <Icon size={21} aria-hidden="true" />
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
