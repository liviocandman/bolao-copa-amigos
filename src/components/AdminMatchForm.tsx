"use client";

import { useActionState, useState } from "react";
import { Save } from "lucide-react";
import {
  createMatchAction,
  updateMatchAction
} from "@/app/admin/actions";
import type { AdminMatchActionState } from "@/app/admin/actions";
import { toDatetimeLocalValue } from "@/lib/dates";
import { MATCH_PHASES, isKnockoutPhase } from "@/lib/phases";
import type { Match } from "@/types/domain";

type AdminMatchFormProps = {
  match?: Match;
};

const defaultStartsAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
const initialAdminMatchState: AdminMatchActionState = {
  ok: false,
  message: ""
};

export function AdminMatchForm({ match }: AdminMatchFormProps) {
  const action = match ? updateMatchAction : createMatchAction;
  const [selectedPhase, setSelectedPhase] = useState(match?.phase ?? "Grupo A");
  const [state, formAction, isPending] = useActionState(
    action,
    initialAdminMatchState
  );
  const showKnockoutFields = isKnockoutPhase(selectedPhase);

  return (
    <form action={formAction} className="card flex flex-col gap-4">
      {match ? <input type="hidden" name="id" value={match.id} /> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-2">
          <span className="label">Fase</span>
          <select
            className="input"
            name="phase"
            value={selectedPhase}
            onChange={(event) => setSelectedPhase(event.target.value)}
            required
          >
            {MATCH_PHASES.map((phase) => (
              <option key={phase} value={phase}>
                {phase}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="label">Time A</span>
          <input
            className="input"
            name="team_a"
            defaultValue={match?.team_a ?? ""}
            required
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="label">Time B</span>
          <input
            className="input"
            name="team_b"
            defaultValue={match?.team_b ?? ""}
            required
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-2">
          <span className="label">Inicio</span>
          <input
            className="input"
            type="datetime-local"
            name="starts_at"
            defaultValue={toDatetimeLocalValue(match?.starts_at ?? defaultStartsAt)}
            required
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="label">Peso</span>
          <select
            className="input"
            name="multiplier"
            defaultValue={match?.multiplier ?? 1}
          >
            <option value={1}>x1</option>
            <option value={2}>x2</option>
            <option value={3}>x3</option>
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="label">Gols A</span>
          <input
            className="input"
            type="number"
            min={0}
            max={99}
            name="score_a"
            defaultValue={match?.score_a ?? ""}
          />
        </label>

        <label className="flex flex-col gap-2">
          <span className="label">Gols B</span>
          <input
            className="input"
            type="number"
            min={0}
            max={99}
            name="score_b"
            defaultValue={match?.score_b ?? ""}
          />
        </label>
      </div>

      {showKnockoutFields ? (
        <div className="grid gap-3 rounded-lg border border-line bg-field/60 p-3 sm:grid-cols-3">
          <label className="flex flex-col gap-2">
            <span className="label">Vencedor no mata-mata</span>
            <select
              className="input"
              name="winner_side"
              defaultValue={match?.winner_side ?? ""}
            >
              <option value="">Definir pelo placar</option>
              <option value="a">Time A avanca</option>
              <option value="b">Time B avanca</option>
            </select>
          </label>

          <label className="flex flex-col gap-2">
            <span className="label">Penaltis A</span>
            <input
              className="input"
              type="number"
              min={0}
              max={99}
              name="penalty_score_a"
              defaultValue={match?.penalty_score_a ?? ""}
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="label">Penaltis B</span>
            <input
              className="input"
              type="number"
              min={0}
              max={99}
              name="penalty_score_b"
              defaultValue={match?.penalty_score_b ?? ""}
            />
          </label>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <label className="flex flex-col gap-2">
          <span className="label">Status</span>
          <select
            className="input"
            name="status"
            defaultValue={match?.status ?? "scheduled"}
          >
            <option value="scheduled">Agendado</option>
            <option value="finished">Finalizado</option>
          </select>
        </label>

        <button
          className="btn btn-primary w-full self-end sm:w-auto"
          type="submit"
          disabled={isPending}
        >
          <Save size={16} aria-hidden="true" />
          {isPending ? "Salvando..." : match ? "Salvar jogo" : "Criar jogo"}
        </button>
      </div>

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
