import Link from "next/link";
import { getActiveLiveGames, getGames, getPlayers, getViewer } from "@/lib/data";
import { computeStats, filterGames, pct } from "@/lib/stats";
import { EXPANSIONS, isExpansion } from "@/lib/types";
import {
  CityIcon,
  EmptyBoard,
  KnightIcon,
  NumberToken,
  PlayerChip,
  PlayerHex,
  ResourceStrip,
  RoadIcon,
} from "@/components/catan";
import { ExpansionFilter } from "@/components/filter-chips";
import { GameCard } from "@/components/game-card";
import { LiveDot, LiveGameCard } from "@/components/live-game-card";
import { AutoRefresh } from "@/components/auto-refresh";

export default async function LeaderboardPage(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const expansion = isExpansion(sp.expansion) ? sp.expansion : null;

  const [players, allGames, liveGames, viewer] = await Promise.all([
    getPlayers(),
    getGames(),
    getActiveLiveGames(),
    getViewer(),
  ]);
  const games = filterGames(allGames, { expansion });
  const stats = computeStats(players, games).filter((s) => s.games > 0);
  const podium = stats.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="panel overflow-hidden px-6 py-8 sm:px-10">
        <div className="flex flex-col items-center gap-6 text-center md:flex-row md:justify-between md:text-left">
          <div>
            <p className="font-display text-sm font-bold tracking-[0.3em] text-brick">THE GREAT LEDGER</p>
            <h1 className="panel-title mt-1 text-4xl sm:text-5xl">Who rules the island?</h1>
            <p className="mt-3 max-w-lg text-ink-soft">
              Every settlement, every robbery and every last-minute Longest Road, recorded for posterity.
            </p>
          </div>
          <div className="flex gap-4">
            <NumberToken value={games.length} label="Games" hot />
            <NumberToken value={stats.length} label="Settlers" />
            <NumberToken
              value={games.length ? Math.max(...games.map((g) => g.game_players.length)) : 0}
              label="Max table"
            />
          </div>
        </div>
      </section>

      {liveGames.length > 0 ? (
        <section className="panel p-4 sm:p-6">
          <AutoRefresh seconds={15} />
          <h2 className="panel-title mb-4 flex items-center gap-2.5 text-2xl">
            <LiveDot /> Live games
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {liveGames.map((g) => (
              <LiveGameCard
                key={g.id}
                game={g}
                players={players}
                isMine={!!viewer?.player && g.live_game_players.some((p) => p.player_id === viewer.player!.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <ExpansionFilter basePath="/" active={expansion} />

      {stats.length === 0 ? (
        <section className="panel p-6">
          <EmptyBoard title={expansion ? `No ${EXPANSIONS[expansion]} games yet` : "The board is empty"}>
            <p>
              No games have been recorded yet.{" "}
              <Link href="/live/new" className="link">
                Start a game
              </Link>{" "}
              or{" "}
              <Link href="/games/new" className="link">
                record one you&apos;ve already played
              </Link>
              .
            </p>
          </EmptyBoard>
        </section>
      ) : (
        <>
          {/* Podium */}
          <section className="grid grid-cols-3 gap-2 sm:gap-4">
            {podium.map((s, i) => (
              <Link
                key={s.player.id}
                href={`/players/${s.player.id}`}
                className={`panel flex flex-col items-center gap-2 px-1 py-4 text-center transition hover:-translate-y-1 sm:gap-3 sm:p-5 ${
                  i === 0 ? "order-2 -mt-2" : i === 1 ? "order-1 mt-4" : "order-3 mt-6"
                }`}
              >
                <span className="font-display text-sm font-bold tracking-[0.25em] text-brick">
                  {["1ST", "2ND", "3RD"][i]}
                </span>
                <div className="relative">
                  <PlayerHex player={s.player} size={i === 0 ? 64 : 50} />
                  {i === 0 ? (
                    <CityIcon className="absolute -top-4 left-1/2 h-7 w-7 -translate-x-1/2 text-wheat drop-shadow" />
                  ) : null}
                </div>
                <span className="panel-title max-w-full truncate text-base sm:text-xl">{s.player.name}</span>
                <div className="flex flex-col gap-0.5 text-xs sm:flex-row sm:gap-5 sm:text-sm">
                  <span>
                    <b className="font-display text-lg text-wood-dark">{s.wins}</b> wins
                  </span>
                  <span>
                    <b className="font-display text-lg text-wood-dark">{s.games}</b> games
                  </span>
                  <span>
                    <b className="font-display text-lg text-wood-dark">{pct(s.winRate)}</b>
                  </span>
                </div>
              </Link>
            ))}
          </section>

          {/* Ledger */}
          <section className="panel p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="panel-title text-2xl">Standings</h2>
              <ResourceStrip size={26} />
            </div>
            <div className="overflow-x-auto">
              <table className="table-ledger w-full min-w-[640px] text-left">
                <thead>
                  <tr>
                    <th className="py-2 pr-2">#</th>
                    <th className="py-2 pr-2">Player</th>
                    <th className="py-2 pr-2 text-right">Wins</th>
                    <th className="py-2 pr-2 text-right">Games</th>
                    <th className="py-2 pr-2">Win rate</th>
                    <th className="py-2 pr-2 text-right">Avg VP</th>
                    <th className="py-2 pr-2 text-right" title="Longest Road">
                      <RoadIcon className="ml-auto h-4 w-4" title="Longest Road" />
                    </th>
                    <th className="py-2 text-right" title="Largest Army">
                      <KnightIcon className="ml-auto h-4 w-4" title="Largest Army" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((s, i) => (
                    <tr key={s.player.id}>
                      <td className="py-2.5 pr-2 font-display font-bold text-wood">{i + 1}</td>
                      <td className="py-2.5 pr-2">
                        <PlayerChip player={s.player} bold={i === 0} />
                      </td>
                      <td className="py-2.5 pr-2 text-right font-display text-lg font-bold text-wood-dark">
                        {s.wins}
                      </td>
                      <td className="py-2.5 pr-2 text-right">{s.games}</td>
                      <td className="py-2.5 pr-2">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-24 overflow-hidden rounded-full bg-sand/60">
                            <div className="h-full rounded-full bg-brick" style={{ width: pct(s.winRate) }} />
                          </div>
                          <span className="w-10 text-sm tabular-nums">{pct(s.winRate)}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{s.avgVp.toFixed(1)}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{s.longestRoad}</td>
                      <td className="py-2.5 text-right tabular-nums">{s.largestArmy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent games */}
          <section className="panel p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="panel-title text-2xl">Recent games</h2>
              <Link href={expansion ? `/games?expansion=${expansion}` : "/games"} className="link text-sm">
                All games →
              </Link>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {games.slice(0, 4).map((g) => (
                <GameCard key={g.id} game={g} players={players} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
