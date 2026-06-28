import { formatTime } from "@/lib/dates";
import type { KnockoutRound, ResolvedMatch } from "@/types/domain";
import { TeamName } from "./TeamName";

type KnockoutRoundsProps = {
  rounds: KnockoutRound[];
};

function scoreLabel(match: ResolvedMatch) {
  if (
    match.status !== "finished" ||
    match.score_a === null ||
    match.score_b === null
  ) {
    return "x";
  }

  return `${match.score_a} x ${match.score_b}`;
}

function penaltyLabel(match: ResolvedMatch) {
  if (match.penalty_score_a === null || match.penalty_score_b === null) {
    return null;
  }

  return `Penaltis: ${match.penalty_score_a} x ${match.penalty_score_b}`;
}

function participantClass(isResolved: boolean) {
  return isResolved
    ? "rounded-md bg-white px-3 py-2 font-semibold text-ink"
    : "rounded-md bg-field px-3 py-2 font-semibold text-muted";
}

function Participant({
  team,
  isResolved
}: {
  team: string;
  isResolved: boolean;
}) {
  return (
    <div className={participantClass(isResolved)}>
      {isResolved ? (
        <TeamName
          team={team}
          className="max-w-full"
          nameClassName="truncate"
        />
      ) : (
        <span className="block truncate">{team}</span>
      )}
    </div>
  );
}

export function KnockoutRounds({ rounds }: KnockoutRoundsProps) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold tracking-normal text-ink sm:text-3xl">
          Mata-mata
        </h2>
        <p className="max-w-2xl text-sm leading-6 text-muted sm:text-base">
          Chaveamento calculado a partir dos classificados dos grupos e dos
          vencedores dos jogos finalizados.
        </p>
      </div>

      <div className="grid gap-4">
        {rounds.map((round) => (
          <section
            key={round.phase}
            className="overflow-hidden rounded-lg border border-line bg-white shadow-sm"
          >
            <div className="border-b border-line bg-field px-4 py-3">
              <h3 className="text-lg font-bold text-ink">{round.phase}</h3>
            </div>

            <div className="grid gap-3 p-3 sm:p-4 lg:grid-cols-2">
              {round.matches.map((match) => (
                <article
                  key={match.id}
                  className="rounded-lg border border-line bg-white p-3"
                >
                  <div className="mb-3 flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-wide text-muted">
                    <span>
                      Jogo {match.match_number ?? "-"} - {formatTime(match.starts_at)}
                    </span>
                    <span>{match.status === "finished" ? "Finalizado" : "Agendado"}</span>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                    <Participant
                      team={match.display_team_a}
                      isResolved={match.team_a_resolved}
                    />
                    <div className="min-w-10 text-center">
                      <p className="text-base font-black text-muted">
                        {scoreLabel(match)}
                      </p>
                      {penaltyLabel(match) ? (
                        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                          {penaltyLabel(match)}
                        </p>
                      ) : null}
                    </div>
                    <Participant
                      team={match.display_team_b}
                      isResolved={match.team_b_resolved}
                    />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
