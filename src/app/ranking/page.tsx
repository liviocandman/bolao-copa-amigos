import { EmptyState } from "@/components/EmptyState";
import { RankingTable } from "@/components/RankingTable";
import { requireProfile } from "@/lib/auth";
import { sortRankingRows } from "@/lib/ranking";
import { createClient } from "@/lib/supabase/server";

export default async function RankingPage() {
  await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase.from("ranking").select("*");
  const rows = sortRankingRows(data ?? []);

  return (
    <main className="page-shell">
      <section className="page-title">
        <h1>Ranking</h1>
        <p>
          Ranking oficial dos participantes cadastrados. Ordem por pontos,
          placares cravados, resultados certos e nome.
        </p>
      </section>

      {error ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Nao foi possivel carregar o ranking.
        </div>
      ) : rows.length ? (
        <RankingTable rows={rows} />
      ) : (
        <EmptyState
          title="Ranking vazio"
          description="Participantes autorizados aparecem aqui depois do primeiro login."
        />
      )}
    </main>
  );
}
