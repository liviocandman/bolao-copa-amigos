import Link from "next/link";
import {
  BookOpen,
  ClipboardList,
  ListOrdered,
  LogOut,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { getCurrentProfile } from "@/lib/auth";
import { signOutAction } from "@/app/actions";

const links = [
  { href: "/palpites", label: "Palpites", icon: ClipboardList },
  { href: "/ranking", label: "Ranking", icon: Trophy },
  { href: "/tabela", label: "Tabela", icon: ListOrdered },
  { href: "/regras", label: "Regras", icon: BookOpen },
];

export async function Nav() {
  const profile = await getCurrentProfile();
  const navLinks =
    profile?.role === "admin"
      ? [...links, { href: "/admin", label: "Admin", icon: ShieldCheck }]
      : links;

  return (
    <header className="border-b border-line bg-white/86 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/palpites" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-pitch text-base font-black text-white">
              B
            </span>
            <span>
              <span className="block text-base font-bold text-ink">
                Bolao Copa Amigos
              </span>
              <span className="block text-xs text-muted">MVP privado</span>
            </span>
          </Link>

          {profile ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-muted sm:inline">
                {profile.name}
              </span>
              <form action={signOutAction}>
                <button className="btn btn-secondary" type="submit">
                  <LogOut size={16} aria-hidden="true" />
                  Sair
                </button>
              </form>
            </div>
          ) : (
            <Link href="/login" className="btn btn-primary">
              Entrar
            </Link>
          )}
        </div>

        {profile ? (
          <nav className="flex gap-2 overflow-x-auto pb-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="btn btn-secondary shrink-0"
                >
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>
    </header>
  );
}
