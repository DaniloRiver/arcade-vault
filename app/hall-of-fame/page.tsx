import type { Metadata } from "next";
import { Suspense } from "react";
import { HallOfFame } from "@/components/hall-of-fame";
import { LoadingFallback } from "@/components/loading-fallback";
import { getTopScoresByGame } from "@/lib/scores";
import type { ScoreRow } from "@/lib/types";

export const metadata: Metadata = {
  title: "Salón de la Fama · Arcade Vault",
  description: "Los mejores jugadores de cada juego de Arcade Vault.",
};

export default function HallOfFamePage() {
  // La lectura de Supabase usa cookies (dinámica), así que va detrás de <Suspense> (cacheComponents).
  return (
    <Suspense fallback={<LoadingFallback />}>
      <HallOfFameData />
    </Suspense>
  );
}

async function HallOfFameData() {
  let rowsByGame: Record<string, ScoreRow[]> | null;
  try {
    rowsByGame = await getTopScoresByGame(12);
  } catch {
    rowsByGame = null;
  }
  return <HallOfFame rowsByGame={rowsByGame} />;
}
