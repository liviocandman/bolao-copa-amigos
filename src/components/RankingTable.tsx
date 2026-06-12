import { RankingAvatar } from "@/components/RankingAvatar";
import type { RankingRow } from "@/types/domain";

type RankingTableProps = {
  rows: RankingRow[];
};

export function RankingTable({ rows }: RankingTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead className="bg-field text-xs uppercase tracking-normal text-muted">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Participante</th>
              <th className="px-4 py-3 text-right">Pontos</th>
              <th className="px-4 py-3 text-right">Cravadas</th>
              <th className="px-4 py-3 text-right">Resultados</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.user_id} className="border-t border-line">
                <td className="px-4 py-3 font-bold text-muted">{index + 1}</td>
                <td className="px-4 py-3 font-semibold text-ink">
                  <div className="flex min-w-0 items-center gap-3">
                    <RankingAvatar
                      name={row.name}
                      avatarUrl={row.avatar_url}
                    />
                    <span className="min-w-0 truncate">{row.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-right font-bold text-ink">
                  {row.total_points}
                </td>
                <td className="px-4 py-3 text-right">{row.exact_scores}</td>
                <td className="px-4 py-3 text-right">{row.correct_results}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
