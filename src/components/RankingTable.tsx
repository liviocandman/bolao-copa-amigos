import { RankingAvatar } from "@/components/RankingAvatar";
import type { RankingRow } from "@/types/domain";

type RankingTableProps = {
  rows: RankingRow[];
};

export function RankingTable({ rows }: RankingTableProps) {
  const getPositionDisplay = (index: number) => {
    if (index === 0) return <span className="text-base" title="1º Lugar">🥇</span>;
    if (index === 1) return <span className="text-base" title="2º Lugar">🥈</span>;
    if (index === 2) return <span className="text-base" title="3º Lugar">🥉</span>;
    return <span className="text-muted font-bold">{index + 1}</span>;
  };

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-field text-xs uppercase tracking-normal text-muted">
            <tr>
              <th className="w-12 px-4 py-3 text-center">#</th>
              <th className="px-4 py-3">Participante</th>
              <th className="px-4 py-3 text-right">Pontos</th>
              <th className="hidden sm:table-cell px-4 py-3 text-right">Cravadas</th>
              <th className="hidden sm:table-cell px-4 py-3 text-right">Resultados</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.user_id} className="border-t border-line">
                <td className="px-4 py-3 text-center">{getPositionDisplay(index)}</td>
                <td className="px-4 py-3 font-semibold text-ink">
                  <div className="flex min-w-0 items-center gap-3">
                    <RankingAvatar
                      name={row.name}
                      avatarUrl={row.avatar_url}
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block truncate">{row.name}</span>
                      <span className="block sm:hidden text-[10px] font-normal text-muted mt-0.5">
                        {row.exact_scores} cravadas · {row.correct_results} res.
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-bold text-ink">
                  {row.total_points}
                </td>
                <td className="hidden sm:table-cell px-4 py-3 text-right">{row.exact_scores}</td>
                <td className="hidden sm:table-cell px-4 py-3 text-right">{row.correct_results}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
