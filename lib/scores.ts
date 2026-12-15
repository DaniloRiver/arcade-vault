import { GAMES } from "@/lib/games";
import { createClient } from "@/lib/supabase/server";
import type { ScoreRow } from "@/lib/types";

// Capa de lectura del ranking. Usa el cliente de servidor (clave publicable + RLS
// de lectura pública), así que:
// - solo puede llamarse desde Server Components, Route Handlers o Server Actions;
// - lee cookies: en Server Components debe quedar detrás de un <Suspense> y no
//   puede ir dentro de `use cache`.

interface DbScore {
  name: string;
  score: number;
  created_at: string;
}

const COLUMNS = "name, score, created_at";

/** "2026-05-20T12:00:00Z" -> "20/05/2026" (UTC, igual en servidor y cliente). */
function formatDate(iso: string): string {
  const d = new Date(iso);
  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getUTCFullYear()}`;
}

function toRows(rows: DbScore[]): ScoreRow[] {
  return rows.map((r, i) => ({
    rank: i + 1,
    name: r.name,
    score: r.score,
    date: formatDate(r.created_at),
  }));
}

type Client = Awaited<ReturnType<typeof createClient>>;

async function fetchTop(supabase: Client, gameId: string, limit: number): Promise<ScoreRow[]> {
  const { data, error } = await supabase
    .from("scores")
    .select(COLUMNS)
    .eq("game_id", gameId)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) {
    // Mensaje genérico: el detalle de Postgres no debe llegar a la UI.
    throw new Error(`No se pudo leer el ranking de "${gameId}"`);
  }
  return toRows(data ?? []);
}

/** Top `limit` de un juego: puntuación descendente, desempate por fecha más antigua. */
export async function getTopScores(gameId: string, limit: number): Promise<ScoreRow[]> {
  const supabase = await createClient();
  return fetchTop(supabase, gameId, limit);
}

/** Top `limit` de cada juego del catálogo, indexado por `Game.id`. */
export async function getTopScoresByGame(limit: number): Promise<Record<string, ScoreRow[]>> {
  const supabase = await createClient();
  const entries = await Promise.all(GAMES.map(async (g) => [g.id, await fetchTop(supabase, g.id, limit)] as const));
  return Object.fromEntries(entries);
}
