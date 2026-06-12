import { describe, expect, it } from "vitest";
import { buildGroupStandings, type StandingsMatch } from "./standings";

function match(
  teamA: string,
  teamB: string,
  scoreA: number | null = null,
  scoreB: number | null = null,
  options: Partial<StandingsMatch> = {}
): StandingsMatch {
  return {
    phase: "Grupo A",
    team_a: teamA,
    team_b: teamB,
    score_a: scoreA,
    score_b: scoreB,
    status: scoreA === null || scoreB === null ? "scheduled" : "finished",
    ...options
  };
}

function groupA(matches: StandingsMatch[]) {
  return buildGroupStandings(matches).find((group) => group.group === "Grupo A")!;
}

describe("buildGroupStandings", () => {
  it("lists all teams with zero statistics before results exist", () => {
    const standings = groupA([
      match("Mexico", "South Africa"),
      match("Korea Republic", "Czechia"),
      match("Mexico", "Korea Republic"),
      match("Czechia", "South Africa")
    ]);

    expect(standings.rows).toHaveLength(4);
    expect(
      standings.rows.every(
        (row) =>
          row.points === 0 &&
          row.played === 0 &&
          row.goalsFor === 0 &&
          row.goalsAgainst === 0
      )
    ).toBe(true);
    expect(standings.hasProvisionalTie).toBe(true);
  });

  it("calculates wins, draws, losses, goals and points", () => {
    const standings = groupA([
      match("Mexico", "South Africa", 2, 0),
      match("Korea Republic", "Czechia", 1, 1)
    ]);

    expect(standings.rows.map((row) => row.team)).toEqual([
      "Mexico",
      "Czechia",
      "Korea Republic",
      "South Africa"
    ]);
    expect(standings.rows[0]).toMatchObject({
      points: 3,
      played: 1,
      wins: 1,
      draws: 0,
      losses: 0,
      goalsFor: 2,
      goalsAgainst: 0,
      goalDifference: 2
    });
    expect(standings.rows[3]).toMatchObject({
      points: 0,
      played: 1,
      wins: 0,
      draws: 0,
      losses: 1,
      goalsFor: 0,
      goalsAgainst: 2,
      goalDifference: -2
    });
  });

  it("ignores scheduled matches and matches outside the group stage", () => {
    const standings = groupA([
      match("Mexico", "South Africa", 2, 0),
      match("Mexico", "Korea Republic"),
      match("Mexico", "South Africa", 9, 9, {
        phase: "Oitavas",
        status: "finished"
      })
    ]);

    expect(standings.rows.find((row) => row.team === "Mexico")).toMatchObject({
      points: 3,
      played: 1,
      goalsFor: 2,
      goalsAgainst: 0
    });
    expect(standings.rows.find((row) => row.team === "Korea Republic")).toMatchObject({
      points: 0,
      played: 0
    });
  });

  it("uses head-to-head before overall goal difference", () => {
    const standings = groupA([
      match("A", "B", 1, 0),
      match("A", "C", 0, 5),
      match("A", "D", 0, 0),
      match("B", "C", 5, 0),
      match("B", "D", 0, 0),
      match("C", "D", 0, 1)
    ]);

    expect(standings.rows.map((row) => row.team)).toEqual(["D", "A", "B", "C"]);
    expect(standings.rows.find((row) => row.team === "A")?.goalDifference).toBe(-4);
    expect(standings.rows.find((row) => row.team === "B")?.goalDifference).toBe(4);
  });

  it("recalculates the table when a finished score is corrected", () => {
    const original = groupA([
      match("Mexico", "South Africa", 1, 0),
      match("Korea Republic", "Czechia")
    ]);
    const corrected = groupA([
      match("Mexico", "South Africa", 0, 2),
      match("Korea Republic", "Czechia")
    ]);

    expect(original.rows[0].team).toBe("Mexico");
    expect(corrected.rows[0].team).toBe("South Africa");
  });

  it("keeps a stable provisional order when available criteria cannot break a tie", () => {
    const standings = groupA([
      match("Zulu", "Alpha", 0, 0),
      match("Beta", "Gama", 0, 0)
    ]);

    expect(standings.rows.map((row) => row.team)).toEqual([
      "Alpha",
      "Beta",
      "Gama",
      "Zulu"
    ]);
    expect(standings.hasProvisionalTie).toBe(true);
  });
});
