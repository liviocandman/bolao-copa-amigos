import { Clock, Lock, Trophy } from "lucide-react";
import { formatDateTime } from "@/lib/dates";
import { getMatchState, getMatchStateLabel } from "@/lib/match-status";
import type { MatchWithPrediction } from "@/types/domain";
import { PredictionForm } from "./PredictionForm";
import { TeamName } from "./TeamName";

type MatchCardProps = {
  match: MatchWithPrediction;
};

function badgeClass(state: ReturnType<typeof getMatchState>) {
  if (state === "open") {
    return "border-pitch/30 bg-emerald-50 text-pitch";
  }

  if (state === "finished") {
    return "border-ocean/30 bg-blue-50 text-ocean";
  }

  return "border-canary/40 bg-amber-50 text-amber-800";
}

export function MatchCard({ match }: MatchCardProps) {
  const state = getMatchState(match);
  const prediction = match.prediction;

  return (
    <article className="card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-normal text-muted">
            {match.phase} · peso x{match.multiplier}
          </p>
          <h2 className="mt-2 flex flex-wrap items-center gap-2 text-xl font-bold text-ink">
            <TeamName team={match.team_a} />
            <span className="text-muted">x</span>
            <TeamName team={match.team_b} />
          </h2>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <Clock size={15} aria-hidden="true" />
            {formatDateTime(match.starts_at)}
          </p>
        </div>

        <span className={`badge ${badgeClass(state)}`}>
          {state === "open" ? null : state === "locked" ? (
            <Lock size={13} className="mr-1.5" aria-hidden="true" />
          ) : (
            <Trophy size={13} className="mr-1.5" aria-hidden="true" />
          )}
          {getMatchStateLabel(state)}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm border-t border-line/60 pt-3 sm:text-left sm:gap-3">
        <div>
          <p className="label text-[10px] sm:text-xs">Seu palpite</p>
          <p className="mt-0.5 text-base font-bold text-ink sm:text-lg sm:mt-1">
            {prediction ? `${prediction.guess_a} x ${prediction.guess_b}` : "-"}
          </p>
        </div>

        <div>
          <p className="label text-[10px] sm:text-xs">Oficial</p>
          <p className="mt-0.5 text-base font-bold text-ink sm:text-lg sm:mt-1">
            {match.status === "finished"
              ? `${match.score_a} x ${match.score_b}`
              : "-"}
          </p>
        </div>

        <div>
          <p className="label text-[10px] sm:text-xs">Pontos</p>
          <p className="mt-0.5 text-base font-bold text-ink sm:text-lg sm:mt-1">
            {match.status === "finished" ? prediction?.points ?? 0 : "-"}
          </p>
        </div>
      </div>

      {state === "open" ? (
        <PredictionForm
          matchId={match.id}
          teamA={match.team_a}
          teamB={match.team_b}
          defaultGuessA={prediction?.guess_a}
          defaultGuessB={prediction?.guess_b}
        />
      ) : (
        <p className="mt-3 border-t border-line/60 pt-3 text-sm text-muted text-center sm:text-left">
          {prediction
            ? "Palpite registrado."
            : "Você não registrou palpite para este jogo."}
        </p>
      )}
    </article>
  );
}
