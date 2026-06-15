"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, LogIn } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { MatchCard } from "@/components/MatchCard";
import {
  formatMatchDayHeading,
  formatTimeUntil,
  getLocalDateKey
} from "@/lib/dates";
import { getMatchState } from "@/lib/match-status";
import {
  filterPredictionMatches,
  getDefaultPredictionFilter,
  getPredictionFilterCounts,
  type PredictionFilter
} from "@/lib/prediction-filters";
import type { MatchWithPrediction } from "@/types/domain";

type PredictionsDashboardProps = {
  matches: MatchWithPrediction[];
  nowIso: string;
  canSavePredictions: boolean;
};

const filterLabels: Array<{
  value: PredictionFilter;
  label: string;
}> = [
  { value: "today", label: "Hoje" },
  { value: "upcoming", label: "Próximos" },
  { value: "closed", label: "Encerrados" }
];

export function PredictionsDashboard({
  matches,
  nowIso,
  canSavePredictions
}: PredictionsDashboardProps) {
  const now = useMemo(() => new Date(nowIso), [nowIso]);
  const counts = useMemo(
    () => getPredictionFilterCounts(matches, now),
    [matches, now]
  );
  const [activeFilter, setActiveFilter] = useState<PredictionFilter>(() =>
    getDefaultPredictionFilter(matches, now)
  );
  const visibleMatches = useMemo(
    () => filterPredictionMatches(matches, activeFilter, now),
    [activeFilter, matches, now]
  );
  const groupedMatches = useMemo(() => {
    const groups = new Map<string, MatchWithPrediction[]>();

    for (const match of visibleMatches) {
      const key = getLocalDateKey(match.starts_at);
      const group = groups.get(key) ?? [];
      group.push(match);
      groups.set(key, group);
    }

    return Array.from(groups.values());
  }, [visibleMatches]);
  const openMatches = matches.filter(
    (match) => getMatchState(match, now) === "open"
  );
  const completedOpenMatches = openMatches.filter(
    (match) => match.prediction
  ).length;
  const progress = openMatches.length
    ? Math.round((completedOpenMatches / openMatches.length) * 100)
    : 100;
  const nextOpenMatch = openMatches[0];

  return (
    <div className="flex flex-col gap-5">
      <section className="card overflow-hidden p-0" aria-label="Resumo dos palpites">
        <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
          {canSavePredictions ? (
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-pitch">
                <CheckCircle2 size={18} aria-hidden="true" />
                {completedOpenMatches} de {openMatches.length} próximos jogos preenchidos
              </div>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-emerald-100"
                role="progressbar"
                aria-label="Progresso dos palpites"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <div
                  className="h-full rounded-full bg-pitch transition-[width]"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <LogIn size={18} className="text-pitch" aria-hidden="true" />
                Faça login para salvar seus palpites
              </div>
              <p className="mt-1 text-sm text-muted">
                Você pode consultar todos os jogos antes de entrar.
              </p>
            </div>
          )}

          {canSavePredictions ? (
            <div className="flex items-center gap-2 rounded-md bg-field px-3 py-2 text-sm text-muted">
              <Clock3 size={16} aria-hidden="true" />
              {nextOpenMatch
                ? formatTimeUntil(nextOpenMatch.starts_at, now)
                : "Todos os palpites encerrados"}
            </div>
          ) : (
            <Link href="/login" className="btn btn-primary shrink-0">
              <LogIn size={16} aria-hidden="true" />
              Entrar
            </Link>
          )}
        </div>
      </section>

      <div
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        role="group"
        aria-label="Filtrar partidas"
      >
        {filterLabels.map((filter) => {
          const active = activeFilter === filter.value;

          return (
            <button
              key={filter.value}
              type="button"
              className={active ? "filter-chip filter-chip-active" : "filter-chip"}
              aria-pressed={active}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
              <span
                className={active ? "filter-count filter-count-active" : "filter-count"}
              >
                {counts[filter.value]}
              </span>
            </button>
          );
        })}
      </div>

      {groupedMatches.length ? (
        <div className="flex flex-col gap-6">
          {groupedMatches.map((group) => (
            <section key={getLocalDateKey(group[0].starts_at)}>
              <div className="sticky top-0 z-10 -mx-1 mb-3 flex items-center gap-2 bg-field/95 px-1 py-2 text-sm font-bold capitalize text-ink backdrop-blur">
                <CalendarDays size={17} className="text-pitch" aria-hidden="true" />
                {formatMatchDayHeading(group[0].starts_at)}
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                {group.map((match) => (
                  <MatchCard
                    key={match.id}
                    match={match}
                    nowIso={nowIso}
                    canSavePredictions={canSavePredictions}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Nenhum jogo neste filtro"
          description="Escolha outro período para consultar as partidas."
        />
      )}
    </div>
  );
}
