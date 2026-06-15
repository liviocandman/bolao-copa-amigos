import Image from "next/image";
import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions";
import { NavLinks } from "@/components/NavLinks";
import { getCurrentProfile } from "@/lib/auth";

export async function Nav() {
  const profile = await getCurrentProfile();
  const activeProfile = profile?.status === "active" ? profile : null;

  return (
    <>
      <header className="border-b border-line bg-gradient-to-br from-white to-emerald-50/40 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/palpites" className="flex min-h-11 items-center gap-3">
              <Image
                src="/logo-trofeu-copa.jpg"
                alt=""
                width={44}
                height={44}
                priority
                className="h-11 w-11 rounded-full border border-canary/40 object-cover shadow-sm ring-2 ring-white"
              />
              <span className="block text-base font-bold text-ink">
                Bolão Copa Amigos
              </span>
            </Link>

            {activeProfile ? (
              <div className="flex items-center gap-3">
                <span className="hidden text-sm text-muted sm:inline">
                  {activeProfile.name}
                </span>
                <form action={signOutAction}>
                  <button
                    className="btn btn-secondary px-3"
                    type="submit"
                    aria-label="Sair da conta"
                    title="Sair da conta"
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span className="hidden sm:inline">Sair</span>
                  </button>
                </form>
              </div>
            ) : (
              <Link href="/login" className="btn btn-primary">
                <LogIn size={16} aria-hidden="true" />
                Entrar
              </Link>
            )}
          </div>

          <NavLinks
            isAdmin={activeProfile?.role === "admin"}
            variant="desktop"
          />
        </div>
      </header>

      <NavLinks
        isAdmin={activeProfile?.role === "admin"}
        variant="mobile"
      />
    </>
  );
}
