import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";
import { getCurrentProfile } from "@/lib/auth";
import { getSupabaseEnv } from "@/lib/supabase/config";

type LoginPageProps = {
  searchParams?: Promise<{
    config?: string;
    erro?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const configured = getSupabaseEnv().isConfigured;
  const profile = await getCurrentProfile();

  if (profile?.status === "active") {
    redirect("/palpites");
  }

  return (
    <main className="page-shell max-w-2xl">
      <section className="page-title">
        <h1>Entrar no bolão</h1>
        <p>Entre com Google para salvar e acompanhar seus palpites.</p>
      </section>

      {!configured || params?.config === "missing" ? (
        <div className="rounded-lg border border-canary bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          Configure NEXT_PUBLIC_SUPABASE_URL e
          NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY antes de usar o login.
        </div>
      ) : null}

      {params?.erro === "auth" ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Não foi possível concluir o login. Confirme se o provedor está ativo.
        </div>
      ) : null}

      {params?.erro === "perfil" ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Sua conta foi autenticada, mas o perfil do bolão não foi criado.
          Confirme se as migrations do Supabase foram aplicadas.
        </div>
      ) : null}

      {params?.erro === "bloqueado" || profile?.status === "blocked" ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Esta conta está bloqueada para acessar o bolão. Fale com o
          administrador.
        </div>
      ) : null}

      <LoginForm disabled={!configured || profile?.status === "blocked"} />
    </main>
  );
}
