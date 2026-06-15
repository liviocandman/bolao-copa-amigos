"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, Check, CheckCircle2, LogIn, Save } from "lucide-react";
import { savePredictionAction } from "@/app/palpites/actions";
import type { PredictionActionState } from "@/app/palpites/actions";
import { TeamFlag } from "./TeamName";

type PredictionFormProps = {
  matchId: string;
  teamA: string;
  teamB: string;
  hasPrediction?: boolean;
  defaultGuessA?: number;
  defaultGuessB?: number;
  canSave: boolean;
};

const initialPredictionState: PredictionActionState = {
  ok: false,
  message: ""
};

export function PredictionForm({
  matchId,
  teamA,
  teamB,
  hasPrediction = false,
  defaultGuessA,
  defaultGuessB,
  canSave
}: PredictionFormProps) {
  const [state, formAction, isPending] = useActionState(
    savePredictionAction,
    initialPredictionState
  );
  const predictionStatus = !canSave
    ? "guest"
    : state.ok
      ? "saved"
      : hasPrediction
        ? "registered"
        : "pending";

  return (
    <form
      action={canSave ? formAction : undefined}
      onSubmit={(event) => {
        if (!canSave) event.preventDefault();
      }}
      className="flex flex-col gap-4 border-t border-line/70 bg-white/60 p-4 sm:p-5"
    >
      <input type="hidden" name="match_id" value={matchId} />

      <div
        className={
          predictionStatus === "pending" || predictionStatus === "guest"
            ? "flex items-start gap-2 rounded-md border border-canary/40 bg-amber-50 px-3 py-2 text-sm text-amber-900"
            : "flex items-start gap-2 rounded-md border border-pitch/20 bg-emerald-50 px-3 py-2 text-sm text-pitch"
        }
      >
        {predictionStatus === "pending" || predictionStatus === "guest" ? (
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
        ) : (
          <CheckCircle2 size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
        )}
        <span>
          <strong className="font-bold">
            {predictionStatus === "saved"
              ? "Palpite salvo"
              : predictionStatus === "registered"
                ? "Palpite registrado"
                : predictionStatus === "guest"
                  ? "Faça login para salvar"
                  : "Palpite pendente"}
          </strong>
          <span className="block text-xs leading-5">
            {predictionStatus === "guest"
              ? "O salvamento está disponível apenas para contas cadastradas."
              : predictionStatus === "pending"
              ? "Preencha o placar antes do início do jogo."
              : "Você ainda pode editar até o jogo começar."}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamFlag team={teamA} className="h-6 w-8" decorative />
          <span className="w-full break-words text-xs font-bold leading-4 text-ink sm:text-sm sm:leading-5">
            {teamA}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <input
            className="score-input"
            type="number"
            inputMode="numeric"
            min={0}
            max={99}
            name="guess_a"
            defaultValue={defaultGuessA}
            required
            aria-label={`Palpite para ${teamA}`}
          />
          <span className="px-0.5 text-base font-black text-muted">×</span>
          <input
            className="score-input"
            type="number"
            inputMode="numeric"
            min={0}
            max={99}
            name="guess_b"
            defaultValue={defaultGuessB}
            required
            aria-label={`Palpite para ${teamB}`}
          />
        </div>

        <div className="flex min-w-0 flex-col items-center gap-2 text-center">
          <TeamFlag team={teamB} className="h-6 w-8" decorative />
          <span className="w-full break-words text-xs font-bold leading-4 text-ink sm:text-sm sm:leading-5">
            {teamB}
          </span>
        </div>
      </div>

      {canSave ? (
        <button className="btn btn-primary w-full" type="submit" disabled={isPending}>
          {state.ok ? (
            <Check size={17} aria-hidden="true" />
          ) : (
            <Save size={17} aria-hidden="true" />
          )}
          {isPending ? "Salvando..." : state.ok ? "Palpite salvo" : "Salvar palpite"}
        </button>
      ) : (
        <Link href="/login" className="btn btn-primary w-full">
          <LogIn size={17} aria-hidden="true" />
          Faça login para salvar
        </Link>
      )}

      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.ok
              ? "text-center text-sm font-semibold text-pitch"
              : "text-center text-sm font-semibold text-coral"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
