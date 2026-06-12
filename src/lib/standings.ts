import { GROUP_PHASES, isGroupPhase } from "@/lib/phases";
import type { GroupStandingRow, GroupStandings, Match } from "@/types/domain";

export type StandingsMatch = Pick<
  Match,
  "phase" | "team_a" | "team_b" | "score_a" | "score_b" | "status"
>;

type MutableStandingRow = Omit<GroupStandingRow, "position">;

type RankedTeam = {
  row: MutableStandingRow;
  unresolved: boolean;
};

type MiniTableRow = {
  points: number;
  goalsFor: number;
  goalsAgainst: number;
};

function createRow(team: string): MutableStandingRow {
  return {
    team,
    points: 0,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    goalDifference: 0
  };
}

function isFinishedMatch(
  match: StandingsMatch
): match is StandingsMatch & { score_a: number; score_b: number } {
  return (
    match.status === "finished" &&
    match.score_a !== null &&
    match.score_b !== null
  );
}

function applyResult(
  teamA: MutableStandingRow,
  teamB: MutableStandingRow,
  scoreA: number,
  scoreB: number
) {
  teamA.played += 1;
  teamB.played += 1;
  teamA.goalsFor += scoreA;
  teamA.goalsAgainst += scoreB;
  teamB.goalsFor += scoreB;
  teamB.goalsAgainst += scoreA;

  if (scoreA === scoreB) {
    teamA.draws += 1;
    teamB.draws += 1;
    teamA.points += 1;
    teamB.points += 1;
  } else if (scoreA > scoreB) {
    teamA.wins += 1;
    teamB.losses += 1;
    teamA.points += 3;
  } else {
    teamB.wins += 1;
    teamA.losses += 1;
    teamB.points += 3;
  }

  teamA.goalDifference = teamA.goalsFor - teamA.goalsAgainst;
  teamB.goalDifference = teamB.goalsFor - teamB.goalsAgainst;
}

function buildMiniTable(
  teams: MutableStandingRow[],
  matches: StandingsMatch[]
) {
  const teamNames = new Set(teams.map((team) => team.team));
  const miniTable = new Map<string, MiniTableRow>(
    teams.map((team) => [
      team.team,
      { points: 0, goalsFor: 0, goalsAgainst: 0 }
    ])
  );

  for (const match of matches) {
    if (
      !isFinishedMatch(match) ||
      !teamNames.has(match.team_a) ||
      !teamNames.has(match.team_b)
    ) {
      continue;
    }

    const teamA = miniTable.get(match.team_a);
    const teamB = miniTable.get(match.team_b);

    if (!teamA || !teamB) {
      continue;
    }

    teamA.goalsFor += match.score_a;
    teamA.goalsAgainst += match.score_b;
    teamB.goalsFor += match.score_b;
    teamB.goalsAgainst += match.score_a;

    if (match.score_a === match.score_b) {
      teamA.points += 1;
      teamB.points += 1;
    } else if (match.score_a > match.score_b) {
      teamA.points += 3;
    } else {
      teamB.points += 3;
    }
  }

  return miniTable;
}

function groupByKey<T>(items: T[], getKey: (item: T) => string) {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const key = getKey(item);
    const group = groups.get(key) ?? [];
    group.push(item);
    groups.set(key, group);
  }

  return [...groups.values()];
}

function rankByAvailableOverallCriteria(
  teams: MutableStandingRow[]
): RankedTeam[] {
  const ordered = [...teams].sort((a, b) => {
    if (b.goalDifference !== a.goalDifference) {
      return b.goalDifference - a.goalDifference;
    }

    if (b.goalsFor !== a.goalsFor) {
      return b.goalsFor - a.goalsFor;
    }

    return a.team.localeCompare(b.team, "pt-BR");
  });
  const unresolvedKeys = new Set(
    groupByKey(
      ordered,
      (team) => `${team.goalDifference}:${team.goalsFor}`
    )
      .filter((group) => group.length > 1)
      .flatMap((group) => group.map((team) => team.team))
  );

  return ordered.map((row) => ({
    row,
    unresolved: unresolvedKeys.has(row.team)
  }));
}

function rankEqualPointsTeams(
  teams: MutableStandingRow[],
  matches: StandingsMatch[]
): RankedTeam[] {
  if (teams.length <= 1) {
    return teams.map((row) => ({ row, unresolved: false }));
  }

  const miniTable = buildMiniTable(teams, matches);
  const ordered = [...teams].sort((a, b) => {
    const metricsA = miniTable.get(a.team)!;
    const metricsB = miniTable.get(b.team)!;
    const goalDifferenceA = metricsA.goalsFor - metricsA.goalsAgainst;
    const goalDifferenceB = metricsB.goalsFor - metricsB.goalsAgainst;

    if (metricsB.points !== metricsA.points) {
      return metricsB.points - metricsA.points;
    }

    if (goalDifferenceB !== goalDifferenceA) {
      return goalDifferenceB - goalDifferenceA;
    }

    return metricsB.goalsFor - metricsA.goalsFor;
  });
  const tiedGroups = groupByKey(ordered, (team) => {
    const metrics = miniTable.get(team.team)!;
    return `${metrics.points}:${metrics.goalsFor - metrics.goalsAgainst}:${metrics.goalsFor}`;
  });

  if (tiedGroups.length === 1) {
    return rankByAvailableOverallCriteria(teams);
  }

  return tiedGroups.flatMap((group) =>
    group.length === 1
      ? [{ row: group[0], unresolved: false }]
      : rankEqualPointsTeams(group, matches)
  );
}

function rankGroup(rows: MutableStandingRow[], matches: StandingsMatch[]) {
  const pointGroups = groupByKey(
    [...rows].sort((a, b) => b.points - a.points),
    (team) => String(team.points)
  );

  return pointGroups.flatMap((group) => rankEqualPointsTeams(group, matches));
}

export function buildGroupStandings(matches: StandingsMatch[]): GroupStandings[] {
  const groupMatches = new Map(
    GROUP_PHASES.map((group) => [group, [] as StandingsMatch[]])
  );

  for (const match of matches) {
    if (isGroupPhase(match.phase)) {
      groupMatches.get(match.phase)!.push(match);
    }
  }

  return GROUP_PHASES.map((group) => {
    const matchesInGroup = groupMatches.get(group)!;
    const rows = new Map<string, MutableStandingRow>();

    for (const match of matchesInGroup) {
      if (!rows.has(match.team_a)) {
        rows.set(match.team_a, createRow(match.team_a));
      }

      if (!rows.has(match.team_b)) {
        rows.set(match.team_b, createRow(match.team_b));
      }

      if (isFinishedMatch(match)) {
        applyResult(
          rows.get(match.team_a)!,
          rows.get(match.team_b)!,
          match.score_a,
          match.score_b
        );
      }
    }

    const ranked = rankGroup([...rows.values()], matchesInGroup);

    return {
      group,
      rows: ranked.map(({ row }, index) => ({ ...row, position: index + 1 })),
      hasProvisionalTie: ranked.some((team) => team.unresolved)
    };
  });
}
