import { describe, expect, it } from "vitest";
import {
  filterPredictionMatches,
  getDefaultPredictionFilter,
  getPredictionFilterCounts
} from "./prediction-filters";
import type { MatchWithPrediction } from "@/types/domain";

const now = new Date("2026-06-15T15:00:00Z");

function buildMatch(
  id: string,
  startsAt: string,
  options: { predicted?: boolean; status?: "scheduled" | "finished" } = {}
): MatchWithPrediction {
  return {
    id,
    match_number: null,
    external_source: null,
    external_id: null,
    phase: "Grupo A",
    team_a: "Brasil",
    team_b: "Marrocos",
    starts_at: startsAt,
    score_a: null,
    score_b: null,
    status: options.status ?? "scheduled",
    multiplier: 1,
    venue: null,
    city: null,
    country: null,
    source_local_date: null,
    result_source: "manual",
    last_synced_at: null,
    sync_error: null,
    created_at: startsAt,
    updated_at: startsAt,
    prediction: options.predicted
      ? {
          id: `prediction-${id}`,
          user_id: "user-1",
          match_id: id,
          guess_a: 2,
          guess_b: 1,
          points: 0,
          is_exact: false,
          is_result: false,
          created_at: startsAt,
          updated_at: startsAt
        }
      : null
  };
}

const matches = [
  buildMatch("pending", "2026-06-15T22:00:00Z"),
  buildMatch("predicted", "2026-06-15T23:00:00Z", { predicted: true }),
  buildMatch("future", "2026-06-17T22:00:00Z"),
  buildMatch("locked", "2026-06-14T22:00:00Z"),
  buildMatch("finished", "2026-06-13T22:00:00Z", { status: "finished" })
];

describe("prediction filters", () => {
  it("counts the useful mobile views", () => {
    expect(getPredictionFilterCounts(matches, now)).toEqual({
      pending: 2,
      today: 2,
      upcoming: 3,
      closed: 2
    });
  });

  it("shows only open matches without a prediction as pending", () => {
    expect(
      filterPredictionMatches(matches, "pending", now).map((match) => match.id)
    ).toEqual(["pending", "future"]);
  });

  it("defaults to pending when there is still work to do", () => {
    expect(getDefaultPredictionFilter(matches, now)).toBe("pending");
  });
});
