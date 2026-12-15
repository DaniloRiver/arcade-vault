"use server";

import { validateScoreInput } from "@/lib/score-input";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SubmitScoreResult } from "@/lib/types";

const GENERIC_ERROR = "No pudimos guardar tu puntuación. Inténtalo de nuevo en unos minutos.";

/**
 * Guarda una puntuación real (is_seed = false). Es anónima: no hay Supabase Auth todavía.
 * Las Server Actions se pueden invocar con un POST directo, así que se valida todo aquí.
 * Escribe con la clave secreta (omite RLS), por eso nunca devuelve detalles de la base de datos.
 */
export async function submitScore(input: { game: string; score: number; name: string }): Promise<SubmitScoreResult> {
  const parsed = validateScoreInput(input);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const { game, score, name } = parsed.value;

  try {
    const supabase = createAdminClient();

    const { data: found, error: findError } = await supabase.from("games").select("id").eq("id", game).maybeSingle();
    if (findError) throw findError;
    if (!found) return { ok: false, error: "Juego no válido." };

    const { error: insertError } = await supabase.from("scores").insert({ game_id: game, name, score, is_seed: false });
    if (insertError) throw insertError;
  } catch (err) {
    console.error("[scores] Fallo al guardar la puntuación:", err);
    return { ok: false, error: GENERIC_ERROR };
  }

  return { ok: true };
}
