import type { Metadata } from "next";
import Link from "next/link";
import { getActiveLiveGames, getGames, getPlayers, getViewer } from "@/lib/data";
import { filterGames } from "@/lib/stats";
import { isExpansion } from "@/lib/types";
import { EmptyBoard, PlayerHex } from "@/components/catan";
import { ExpansionFilter } from "@/components/filter-chips";
import { GameCard } from "@/components/game-card";
import { LiveDot, LiveGameCard } from "@/components/live-game-card";
import { LiveUpdates } from "@/components/live-updates";

export const metadata: Metadata = { title: "Games" };

const PAGE_SIZE = 30;

export default async function GamesPage(props: PageProps<"/games">) {
  const sp = await props.searchParams;
  const expansion = isExpansion(sp.expansion) ? sp.expansion : null;
  const playerId = typeof sp.player === "string" ? sp.player : null;

  const [players, allGames, liveGames, viewer] = await Promise.all([
    getPlayers(),
    getGames(),
    getActiveLiveGames(),
    getViewer(),
  ]);
  const games = filterGames(allGames, { expansion, playerId });
  const activePlayers = players.filter((p) => allGames.some((g) => g.game_players.some((gp) => gp.player_id === p.id)));

  const show = Math.max(PAGE_SIZE, Math.floor(Number(sp.show)) || 0);
  const olderHref = () => {
    const params = new URLSearchParams();
    if (expansion) params.set("expansion", expansion);
    if (playerId) params.set("player", playerId);
    params.set("show", String(show + PAGE_SIZE));
    return `/games?${params}`;
  };

  const playerHref = (id?: string) => {
    const params = new URLSearchParams();
    if (expansion) params.set("expansion", expansion);
    if (id) params.set("player", id);
    const qs = params.toString();
    return qs ? `/games?${qs}` : "/games";
  };

  return (
    <div className="space-y-6">
      <LiveUpdates />
      <div className="flex flex-wrap items-end justify-between gap-4 text-parchment">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-wide">Game log</h1>
          <p className="mt-1 text-parchment/80">
            {games.length} {games.length === 1 ? "game" : "games"} recorded
          </p>
        </div>
        <Link href="/games/new" className="btn">
          + New game
        </Link>
      </div>

      {liveGames.length > 0 ? (
        <section className="panel p-4 sm:p-6">
          <h2 className="panel-title mb-4 flex items-center gap-2.5 text-2xl">
            <LiveDot /> Live games
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {liveGames.map((g) => (
              <LiveGameCard
                key={g.id}
                game={g}
                players={players}
                isMine={!!viewer?.player && g.live_game_players.some((lp) => lp.player_id === viewer.player!.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <div className="space-y-3">
        <ExpansionFilter basePath="/games" active={expansion} extraParams={{ player: playerId ?? undefined }} />
        {activePlayers.length > 1 ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={playerHref()}
              className={`rounded-full border-2 px-3 py-1 text-sm font-semibold ${
                !playerId ? "border-wood-dark bg-wood text-parchment" : "border-sand bg-parchment text-wood"
              }`}
            >
              Everyone
            </Link>
            {activePlayers.map((p) => (
              <Link
                key={p.id}
                href={playerHref(p.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 py-0.5 pr-3 pl-1 text-sm font-semibold ${
                  playerId === p.id ? "border-wood-dark bg-wood text-parchment" : "border-sand bg-parchment text-wood"
                }`}
              >
                <PlayerHex player={p} size={22} />
                {p.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <section className="panel p-4 sm:p-6">
        {games.length === 0 ? (
          <EmptyBoard title="No games match">
            <p>
              Try another filter, or{" "}
              <Link href="/games/new" className="link">
                record a game
              </Link>
              .
            </p>
          </EmptyBoard>
        ) : (
          <>
            <div className="grid gap-3 md:grid-cols-2">
              {games.slice(0, show).map((g) => (
                <GameCard key={g.id} game={g} players={players} />
              ))}
            </div>
            {games.length > show ? (
              <div className="mt-5 flex flex-col items-center gap-2 text-sm text-ink-soft">
                <Link href={olderHref()} scroll={false} className="btn btn-secondary">
                  Show older games
                </Link>
                Showing the latest {show} of {games.length}
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
