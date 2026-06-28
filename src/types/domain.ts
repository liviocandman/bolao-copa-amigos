import type { Database } from "./database";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Match = Database["public"]["Tables"]["matches"]["Row"];
export type Prediction = Database["public"]["Tables"]["predictions"]["Row"];
export type RankingRow = Database["public"]["Views"]["ranking"]["Row"];

export type MatchWithPrediction = Match & {
  display_team_a?: string;
  display_team_b?: string;
  team_a_resolved?: boolean;
  team_b_resolved?: boolean;
  prediction: Prediction | null;
};

export type GroupStandingRow = {
  position: number;
  team: string;
  points: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
};

export type GroupStandings = {
  group: string;
  rows: GroupStandingRow[];
  hasProvisionalTie: boolean;
};

export type ResolvedMatch = Match & {
  display_team_a: string;
  display_team_b: string;
  team_a_resolved: boolean;
  team_b_resolved: boolean;
};

export type KnockoutRound = {
  phase: string;
  matches: ResolvedMatch[];
};
