import { EmptyState } from "@/components/EmptyState";
import { MatchCard } from "@/components/MatchCard";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MatchWithPrediction } from "@/types/domain";

type PalpitesPageProps = {
  searchParams?: Promise<{
    erro?: string;
  }>;
};

export default async function PalpitesPage({ searchParams }: PalpitesPageProps) {
  const params = await searchParams;
  const profile = await requireProfile();
  const supabase = await createClient();

  const [{ data: matches, error: matchesError }, { data: predictions }] =
    await Promise.all([
      supabase.from("matches").select("*").order("starts_at", {
        ascending: true
      }),
      supabase.from("predictions").select("*").eq("user_id", profile.id)
    ]);

  const predictionByMatch = new Map(
    (predictions ?? []).map((prediction) => [prediction.match_id, prediction])
  );
  const rows: MatchWithPrediction[] = (matches ?? []).map((match) => ({
    ...match,
    prediction: predictionByMatch.get(match.id) ?? null
  }));

  return (
    <main className="page-shell">
      <section className="page-title">
        <h1>Palpites</h1>
        <p>
          Bem-vindo, {profile.name}. Palpites ficam abertos ate o inicio de
          cada partida.
        </p>
      </section>

      {params?.erro === "admin" ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Area admin restrita.
        </div>
      ) : null}

      {matchesError ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Nao foi possivel carregar os jogos.
        </div>
      ) : rows.length ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {rows.map((match) => (
            <MatchCard key={match.id} match={match} />
          ))}
        </section>
      ) : (
        <EmptyState
          title="Nenhum jogo cadastrado"
          description="Quando o admin criar os jogos, eles aparecem aqui."
        />
      )}
    </main>
  );
}
