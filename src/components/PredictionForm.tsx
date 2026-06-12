"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { savePredictionAction } from "@/app/palpites/actions";
import type { PredictionActionState } from "@/app/palpites/actions";
import { TeamName, TeamFlag } from "./TeamName";

type PredictionFormProps = {
  matchId: string;
  teamA: string;
  teamB: string;
  defaultGuessA?: number;
  defaultGuessB?: number;
};

const initialPredictionState: PredictionActionState = {
  ok: false,
  message: ""
};

export function PredictionForm({
  matchId,
  teamA,
  teamB,
  defaultGuessA,
  defaultGuessB
}: PredictionFormProps) {
  const [state, formAction, isPending] = useActionState(
    savePredictionAction,
    initialPredictionState
  );

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-3 border-t border-line/60 pt-3">
      <input type="hidden" name="match_id" value={matchId} />

      <div className="flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Time A */}
        <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-2.5 min-w-0">
          <span className="truncate text-xs sm:text-sm font-semibold text-ink text-right">
            {teamA}
          </span>
          <TeamFlag team={teamA} className="h-3.5 w-5 shrink-0" decorative />
        </div>

        {/* Placar Inputs */}
        <div className="flex items-center gap-1 shrink-0">
          <input
            className="w-10 h-9 sm:w-14 sm:h-11 text-center text-base sm:text-lg font-bold rounded-md border border-line bg-white outline-none ring-ocean/10 transition focus:border-pitch focus:ring-4"
            type="number"
            min={0}
            max={99}
            name="guess_a"
            defaultValue={defaultGuessA}
            required
            aria-label={`Palpite para ${teamA}`}
          />
          <span className="text-muted font-bold text-sm sm:text-base px-0.5">x</span>
          <input
            className="w-10 h-9 sm:w-14 sm:h-11 text-center text-base sm:text-lg font-bold rounded-md border border-line bg-white outline-none ring-ocean/10 transition focus:border-pitch focus:ring-4"
            type="number"
            min={0}
            max={99}
            name="guess_b"
            defaultValue={defaultGuessB}
            required
            aria-label={`Palpite para ${teamB}`}
          />
        </div>

        {/* Time B */}
        <div className="flex flex-1 items-center justify-start gap-1.5 sm:gap-2.5 min-w-0">
          <TeamFlag team={teamB} className="h-3.5 w-5 shrink-0" decorative />
          <span className="truncate text-xs sm:text-sm font-semibold text-ink text-left">
            {teamB}
          </span>
        </div>
      </div>

      <button className="btn btn-primary w-full mt-1" type="submit" disabled={isPending}>
        <Save size={16} aria-hidden="true" />
        {isPending ? "Salvando..." : "Salvar palpite"}
      </button>

      {state.message ? (
        <p
          className={
            state.ok
              ? "text-sm font-semibold text-pitch text-center"
              : "text-sm font-semibold text-coral text-center"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
