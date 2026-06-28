export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      allowed_emails: {
        Row: {
          email: string;
          role: "user" | "admin";
          created_at: string;
        };
        Insert: {
          email: string;
          role?: "user" | "admin";
          created_at?: string;
        };
        Update: {
          email?: string;
          role?: "user" | "admin";
          created_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          name: string;
          avatar_url: string | null;
          email: string;
          role: "user" | "admin";
          status: "active" | "blocked";
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          avatar_url?: string | null;
          email: string;
          role?: "user" | "admin";
          status?: "active" | "blocked";
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          avatar_url?: string | null;
          email?: string;
          role?: "user" | "admin";
          status?: "active" | "blocked";
          created_at?: string;
        };
        Relationships: [];
      };
      matches: {
        Row: {
          id: string;
          match_number: number | null;
          external_source: string | null;
          external_id: string | null;
          phase: string;
          team_a: string;
          team_b: string;
          starts_at: string;
          score_a: number | null;
          score_b: number | null;
          winner_side: "a" | "b" | null;
          penalty_score_a: number | null;
          penalty_score_b: number | null;
          status: "scheduled" | "finished";
          multiplier: 1 | 2 | 3;
          venue: string | null;
          city: string | null;
          country: string | null;
          source_local_date: string | null;
          result_source: "manual" | "fifa" | "api-football";
          last_synced_at: string | null;
          sync_error: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          match_number?: number | null;
          external_source?: string | null;
          external_id?: string | null;
          phase: string;
          team_a: string;
          team_b: string;
          starts_at: string;
          score_a?: number | null;
          score_b?: number | null;
          winner_side?: "a" | "b" | null;
          penalty_score_a?: number | null;
          penalty_score_b?: number | null;
          status?: "scheduled" | "finished";
          multiplier?: 1 | 2 | 3;
          venue?: string | null;
          city?: string | null;
          country?: string | null;
          source_local_date?: string | null;
          result_source?: "manual" | "fifa" | "api-football";
          last_synced_at?: string | null;
          sync_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          match_number?: number | null;
          external_source?: string | null;
          external_id?: string | null;
          phase?: string;
          team_a?: string;
          team_b?: string;
          starts_at?: string;
          score_a?: number | null;
          score_b?: number | null;
          winner_side?: "a" | "b" | null;
          penalty_score_a?: number | null;
          penalty_score_b?: number | null;
          status?: "scheduled" | "finished";
          multiplier?: 1 | 2 | 3;
          venue?: string | null;
          city?: string | null;
          country?: string | null;
          source_local_date?: string | null;
          result_source?: "manual" | "fifa" | "api-football";
          last_synced_at?: string | null;
          sync_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      predictions: {
        Row: {
          id: string;
          user_id: string;
          match_id: string;
          guess_a: number;
          guess_b: number;
          points: number | null;
          is_exact: boolean;
          is_result: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          match_id: string;
          guess_a: number;
          guess_b: number;
          points?: null;
          is_exact?: false;
          is_result?: false;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          match_id?: string;
          guess_a?: number;
          guess_b?: number;
          points?: number | null;
          is_exact?: boolean;
          is_result?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      ranking: {
        Row: {
          user_id: string;
          name: string;
          total_points: number;
          exact_scores: number;
          correct_results: number;
          avatar_url: string | null;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
