"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { savePredictionAction } from "@/app/palpites/actions";
import type { PredictionActionState } from "@/app/palpites/actions";
import { TeamName } from "./TeamName";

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
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="match_id" value={matchId} />

      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <label className="flex flex-col gap-2">
          <span className="flex min-h-5 items-center text-xs font-semibold text-muted">
            <TeamName
              team={teamA}
              className="max-w-full"
              flagClassName="h-3 w-4"
              nameClassName="truncate"
            />
          </span>
          <input
            className="input text-center text-lg font-bold"
            type="number"
            min={0}
            max={99}
            name="guess_a"
            defaultValue={defaultGuessA}
            required
          />
        </label>
        <span className="pb-2 text-lg font-bold text-muted">x</span>
        <label className="flex flex-col gap-2">
          <span className="flex min-h-5 items-center text-xs font-semibold text-muted">
            <TeamName
              team={teamB}
              className="max-w-full"
              flagClassName="h-3 w-4"
              nameClassName="truncate"
            />
          </span>
          <input
            className="input text-center text-lg font-bold"
            type="number"
            min={0}
            max={99}
            name="guess_b"
            defaultValue={defaultGuessB}
            required
          />
        </label>
      </div>

      <button className="btn btn-primary w-full" type="submit" disabled={isPending}>
        <Save size={16} aria-hidden="true" />
        {isPending ? "Salvando..." : "Salvar palpite"}
      </button>

      {state.message ? (
        <p
          className={
            state.ok
              ? "text-sm font-semibold text-pitch"
              : "text-sm font-semibold text-coral"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
