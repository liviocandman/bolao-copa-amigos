import { AdminMatchForm } from "@/components/AdminMatchForm";
import { EmptyState } from "@/components/EmptyState";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  await requireProfile({ admin: true });
  const supabase = await createClient();
  const { data: matches, error } = await supabase
    .from("matches")
    .select("*")
    .order("starts_at", { ascending: true });

  return (
    <main className="page-shell">
      <section className="page-title">
        <h1>Admin</h1>
        <p>Cadastre jogos, lance placares e finalize partidas.</p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-ink">Novo jogo</h2>
        <AdminMatchForm />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold text-ink">Jogos cadastrados</h2>

        {error ? (
          <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
            Nao foi possivel carregar os jogos.
          </div>
        ) : matches?.length ? (
          <div className="grid gap-4">
            {matches.map((match) => (
              <AdminMatchForm key={match.id} match={match} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="Nenhum jogo cadastrado"
            description="Crie o primeiro jogo pelo formulario acima."
          />
        )}
      </section>
    </main>
  );
}
