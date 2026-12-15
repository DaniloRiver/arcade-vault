// Validación pura (sin dependencias) de una puntuación enviada desde el cliente.
// Se ejecuta en la Server Action: el cliente no es de fiar, así que todo llega como `unknown`.

export const NAME_MAX = 10;
/** Límite de `integer` en Postgres; evita un error de la base de datos por desbordamiento. */
export const SCORE_MAX = 2_147_483_647;

export interface ScoreInput {
  game: string;
  score: number;
  name: string;
}

export type ScoreValidation = { ok: true; value: ScoreInput } | { ok: false; error: string };

export function validateScoreInput(raw: unknown): ScoreValidation {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Datos no válidos." };
  const { game, score, name } = raw as Record<string, unknown>;

  if (typeof game !== "string" || game.length === 0 || game.length > 64) {
    return { ok: false, error: "Juego no válido." };
  }
  if (typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > SCORE_MAX) {
    return { ok: false, error: "Puntuación no válida." };
  }
  if (typeof name !== "string") return { ok: false, error: "Nombre no válido." };

  const trimmed = name.trim();
  // Se cuentan caracteres (no unidades UTF-16), igual que `char_length` en Postgres.
  const length = [...trimmed].length;
  if (length < 1 || length > NAME_MAX) {
    return { ok: false, error: `El nombre debe tener entre 1 y ${NAME_MAX} caracteres.` };
  }
   
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return { ok: false, error: "Nombre no válido." };

  return { ok: true, value: { game, score, name: trimmed } };
}
