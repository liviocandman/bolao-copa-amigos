import { AlertCircle, CheckCircle2, Clock3, Lock, LogIn, MapPin, Trophy } from "lucide-react";
import { formatTime, formatTimeUntil } from "@/lib/dates";
import { getMatchState, getMatchStateLabel } from "@/lib/match-status";
import type { MatchWithPrediction } from "@/types/domain";
import { PredictionForm } from "./PredictionForm";
import { TeamFlag } from "./TeamName";

type MatchCardProps = {
  match: MatchWithPrediction;
  nowIso?: string;
  canSavePredictions: boolean;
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

function getPenaltyLabel(match: MatchWithPrediction) {
  if (match.penalty_score_a === null || match.penalty_score_b === null) {
    return null;
  }

  return `Penaltis ${match.penalty_score_a} x ${match.penalty_score_b}`;
}

export function MatchCard({ match, nowIso, canSavePredictions }: MatchCardProps) {
  const now = nowIso ? new Date(nowIso) : new Date();
  const state = getMatchState(match, now);
  const prediction = match.prediction;
  const teamA = match.display_team_a ?? match.team_a;
  const teamB = match.display_team_b ?? match.team_b;
  const penaltyLabel = getPenaltyLabel(match);
  const location = [match.venue, match.city].filter(Boolean).join(" · ");

  return (
    <article className="card overflow-hidden p-0">
      <div className="p-4 pb-3 sm:p-5 sm:pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">
              {match.phase} · peso x{match.multiplier}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-ink">
              <Clock3 size={16} className="text-pitch" aria-hidden="true" />
              {formatTime(match.starts_at)}
              {state === "open" ? (
                <span className="font-normal text-muted">
                  · {formatTimeUntil(match.starts_at, now)}
                </span>
              ) : null}
            </p>
            {location ? (
              <p className="mt-1.5 flex items-center gap-2 truncate text-xs text-muted">
                <MapPin size={14} aria-hidden="true" />
                {location}
              </p>
            ) : null}
          </div>

          <span className={`badge shrink-0 ${badgeClass(state)}`}>
            {state === "open" ? null : state === "locked" ? (
              <Lock size={13} className="mr-1.5" aria-hidden="true" />
            ) : (
              <Trophy size={13} className="mr-1.5" aria-hidden="true" />
            )}
            {getMatchStateLabel(state)}
          </span>
        </div>
      </div>

      {state === "open" ? (
        <PredictionForm
          matchId={match.id}
          teamA={teamA}
          teamB={teamB}
          hasPrediction={Boolean(prediction)}
          defaultGuessA={prediction?.guess_a}
          defaultGuessB={prediction?.guess_b}
          canSave={canSavePredictions}
        />
      ) : (
        <div className="border-t border-line/70 bg-white/60 p-4 sm:p-5">
          <PredictionStatusNotice
            hasPrediction={Boolean(prediction)}
            canSavePredictions={canSavePredictions}
          />

          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <TeamDisplay team={teamA} />
            <div className="min-w-[72px] text-center">
              <p className="text-2xl font-black tracking-tight text-ink">
                {match.status === "finished"
                  ? `${match.score_a} × ${match.score_b}`
                  : "×"}
              </p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-muted">
                {match.status === "finished" ? "Oficial" : "Partida"}
              </p>
              {penaltyLabel ? (
                <p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-muted">
                  {penaltyLabel}
                </p>
              ) : null}
            </div>
            <TeamDisplay team={teamB} />
          </div>

          <p className="mt-3 rounded-md bg-field px-3 py-2 text-center text-xs font-semibold text-muted">
            {match.status === "finished"
              ? "Resultado oficial registrado"
              : "Aguardando resultado oficial"}
          </p>

          {canSavePredictions ? (
            <>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line/70 pt-3 text-center">
                <div className="rounded-md bg-field px-3 py-2">
                  <p className="label">Seu palpite</p>
                  <p className="mt-1 text-lg font-black text-ink">
                    {prediction ? `${prediction.guess_a} × ${prediction.guess_b}` : "—"}
                  </p>
                </div>
                <div className="rounded-md bg-field px-3 py-2">
                  <p className="label">Pontos</p>
                  <p className="mt-1 text-lg font-black text-ink">
                    {match.status === "finished" ? prediction?.points ?? 0 : "—"}
                  </p>
                </div>
              </div>

              {!prediction ? (
                <p className="mt-3 text-center text-sm text-muted">
                  Você não registrou palpite para este jogo.
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      )}
    </article>
  );
}

function PredictionStatusNotice({
  hasPrediction,
  canSavePredictions
}: {
  hasPrediction: boolean;
  canSavePredictions: boolean;
}) {
  if (!canSavePredictions) {
    return (
      <div className="mb-4 flex items-center justify-center gap-2 rounded-md border border-canary/40 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">
        <LogIn size={17} aria-hidden="true" />
        Faça login para acompanhar seus palpites
      </div>
    );
  }

  return (
    <div
      className={
        hasPrediction
          ? "mb-4 flex items-center justify-center gap-2 rounded-md border border-pitch/20 bg-emerald-50 px-3 py-2 text-sm font-bold text-pitch"
          : "mb-4 flex items-center justify-center gap-2 rounded-md border border-canary/40 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800"
      }
    >
      {hasPrediction ? (
        <CheckCircle2 size={17} aria-hidden="true" />
      ) : (
        <AlertCircle size={17} aria-hidden="true" />
      )}
      {hasPrediction ? "Palpite registrado" : "Palpite pendente"}
    </div>
  );
}

function TeamDisplay({ team }: { team: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <TeamFlag team={team} className="h-6 w-8" decorative />
      <span className="w-full break-words text-sm font-bold leading-5 text-ink">
        {team}
      </span>
    </div>
  );
}
