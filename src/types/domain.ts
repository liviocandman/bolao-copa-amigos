import type { Database } from "./database";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Match = Database["public"]["Tables"]["matches"]["Row"];
export type Prediction = Database["public"]["Tables"]["predictions"]["Row"];
export type RankingRow = Database["public"]["Views"]["ranking"]["Row"];

export type MatchWithPrediction = Match & {
  prediction: Prediction | null;
};
