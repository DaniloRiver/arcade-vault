import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GamePlayer } from "@/components/game-player";
import { LoadingFallback } from "@/components/loading-fallback";
import { GAMES, getGame } from "@/lib/games";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/games/[id]/play">): Promise<Metadata> {
  const { id } = await params;
  const game = getGame(id);
  if (!game) return {};
  return { title: `Jugando ${game.title} · Arcade Vault` };
}

export default function PlayPage({ params }: PageProps<"/games/[id]/play">) {
  // `params` se lee dentro de <Suspense> para que la navegación pueda ser instantánea (cacheComponents).
  return (
    <Suspense fallback={<LoadingFallback />}>
      <Player params={params} />
    </Suspense>
  );
}

async function Player({ params }: { params: PageProps<"/games/[id]/play">["params"] }) {
  const { id } = await params;
  const game = getGame(id);
  if (!game) notFound();

  return <GamePlayer game={game} />;
}
