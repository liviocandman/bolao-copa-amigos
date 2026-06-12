import type { GroupStandings } from "@/types/domain";
import { TeamName } from "./TeamName";

type GroupStandingsTableProps = {
  standings: GroupStandings;
};

function formatGoalDifference(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function positionClass(position: number) {
  if (position <= 2) {
    return "border-l-4 border-l-pitch bg-emerald-50/50";
  }

  if (position === 3) {
    return "border-l-4 border-l-canary bg-amber-50/50";
  }

  return "border-l-4 border-l-transparent";
}

export function GroupStandingsTable({ standings }: GroupStandingsTableProps) {
  return (
    <section className="overflow-hidden rounded-lg border border-line bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="text-lg font-bold text-ink">{standings.group}</h2>
        <span className="text-xs font-semibold text-muted">
          {standings.rows.length}/4 selecoes
        </span>
      </div>

      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse text-left text-sm"
          aria-label={`Classificacao do ${standings.group}`}
        >
          <thead className="bg-field text-xs uppercase tracking-normal text-muted">
            <tr>
              <th className="w-10 px-2 py-3 text-center">#</th>
              <th className="px-2 py-3">Selecao</th>
              <th className="px-2 py-3 text-right">Pts</th>
              <th className="px-2 py-3 text-right">J</th>
              <th className="hidden sm:table-cell px-2 py-3 text-right">V</th>
              <th className="hidden sm:table-cell px-2 py-3 text-right">E</th>
              <th className="hidden sm:table-cell px-2 py-3 text-right">D</th>
              <th className="hidden sm:table-cell px-2 py-3 text-right">GP</th>
              <th className="hidden sm:table-cell px-2 py-3 text-right">GC</th>
              <th className="px-2 py-3 text-right">SG</th>
            </tr>
          </thead>
          <tbody>
            {standings.rows.map((row) => (
              <tr
                key={row.team}
                className={`border-t border-line ${positionClass(row.position)}`}
              >
                <td className="px-2 py-3 text-center font-bold text-muted">
                  {row.position}
                </td>
                <td className="px-2 py-3 font-semibold text-ink">
                  <TeamName
                    team={row.team}
                    className="max-w-[200px]"
                    nameClassName="truncate"
                  />
                </td>
                <td className="px-2 py-3 text-right font-bold text-ink">
                  {row.points}
                </td>
                <td className="px-2 py-3 text-right">{row.played}</td>
                <td className="hidden sm:table-cell px-2 py-3 text-right">{row.wins}</td>
                <td className="hidden sm:table-cell px-2 py-3 text-right">{row.draws}</td>
                <td className="hidden sm:table-cell px-2 py-3 text-right">{row.losses}</td>
                <td className="hidden sm:table-cell px-2 py-3 text-right">{row.goalsFor}</td>
                <td className="hidden sm:table-cell px-2 py-3 text-right">{row.goalsAgainst}</td>
                <td className="px-2 py-3 text-right font-semibold">
                  {formatGoalDifference(row.goalDifference)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
