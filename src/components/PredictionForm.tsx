"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import {
  initialPredictionState,
  savePredictionAction
} from "@/app/palpites/actions";

type PredictionFormProps = {
  matchId: string;
  defaultGuessA?: number;
  defaultGuessB?: number;
};

export function PredictionForm({
  matchId,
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
          <span className="label">Time A</span>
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
          <span className="label">Time B</span>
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
