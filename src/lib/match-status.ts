import type { Match } from "@/types/domain";

export type MatchState = "open" | "locked" | "finished";

export function getMatchState(
  match: Pick<Match, "starts_at" | "status">,
  now = new Date()
): MatchState {
  if (match.status === "finished") {
    return "finished";
  }

  return now.getTime() >= new Date(match.starts_at).getTime()
    ? "locked"
    : "open";
}

export function getMatchStateLabel(state: MatchState) {
  const labels: Record<MatchState, string> = {
    open: "Aberto",
    locked: "Travado",
    finished: "Finalizado"
  };

  return labels[state];
}
