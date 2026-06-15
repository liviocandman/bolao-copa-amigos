"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Search } from "lucide-react";
import { formatMatchDayHeading, formatTime } from "@/lib/dates";
import type { Match } from "@/types/domain";
import { AdminMatchForm } from "./AdminMatchForm";
import { TeamName } from "./TeamName";

type AdminMatchesManagerProps = {
  matches: Match[];
};

type StatusFilter = "all" | Match["status"];

export function AdminMatchesManager({ matches }: AdminMatchesManagerProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [selectedId, setSelectedId] = useState(matches[0]?.id ?? "");
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const filteredMatches = useMemo(
    () =>
      matches.filter((match) => {
        const statusMatches = status === "all" || match.status === status;
        const queryMatches = normalizedQuery
          ? [match.phase, match.team_a, match.team_b, match.city, match.venue]
              .filter(Boolean)
              .join(" ")
              .toLocaleLowerCase("pt-BR")
              .includes(normalizedQuery)
          : true;

        return statusMatches && queryMatches;
      }),
    [matches, normalizedQuery, status]
  );
  const selectedMatch =
    filteredMatches.find((match) => match.id === selectedId) ??
    filteredMatches[0] ??
    null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
      <section className="card flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <label className="relative block">
            <span className="sr-only">Buscar jogo</span>
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              className="input pl-10"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar seleção, fase ou cidade"
            />
          </label>

          <label>
            <span className="sr-only">Filtrar por status</span>
            <select
              className="input"
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
            >
              <option value="all">Todos</option>
              <option value="scheduled">Agendados</option>
              <option value="finished">Finalizados</option>
            </select>
          </label>
        </div>

        <p className="text-sm text-muted">
          {filteredMatches.length} de {matches.length} jogos encontrados.
        </p>

        <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
          {filteredMatches.map((match) => {
            const active = match.id === selectedMatch?.id;

            return (
              <button
                key={match.id}
                type="button"
                className={
                  active
                    ? "w-full rounded-lg border border-pitch bg-emerald-50 p-3 text-left shadow-sm"
                    : "w-full rounded-lg border border-line bg-white p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/40"
                }
                onClick={() => setSelectedId(match.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted">
                      {match.phase} · {formatTime(match.starts_at)}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                      <TeamName team={match.team_a} />
                      <span className="text-muted">×</span>
                      <TeamName team={match.team_b} />
                    </p>
                  </div>
                  <span
                    className={
                      match.status === "finished"
                        ? "badge border-ocean/30 bg-blue-50 text-ocean"
                        : "badge border-pitch/30 bg-emerald-50 text-pitch"
                    }
                  >
                    {match.status === "finished" ? "Finalizado" : "Agendado"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-muted">
          <CalendarClock size={17} aria-hidden="true" />
          {selectedMatch
            ? formatMatchDayHeading(selectedMatch.starts_at)
            : "Selecione um jogo"}
        </div>
        {selectedMatch ? (
          <AdminMatchForm key={selectedMatch.id} match={selectedMatch} />
        ) : (
          <div className="rounded-lg border border-dashed border-line bg-white p-6 text-center text-sm text-muted">
            Nenhum jogo corresponde aos filtros atuais.
          </div>
        )}
      </section>
    </div>
  );
}
