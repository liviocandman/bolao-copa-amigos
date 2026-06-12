import type { RankingRow } from "@/types/domain";

export function sortRankingRows(rows: RankingRow[]) {
  return [...rows].sort((a, b) => {
    if (b.total_points !== a.total_points) {
      return b.total_points - a.total_points;
    }

    if (b.exact_scores !== a.exact_scores) {
      return b.exact_scores - a.exact_scores;
    }

    if (b.correct_results !== a.correct_results) {
      return b.correct_results - a.correct_results;
    }

    return a.name.localeCompare(b.name, "pt-BR");
  });
}
