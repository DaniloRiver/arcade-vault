import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingFallback } from "@/components/loading-fallback";
import { GAMES, getGame } from "@/lib/games";
import { getTopScores } from "@/lib/scores";
import type { ScoreRow } from "@/lib/types";

export function generateStaticParams() {
  return GAMES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/games/[id]">): Promise<Metadata> {
  const { id } = await params;
  const game = getGame(id);
  if (!game) return {};
  return {
    title: `${game.title} · Arcade Vault`,
    description: game.short,
  };
}

export default function GameDetailPage({ params }: PageProps<"/games/[id]">) {
  // `params` se lee dentro de <Suspense> para que la navegación pueda ser instantánea (cacheComponents).
  return (
    <Suspense fallback={<LoadingFallback />}>
      <GameDetail params={params} />
    </Suspense>
  );
}

async function GameDetail({ params }: { params: PageProps<"/games/[id]">["params"] }) {
  const { id } = await params;
  const game = getGame(id);
  if (!game) notFound();

  return (
    <div className="av-detail fade-in">
      <div>
        <div className="detail-cover">
          <div className={"cover-bg " + game.cover}></div>
        </div>
        <div style={{ marginTop: 20 }} className="detail-info">
          <div className="detail-tags">
            <span>{game.cat}</span>
            <span>1 JUGADOR</span>
            <span>TECLADO / TÁCTIL</span>
            <span>RETRO 1985</span>
          </div>
          <h2 className="neon-cyan">{game.title}</h2>
          <p>{game.long}</p>
          <div className="stat-strip">
            <div>
              <div className="l">Partidas</div>
              <div className="v">{game.plays}</div>
            </div>
            <div>
              <div className="l">Mejor global</div>
              <div className="v" style={{ color: "var(--magenta)", textShadow: "0 0 6px rgba(255,0,110,0.5)" }}>
                {game.best.toLocaleString("es-ES")}
              </div>
            </div>
            <div>
              <div className="l">Dificultad</div>
              <div className="v" style={{ color: "var(--yellow)", textShadow: "0 0 6px rgba(245,255,0,0.5)" }}>
                ★ ★ ★ ☆ ☆
              </div>
            </div>
          </div>
          <div className="detail-actions">
            <Link href={`/games/${game.id}/play`} className="btn xl pulse">
              ▶ JUGAR AHORA
            </Link>
            <Link href="/library" className="btn ghost lg">
              VOLVER AL VAULT
            </Link>
          </div>
        </div>
      </div>

      <aside>
        <Suspense
          fallback={
            <LeaderboardShell>
              <LeaderboardMessage>
                CARGANDO<span className="blink">_</span>
              </LeaderboardMessage>
            </LeaderboardShell>
          }
        >
          <Leaderboard gameId={game.id} />
        </Suspense>
      </aside>
    </div>
  );
}

function LeaderboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="leaderboard">
      <h3>MEJORES PUNTUACIONES</h3>
      {children}
    </div>
  );
}

function LeaderboardMessage({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="pixel"
      role="status"
      style={{ padding: "24px 12px", textAlign: "center", fontSize: 10, color: "var(--ink-faint)" }}
    >
      {children}
    </p>
  );
}

/** Top 10 real desde Supabase. Lee cookies, por eso va detrás de su propio <Suspense>. */
async function Leaderboard({ gameId }: { gameId: string }) {
  let scores: ScoreRow[];
  try {
    scores = await getTopScores(gameId, 10);
  } catch {
    return (
      <LeaderboardShell>
        <LeaderboardMessage>NO SE PUDO CARGAR EL RANKING</LeaderboardMessage>
      </LeaderboardShell>
    );
  }

  if (scores.length === 0) {
    return (
      <LeaderboardShell>
        <LeaderboardMessage>AÚN NO HAY PUNTUACIONES</LeaderboardMessage>
      </LeaderboardShell>
    );
  }

  return (
    <LeaderboardShell>
      {scores.map((r, i) => (
        <div key={r.rank} className={"lb-row" + (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")}>
          <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
          <div className="pl">
            {r.name}
            <div style={{ fontSize: 10, color: "var(--ink-faint)", letterSpacing: "0.1em" }}>{r.date}</div>
          </div>
          <div className="sc">{r.score.toLocaleString("es-ES")}</div>
        </div>
      ))}
    </LeaderboardShell>
  );
}
