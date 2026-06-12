"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PredictionActionState = {
  ok: boolean;
  message: string;
};

const initialError = {
  ok: false,
  message: "Nao foi possivel salvar o palpite."
};

function parseScore(value: FormDataEntryValue | null) {
  const score = Number(value);

  if (!Number.isInteger(score) || score < 0 || score > 99) {
    throw new Error("Informe placares entre 0 e 99.");
  }

  return score;
}

function translatePredictionError(message: string) {
  if (message.includes("prediction_locked")) {
    return "Esse jogo ja comecou. O palpite esta travado.";
  }

  if (message.includes("prediction_points_are_database_managed")) {
    return "Pontuacao e apuracao sao controladas pelo banco.";
  }

  if (message.includes("prediction_user_must_match_auth_user")) {
    return "Voce so pode salvar o seu proprio palpite.";
  }

  return initialError.message;
}

export async function savePredictionAction(
  _previousState: PredictionActionState,
  formData: FormData
): Promise<PredictionActionState> {
  const profile = await requireProfile();
  const matchId = String(formData.get("match_id") ?? "");

  if (!matchId) {
    return { ok: false, message: "Jogo invalido." };
  }

  let guessA: number;
  let guessB: number;

  try {
    guessA = parseScore(formData.get("guess_a"));
    guessB = parseScore(formData.get("guess_b"));
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : initialError.message
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("predictions").upsert(
    {
      user_id: profile.id,
      match_id: matchId,
      guess_a: guessA,
      guess_b: guessB
    },
    { onConflict: "user_id,match_id" }
  );

  if (error) {
    return {
      ok: false,
      message: translatePredictionError(error.message)
    };
  }

  revalidatePath("/palpites");
  revalidatePath("/ranking");

  return { ok: true, message: "Palpite salvo." };
}

export const initialPredictionState: PredictionActionState = {
  ok: false,
  message: ""
};
