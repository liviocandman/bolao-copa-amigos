import { describe, expect, it } from "vitest";
import { buildKnockoutRounds, resolveMatchesForDisplay } from "./knockout";
import type { Match } from "@/types/domain";

const baseDate = "2026-06-20T18:00:00Z";

function match(
  id: string,
  matchNumber: number,
  phase: string,
  teamA: string,
  teamB: string,
  scoreA: number | null = null,
  scoreB: number | null = null,
  options: Partial<
    Pick<Match, "winner_side" | "penalty_score_a" | "penalty_score_b">
  > = {}
): Match {
  return {
    id,
    match_number: matchNumber,
    external_source: null,
    external_id: null,
    phase,
    team_a: teamA,
    team_b: teamB,
    starts_at: baseDate,
    score_a: scoreA,
    score_b: scoreB,
    winner_side: options.winner_side ?? null,
    penalty_score_a: options.penalty_score_a ?? null,
    penalty_score_b: options.penalty_score_b ?? null,
    status: scoreA === null || scoreB === null ? "scheduled" : "finished",
    multiplier: phase.startsWith("Grupo") ? 1 : phase === "Final" ? 3 : 2,
    venue: null,
    city: null,
    country: null,
    source_local_date: null,
    result_source: "manual",
    last_synced_at: null,
    sync_error: null,
    created_at: baseDate,
    updated_at: baseDate
  };
}

function groupMatches(
  group: string,
  teams: [string, string, string, string],
  thirdWinGoals = 1
) {
  const phase = `Grupo ${group}`;
  const [first, second, third, fourth] = teams;

  return [
    match(`${group}-1`, 1, phase, first, second, 3, 0),
    match(`${group}-2`, 2, phase, first, third, 3, 0),
    match(`${group}-3`, 3, phase, first, fourth, 3, 0),
    match(`${group}-4`, 4, phase, second, third, 2, 0),
    match(`${group}-5`, 5, phase, second, fourth, 2, 0),
    match(`${group}-6`, 6, phase, third, fourth, thirdWinGoals, 0)
  ];
}

function allCompleteGroups() {
  return "ABCDEFGHIJKL".split("").flatMap((group, index) =>
    groupMatches(
      group,
      [`${group}1`, `${group}2`, `${group}3`, `${group}4`] as [
        string,
        string,
        string,
        string
      ],
      index + 1
    )
  );
}

describe("knockout resolver", () => {
  it("resolves first and second placed group slots after the group is complete", () => {
    const matches = [
      ...groupMatches("A", ["A1", "A2", "A3", "A4"]),
      match("73", 73, "16 avos", "1o Grupo A", "2o Grupo A")
    ];

    const resolved = resolveMatchesForDisplay(matches).find(
      (item) => item.match_number === 73
    );

    expect(resolved).toMatchObject({
      display_team_a: "A1",
      display_team_b: "A2",
      team_a_resolved: true,
      team_b_resolved: true
    });
  });

  it("keeps group slots unresolved while the group still has pending matches", () => {
    const matches = [
      match("A-1", 1, "Grupo A", "A1", "A2", 1, 0),
      match("73", 73, "16 avos", "1o Grupo A", "2o Grupo A")
    ];

    const resolved = resolveMatchesForDisplay(matches).find(
      (item) => item.match_number === 73
    );

    expect(resolved).toMatchObject({
      display_team_a: "1o Grupo A",
      display_team_b: "2o Grupo A",
      team_a_resolved: false,
      team_b_resolved: false
    });
  });

  it("resolves third-place slots by points, goal difference and goals for", () => {
    const matches = [
      ...allCompleteGroups(),
      match("74", 74, "16 avos", "1o Grupo E", "3o Grupo A/B/C/D/F")
    ];

    const resolved = resolveMatchesForDisplay(matches).find(
      (item) => item.match_number === 74
    );

    expect(resolved).toMatchObject({
      display_team_a: "E1",
      display_team_b: "F3",
      team_a_resolved: true,
      team_b_resolved: true
    });
  });

  it("resolves winners of earlier knockout matches", () => {
    const matches = [
      ...groupMatches("A", ["A1", "A2", "A3", "A4"]),
      ...groupMatches("B", ["B1", "B2", "B3", "B4"]),
      match("73", 73, "16 avos", "2o Grupo A", "2o Grupo B", 2, 0),
      match("90", 90, "Oitavas", "Vencedor Jogo 73", "B1")
    ];

    const rounds = buildKnockoutRounds(matches);
    const roundOf16 = rounds
      .find((round) => round.phase === "Oitavas")
      ?.matches.find((item) => item.match_number === 90);

    expect(roundOf16).toMatchObject({
      display_team_a: "A2",
      display_team_b: "B1",
      team_a_resolved: true,
      team_b_resolved: true
    });
  });

  it("resolves tied knockout matches using the selected winner side", () => {
    const matches = [
      ...groupMatches("A", ["A1", "A2", "A3", "A4"]),
      ...groupMatches("B", ["B1", "B2", "B3", "B4"]),
      match("73", 73, "16 avos", "2o Grupo A", "2o Grupo B", 1, 1, {
        winner_side: "b",
        penalty_score_a: 4,
        penalty_score_b: 5
      }),
      match("90", 90, "Oitavas", "Vencedor Jogo 73", "B1")
    ];

    const resolved = resolveMatchesForDisplay(matches).find(
      (item) => item.match_number === 90
    );

    expect(resolved).toMatchObject({
      display_team_a: "B2",
      display_team_b: "B1",
      team_a_resolved: true,
      team_b_resolved: true
    });
  });

  it("keeps tied knockout matches unresolved without a selected winner side", () => {
    const matches = [
      ...groupMatches("A", ["A1", "A2", "A3", "A4"]),
      ...groupMatches("B", ["B1", "B2", "B3", "B4"]),
      match("73", 73, "16 avos", "2o Grupo A", "2o Grupo B", 1, 1),
      match("90", 90, "Oitavas", "Vencedor Jogo 73", "B1")
    ];

    const resolved = resolveMatchesForDisplay(matches).find(
      (item) => item.match_number === 90
    );

    expect(resolved).toMatchObject({
      display_team_a: "Vencedor Jogo 73",
      display_team_b: "B1",
      team_a_resolved: false,
      team_b_resolved: true
    });
  });
});
