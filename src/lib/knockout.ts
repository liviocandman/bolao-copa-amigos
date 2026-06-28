import { GROUP_PHASES, KNOCKOUT_PHASES, isKnockoutPhase } from "@/lib/phases";
import { buildGroupStandings, type StandingsMatch } from "@/lib/standings";
import type { KnockoutRound, Match, ResolvedMatch } from "@/types/domain";

export type MatchDisplayResolution = {
  display_team_a: string;
  display_team_b: string;
  team_a_resolved: boolean;
  team_b_resolved: boolean;
};

type ResolverMatch = Pick<
  Match,
  | "id"
  | "match_number"
  | "phase"
  | "team_a"
  | "team_b"
  | "score_a"
  | "score_b"
  | "winner_side"
  | "penalty_score_a"
  | "penalty_score_b"
  | "status"
  | "starts_at"
>;

type ParticipantResolution = {
  slot: string;
  team: string;
  isResolved: boolean;
};

type ThirdPlaceTeam = {
  group: string;
  team: string;
  points: number;
  goalDifference: number;
  goalsFor: number;
};

type ResolverContext = {
  matchByNumber: Map<number, ResolverMatch>;
  groupWinners: Map<string, string>;
  groupRunnersUp: Map<string, string>;
  thirdAssignments: Map<string, string>;
  outcomeMemo: Map<string, ParticipantResolution>;
};

const groupSlotPattern = /^([12])o\s+Grupo\s+([A-L])$/;
const thirdSlotPattern = /^3o\s+Grupo\s+([A-L](?:\/[A-L])*)$/;
const winnerSlotPattern = /^Vencedor Jogo\s+(\d+)$/;
const loserSlotPattern = /^Perdedor Jogo\s+(\d+)$/;

function sortByMatchOrder<T extends ResolverMatch>(matches: T[]) {
  return [...matches].sort((a, b) => {
    const numberA = a.match_number ?? Number.MAX_SAFE_INTEGER;
    const numberB = b.match_number ?? Number.MAX_SAFE_INTEGER;

    if (numberA !== numberB) {
      return numberA - numberB;
    }

    return new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime();
  });
}

function groupLetter(group: string) {
  return group.replace("Grupo ", "");
}

function getGroupMatches(matches: ResolverMatch[], group: string) {
  return matches.filter((match) => match.phase === group);
}

function isFinished<T extends Pick<ResolverMatch, "status" | "score_a" | "score_b">>(
  match: T
): match is T & { score_a: number; score_b: number; status: "finished" } {
  return (
    match.status === "finished" &&
    match.score_a !== null &&
    match.score_b !== null
  );
}

function getWinnerSide(
  match: ResolverMatch & { score_a: number; score_b: number; status: "finished" }
) {
  if (match.score_a > match.score_b) {
    return "a";
  }

  if (match.score_b > match.score_a) {
    return "b";
  }

  return match.winner_side;
}

function isGroupComplete(matches: ResolverMatch[], group: string) {
  const groupMatches = getGroupMatches(matches, group);

  return groupMatches.length >= 6 && groupMatches.every(isFinished);
}

function buildQualifiedGroupSlots(matches: ResolverMatch[]) {
  const standings = buildGroupStandings(matches as StandingsMatch[]);
  const winners = new Map<string, string>();
  const runnersUp = new Map<string, string>();

  for (const group of standings) {
    if (!isGroupComplete(matches, group.group)) {
      continue;
    }

    const letter = groupLetter(group.group);
    const winner = group.rows[0]?.team;
    const runnerUp = group.rows[1]?.team;

    if (winner) {
      winners.set(letter, winner);
    }

    if (runnerUp) {
      runnersUp.set(letter, runnerUp);
    }
  }

  return { standings, winners, runnersUp };
}

function buildBestThirdPlacedTeams(
  matches: ResolverMatch[],
  standings: ReturnType<typeof buildGroupStandings>
) {
  const allGroupsComplete = GROUP_PHASES.every((group) =>
    isGroupComplete(matches, group)
  );

  if (!allGroupsComplete) {
    return [];
  }

  return standings
    .map<ThirdPlaceTeam | null>((group) => {
      const third = group.rows[2];

      if (!third) {
        return null;
      }

      return {
        group: groupLetter(group.group),
        team: third.team,
        points: third.points,
        goalDifference: third.goalDifference,
        goalsFor: third.goalsFor
      };
    })
    .filter((row): row is ThirdPlaceTeam => Boolean(row))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDifference !== a.goalDifference) {
        return b.goalDifference - a.goalDifference;
      }
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;

      return a.group.localeCompare(b.group, "pt-BR");
    })
    .slice(0, 8);
}

function buildThirdAssignments(
  matches: ResolverMatch[],
  bestThirdPlacedTeams: ThirdPlaceTeam[]
) {
  const assignments = new Map<string, string>();
  const usedGroups = new Set<string>();
  const thirdSlots = sortByMatchOrder(matches)
    .filter((match) => isKnockoutPhase(match.phase))
    .flatMap((match) => [match.team_a, match.team_b])
    .filter((slot) => thirdSlotPattern.test(slot));

  for (const slot of thirdSlots) {
    const allowedGroups = slot.match(thirdSlotPattern)?.[1].split("/") ?? [];
    const selected = bestThirdPlacedTeams.find(
      (team) => allowedGroups.includes(team.group) && !usedGroups.has(team.group)
    );

    if (selected) {
      assignments.set(slot, selected.team);
      usedGroups.add(selected.group);
    }
  }

  return assignments;
}

function createResolverContext(matches: ResolverMatch[]): ResolverContext {
  const { standings, winners, runnersUp } = buildQualifiedGroupSlots(matches);
  const bestThirdPlacedTeams = buildBestThirdPlacedTeams(matches, standings);

  return {
    matchByNumber: new Map(
      matches
        .filter((match) => match.match_number !== null)
        .map((match) => [match.match_number!, match])
    ),
    groupWinners: winners,
    groupRunnersUp: runnersUp,
    thirdAssignments: buildThirdAssignments(matches, bestThirdPlacedTeams),
    outcomeMemo: new Map()
  };
}

function unresolved(slot: string): ParticipantResolution {
  return { slot, team: slot, isResolved: false };
}

function resolved(slot: string, team: string): ParticipantResolution {
  return { slot, team, isResolved: true };
}

function resolveMatchOutcome(
  matchNumber: number,
  outcome: "winner" | "loser",
  context: ResolverContext,
  trail: Set<string>
): ParticipantResolution {
  const memoKey = `${outcome}:${matchNumber}`;
  const memo = context.outcomeMemo.get(memoKey);

  if (memo) {
    return memo;
  }

  const slot = `${outcome === "winner" ? "Vencedor" : "Perdedor"} Jogo ${matchNumber}`;

  if (trail.has(memoKey)) {
    return unresolved(slot);
  }

  const match = context.matchByNumber.get(matchNumber);

  if (!match || !isFinished(match)) {
    return unresolved(slot);
  }

  const winnerSide = getWinnerSide(match);

  if (!winnerSide) {
    return unresolved(slot);
  }

  const nextTrail = new Set(trail);
  nextTrail.add(memoKey);

  const sideA = resolveParticipant(match.team_a, context, nextTrail);
  const sideB = resolveParticipant(match.team_b, context, nextTrail);
  const sideAWon = winnerSide === "a";
  const participant =
    outcome === "winner"
      ? sideAWon
        ? sideA
        : sideB
      : sideAWon
        ? sideB
        : sideA;
  const result = participant.isResolved ? participant : unresolved(slot);

  context.outcomeMemo.set(memoKey, result);
  return result;
}

function resolveParticipant(
  slot: string,
  context: ResolverContext,
  trail = new Set<string>()
): ParticipantResolution {
  const groupSlot = slot.match(groupSlotPattern);

  if (groupSlot) {
    const position = Number(groupSlot[1]);
    const group = groupSlot[2];
    const team =
      position === 1
        ? context.groupWinners.get(group)
        : context.groupRunnersUp.get(group);

    return team ? resolved(slot, team) : unresolved(slot);
  }

  const thirdSlot = slot.match(thirdSlotPattern);

  if (thirdSlot) {
    const team = context.thirdAssignments.get(slot);

    return team ? resolved(slot, team) : unresolved(slot);
  }

  const winnerSlot = slot.match(winnerSlotPattern);

  if (winnerSlot) {
    return resolveMatchOutcome(Number(winnerSlot[1]), "winner", context, trail);
  }

  const loserSlot = slot.match(loserSlotPattern);

  if (loserSlot) {
    return resolveMatchOutcome(Number(loserSlot[1]), "loser", context, trail);
  }

  return resolved(slot, slot);
}

export function resolveMatchesForDisplay<T extends ResolverMatch>(
  matches: T[]
): Array<T & MatchDisplayResolution> {
  const context = createResolverContext(matches);

  return matches.map((match) => {
    const teamA = resolveParticipant(match.team_a, context);
    const teamB = resolveParticipant(match.team_b, context);

    return {
      ...match,
      display_team_a: teamA.team,
      display_team_b: teamB.team,
      team_a_resolved: teamA.isResolved,
      team_b_resolved: teamB.isResolved
    };
  });
}

export function buildKnockoutRounds(matches: Match[]): KnockoutRound[] {
  const resolvedMatches = resolveMatchesForDisplay(matches).filter((match) =>
    isKnockoutPhase(match.phase)
  );

  return KNOCKOUT_PHASES.map((phase) => ({
    phase,
    matches: sortByMatchOrder(
      resolvedMatches.filter((match) => match.phase === phase)
    ) as ResolvedMatch[]
  })).filter((round) => round.matches.length > 0);
}
