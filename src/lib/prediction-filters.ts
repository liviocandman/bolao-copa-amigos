import { getLocalDateKey } from "@/lib/dates";
import { getMatchState } from "@/lib/match-status";
import type { MatchWithPrediction } from "@/types/domain";

export type PredictionFilter = "today" | "upcoming" | "closed";

export function filterPredictionMatches(
  matches: MatchWithPrediction[],
  filter: PredictionFilter,
  now = new Date()
) {
  const todayKey = getLocalDateKey(now);

  return matches.filter((match) => {
    const state = getMatchState(match, now);

    if (filter === "today") {
      return getLocalDateKey(match.starts_at) === todayKey;
    }

    if (filter === "upcoming") {
      return state === "open";
    }

    return state !== "open";
  });
}

export function getPredictionFilterCounts(
  matches: MatchWithPrediction[],
  now = new Date()
) {
  return {
    today: filterPredictionMatches(matches, "today", now).length,
    upcoming: filterPredictionMatches(matches, "upcoming", now).length,
    closed: filterPredictionMatches(matches, "closed", now).length
  };
}

export function getDefaultPredictionFilter(
  matches: MatchWithPrediction[],
  now = new Date()
): PredictionFilter {
  const counts = getPredictionFilterCounts(matches, now);

  if (counts.today > 0) return "today";
  if (counts.upcoming > 0) return "upcoming";

  return "closed";
}
