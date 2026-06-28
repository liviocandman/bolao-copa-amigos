import { EmptyState } from "@/components/EmptyState";
import { PredictionsDashboard } from "@/components/PredictionsDashboard";
import { getCurrentProfile } from "@/lib/auth";
import { resolveMatchesForDisplay } from "@/lib/knockout";
import { createClient } from "@/lib/supabase/server";
import type { MatchWithPrediction } from "@/types/domain";

type PalpitesPageProps = {
  searchParams?: Promise<{
    erro?: string;
  }>;
};

export default async function PalpitesPage({ searchParams }: PalpitesPageProps) {
  const params = await searchParams;
  const nowIso = new Date().toISOString();
  const profile = await getCurrentProfile();
  const activeProfile = profile?.status === "active" ? profile : null;
  const supabase = await createClient();

  const { data: matches, error: matchesError } = await supabase
    .from("matches")
    .select("*")
    .order("starts_at", { ascending: true });
  const predictions = activeProfile
    ? (
        await supabase
          .from("predictions")
          .select("*")
          .eq("user_id", activeProfile.id)
      ).data ?? []
    : [];

  const predictionByMatch = new Map(
    (predictions ?? []).map((prediction) => [prediction.match_id, prediction])
  );
  const rows: MatchWithPrediction[] = resolveMatchesForDisplay(
    (matches ?? []).map((match) => ({
      ...match,
      prediction: predictionByMatch.get(match.id) ?? null
    }))
  );

  return (
    <main className="page-shell">
      <section className="page-title">
        <h1>Palpites</h1>
        <p>
          {activeProfile
            ? `Bem-vindo, ${activeProfile.name}. Palpites ficam abertos até o início de cada partida.`
            : "Explore os jogos e faça login para salvar seus palpites."}
        </p>
      </section>

      {params?.erro === "admin" ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Área admin restrita.
        </div>
      ) : null}

      {matchesError ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Não foi possível carregar os jogos.
        </div>
      ) : rows.length ? (
        <PredictionsDashboard
          matches={rows}
          nowIso={nowIso}
          canSavePredictions={Boolean(activeProfile)}
        />
      ) : (
        <EmptyState
          title="Nenhum jogo cadastrado"
          description="Quando o admin criar os jogos, eles aparecem aqui."
        />
      )}
    </main>
  );
}
