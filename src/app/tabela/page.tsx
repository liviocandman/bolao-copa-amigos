import { EmptyState } from "@/components/EmptyState";
import { GroupStandingsTable } from "@/components/GroupStandingsTable";
import { KnockoutRounds } from "@/components/KnockoutRounds";
import { buildKnockoutRounds } from "@/lib/knockout";
import { buildGroupStandings } from "@/lib/standings";
import { createClient } from "@/lib/supabase/server";

export default async function TabelaPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .select("*")
    .order("phase", { ascending: true })
    .order("starts_at", { ascending: true });
  const groups = buildGroupStandings(data ?? []).filter(
    (group) => group.rows.length > 0
  );
  const knockoutRounds = buildKnockoutRounds(data ?? []);
  const hasProvisionalTie = groups.some((group) => group.hasProvisionalTie);

  return (
    <main className="page-shell">
      <section className="page-title">
        <h1>Tabela da Copa</h1>
        <p>
          Classificacao calculada automaticamente com os jogos finalizados. Os
          dois primeiros avancam, junto dos oito melhores terceiros colocados.
        </p>
      </section>

      <div className="flex flex-wrap gap-3 text-xs font-semibold text-muted">
        <span className="badge border-emerald-200 bg-emerald-50 text-pitch">
          1o e 2o: classificados
        </span>
        <span className="badge border-amber-200 bg-amber-50 text-amber-800">
          3o: disputa melhores terceiros
        </span>
      </div>

      {hasProvisionalTie ? (
        <p className="rounded-lg border border-line bg-white px-4 py-3 text-xs leading-5 text-muted shadow-sm">
          Empates que dependem de fair play ou ranking FIFA aparecem em ordem
          alfabética provisória.
        </p>
      ) : null}

      {error ? (
        <div className="rounded-lg border border-coral/30 bg-red-50 p-4 text-sm font-medium text-coral">
          Não foi possível carregar a tabela da Copa.
        </div>
      ) : groups.length ? (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {groups.map((group) => (
              <GroupStandingsTable key={group.group} standings={group} />
            ))}
          </div>

          {knockoutRounds.length ? (
            <KnockoutRounds rounds={knockoutRounds} />
          ) : null}
        </>
      ) : (
        <EmptyState
          title="Tabela indisponivel"
          description="Cadastre os jogos dos grupos para montar a classificação."
        />
      )}
    </main>
  );
}
