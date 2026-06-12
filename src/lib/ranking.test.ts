import { describe, expect, it } from "vitest";
import { sortRankingRows } from "./ranking";
import type { RankingRow } from "@/types/domain";

const base = {
  user_id: "user",
  total_points: 0,
  exact_scores: 0,
  correct_results: 0,
  avatar_url: null
} satisfies Omit<RankingRow, "name">;

describe("sortRankingRows", () => {
  it("sorts by points, exact scores, correct results and name", () => {
    const rows: RankingRow[] = [
      {
        ...base,
        user_id: "a",
        name: "Bruno",
        total_points: 10,
        exact_scores: 1,
        correct_results: 3
      },
      {
        ...base,
        user_id: "b",
        name: "Ana",
        total_points: 10,
        exact_scores: 2,
        correct_results: 2
      },
      {
        ...base,
        user_id: "c",
        name: "Caio",
        total_points: 10,
        exact_scores: 1,
        correct_results: 4
      },
      {
        ...base,
        user_id: "d",
        name: "Duda",
        total_points: 8,
        exact_scores: 5,
        correct_results: 5
      }
    ];

    expect(sortRankingRows(rows).map((row) => row.name)).toEqual([
      "Ana",
      "Caio",
      "Bruno",
      "Duda"
    ]);
  });
});
