"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { parseDatetimeLocal } from "@/lib/dates";
import { isMatchPhase, type MatchPhase } from "@/lib/phases";
import { createClient } from "@/lib/supabase/server";

export type AdminMatchActionState = {
  ok: boolean;
  message: string;
};

function getText(formData: FormData, field: string) {
  const value = String(formData.get(field) ?? "").trim();

  if (!value) {
    throw new Error("Preencha todos os campos obrigatorios.");
  }

  return value;
}

function getOptionalScore(formData: FormData, field: string) {
  const raw = String(formData.get(field) ?? "").trim();

  if (!raw) {
    return null;
  }

  const score = Number(raw);

  if (!Number.isInteger(score) || score < 0 || score > 99) {
    throw new Error("Placar deve estar entre 0 e 99.");
  }

  return score;
}

function getMultiplier(formData: FormData): 1 | 2 | 3 {
  const multiplier = Number(formData.get("multiplier"));

  if (multiplier !== 1 && multiplier !== 2 && multiplier !== 3) {
    throw new Error("Multiplicador invalido.");
  }

  return multiplier as 1 | 2 | 3;
}

function getStatus(formData: FormData): "scheduled" | "finished" {
  const status = String(formData.get("status") ?? "scheduled");

  if (status !== "scheduled" && status !== "finished") {
    throw new Error("Status invalido.");
  }

  return status;
}

function getPhase(formData: FormData): MatchPhase {
  const phase = getText(formData, "phase");

  if (!isMatchPhase(phase)) {
    throw new Error("Fase invalida.");
  }

  return phase;
}

function translateAdminError(message: string) {
  if (message.includes("finished_match_requires_score")) {
    return "Informe o placar antes de finalizar o jogo.";
  }

  return "Não foi possível salvar o jogo.";
}

function buildPayload(formData: FormData) {
  const startsAt = parseDatetimeLocal(getText(formData, "starts_at"));

  return {
    phase: getPhase(formData),
    team_a: getText(formData, "team_a"),
    team_b: getText(formData, "team_b"),
    starts_at: startsAt,
    multiplier: getMultiplier(formData),
    score_a: getOptionalScore(formData, "score_a"),
    score_b: getOptionalScore(formData, "score_b"),
    status: getStatus(formData)
  };
}

export async function createMatchAction(
  _previousState: AdminMatchActionState,
  formData: FormData
): Promise<AdminMatchActionState> {
  await requireProfile({ admin: true });

  let payload: ReturnType<typeof buildPayload>;

  try {
    payload = buildPayload(formData);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Dados invalidos."
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("matches").insert(payload);

  if (error) {
    return {
      ok: false,
      message: translateAdminError(error.message)
    };
  }

  revalidatePath("/admin");
  revalidatePath("/palpites");
  revalidatePath("/ranking");
  revalidatePath("/tabela");

  return { ok: true, message: "Jogo criado." };
}

export async function updateMatchAction(
  _previousState: AdminMatchActionState,
  formData: FormData
): Promise<AdminMatchActionState> {
  await requireProfile({ admin: true });

  const id = String(formData.get("id") ?? "");

  if (!id) {
    return { ok: false, message: "Jogo invalido." };
  }

  let payload: ReturnType<typeof buildPayload>;

  try {
    payload = buildPayload(formData);
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Dados invalidos."
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("matches").update(payload).eq("id", id);

  if (error) {
    return {
      ok: false,
      message: translateAdminError(error.message)
    };
  }

  revalidatePath("/admin");
  revalidatePath("/palpites");
  revalidatePath("/ranking");
  revalidatePath("/tabela");

  return { ok: true, message: "Jogo atualizado." };
}
