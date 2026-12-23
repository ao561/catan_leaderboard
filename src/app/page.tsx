import Link from "next/link";
import { getGames, getPlayers } from "@/lib/data";
import { computeStats, filterGames, pct } from "@/lib/stats";
import { computeElo, isProvisional } from "@/lib/elo";
import { EXPANSIONS, isExpansion } from "@/lib/types";
import {
  CityIcon,
  EmptyBoard,
  KnightIcon,
  NumberToken,
  PlayerChip,
  PlayerHex,
  ProvisionalMark,
  ProvisionalNote,
  ResourceStrip,
  RoadIcon,
} from "@/components/catan";
import { ExpansionFilter } from "@/components/filter-chips";
import { GameCard } from "@/components/game-card";
import { StandingsList } from "@/components/standings-list";

export default async function LeaderboardPage(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const expansion = isExpansion(sp.expansion) ? sp.expansion : null;

  const [players, allGames] = await Promise.all([getPlayers(), getGames()]);
  const games = filterGames(allGames, { expansion });
  const rank = sp.rank === "rating" ? "rating" : "wins";
  // Ratings always come from every game, whatever expansion is being viewed.
  const elo = computeElo(allGames, players);
  const ratingOf = (id: string) => elo.rating.get(id) ?? 1000;
  const stats = computeStats(players, games).filter((s) => s.games > 0);
  if (rank === "rating") stats.sort((a, b) => ratingOf(b.player.id) - ratingOf(a.player.id) || b.wins - a.wins);
  const rankHref = (r: "wins" | "rating") => {
    const params = new URLSearchParams();
    if (expansion) params.set("expansion", expansion);
    if (r === "rating") params.set("rank", "rating");
    const qs = params.toString();
    return qs ? `/?${qs}` : "/";
  };
  const podium = stats.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="flex items-center justify-between gap-6">
        <div>
          <h1 className="page-title">Who rules the island?</h1>
          <p className="mt-2 max-w-lg text-parchment">
            Every settlement, every robbery and every last-minute Longest Road, recorded for posterity.
          </p>
          <p className="mt-2 font-display text-sm font-bold tracking-wide text-parchment sm:hidden">
            {games.length} {games.length === 1 ? "game" : "games"} · {stats.length} settlers
          </p>
        </div>
        <div className="hidden gap-4 sm:flex">
          <NumberToken value={games.length} label="Games" hot onSea />
          <NumberToken value={stats.length} label="Settlers" onSea />
        </div>
      </section>

      <ExpansionFilter
        basePath="/"
        active={expansion}
        extraParams={{ rank: rank === "rating" ? "rating" : undefined }}
      />

      {stats.length === 0 ? (
        <section className="panel p-4 sm:p-6">
          <EmptyBoard title={expansion ? `No ${EXPANSIONS[expansion]} games yet` : "The board is empty"}>
            <p>
              No games have been recorded yet.{" "}
              <Link href="/games/new" className="link">
                Start a game
              </Link>{" "}
              or{" "}
              <Link href="/games/new?mode=past" className="link">
                record one you&apos;ve already played
              </Link>
              .
            </p>
          </EmptyBoard>
        </section>
      ) : (
        <>
          {/* Podium */}
          <section className="@container">
            {/* Stacked when large text leaves no room for three columns. */}
            <div className="grid grid-cols-[1fr_1.2fr_1fr] items-end gap-2 sm:gap-4 @max-[15rem]:grid-cols-1">
              {podium.map((s, i) => (
                <Link
                  key={s.player.id}
                  href={`/players/${s.player.id}`}
                  style={{ animationDelay: `${[160, 80, 0][i]}ms` }}
                  className={`rise flex flex-col items-center gap-2 px-1 text-center transition motion-safe:hover:-translate-y-1 @max-[15rem]:order-none sm:gap-3 sm:px-5 ${
                    i === 0
                      ? "panel panel-leader order-2 py-5 sm:py-8"
                      : i === 1
                        ? "panel-light order-1 py-4 sm:py-6"
                        : "panel-light order-3 py-3 sm:py-4"
                  }`}
                >
                  <span className="font-display text-sm font-bold tracking-[0.25em] text-brick-dark">
                    {["1ST", "2ND", "3RD"][i]}
                  </span>
                  <div className={`relative ${i === 0 ? "mt-3" : ""}`}>
                    <PlayerHex player={s.player} size={i === 0 ? 76 : 50} />
                    {i === 0 ? (
                      <CityIcon className="absolute -top-4 left-1/2 h-7 w-7 -translate-x-1/2 text-wheat drop-shadow" />
                    ) : null}
                  </div>
                  <span
                    className={`panel-title max-w-full leading-tight break-words ${i === 0 ? "sm:text-3xl" : "sm:text-xl"} ${
                      s.player.name.split(/\s+/).some((word) => word.length > 8)
                        ? "text-xs !tracking-normal"
                        : i === 0
                          ? "text-xl"
                          : "text-base"
                    }`}
                  >
                    {s.player.name}
                  </span>
                  <div className="flex flex-col gap-0.5 text-xs sm:flex-row sm:gap-5 sm:text-sm">
                    <span>
                      <b className="font-display text-lg text-wood-dark">{s.wins}</b> {s.wins === 1 ? "win" : "wins"}
                    </span>
                    <span>
                      <b className="font-display text-lg text-wood-dark">{s.games}</b>{" "}
                      {s.games === 1 ? "game" : "games"}
                    </span>
                    {rank === "rating" ? (
                      <span>
                        <b className="font-display text-lg text-wood-dark">{Math.round(ratingOf(s.player.id))}</b>{" "}
                        rating
                      </span>
                    ) : (
                      <span>
                        <b className="font-display text-lg text-wood-dark">{pct(s.winRate)}</b>
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Ledger */}
          <section className="panel p-3 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="section-title">Standings</h2>
              <div className="flex items-center gap-3">
                <div
                  role="group"
                  aria-label="Rank by"
                  className="flex items-center gap-1 rounded-full border-2 border-edge bg-cream/70 p-0.5 text-sm font-semibold"
                >
                  <span aria-hidden className="hidden pr-1 pl-2 text-xs text-ink-soft sm:inline">
                    Rank by
                  </span>
                  {(["wins", "rating"] as const).map((r) => (
                    <Link
                      key={r}
                      href={rankHref(r)}
                      scroll={false}
                      aria-current={rank === r || undefined}
                      className={`tap rounded-full px-3 py-1 ${rank === r ? "bg-wood text-parchment" : "text-wood hover:bg-sand/40"}`}
                    >
                      {r === "wins" ? "Wins" : "Rating"}
                    </Link>
                  ))}
                </div>
                <span className="hidden sm:block">
                  <ResourceStrip size={26} />
                </span>
              </div>
            </div>
            <div className="md:hidden">
              <StandingsList
                rank={rank}
                rows={stats.map((s) => ({
                  stats: s,
                  rating: ratingOf(s.player.id),
                  provisional: isProvisional(elo.gamesPlayed.get(s.player.id) ?? 0),
                }))}
              />
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="table-ledger w-full min-w-[640px] text-left">
                <thead>
                  <tr>
                    <th className="py-2 pr-2 pl-2">#</th>
                    <th className="py-2 pr-2">Player</th>
                    <th className="py-2 pr-2 text-right" title="Elo rating, from all games">
                      Rating
                    </th>
                    <th className="py-2 pr-2 text-right">Wins</th>
                    <th className="py-2 pr-2 text-right">Games</th>
                    <th className="py-2 pr-2 pl-6">Win rate</th>
                    <th className="py-2 pr-2 text-right">Avg VP</th>
                    <th className="py-2 pr-2 text-right" title="Longest Road">
                      <RoadIcon className="ml-auto h-4 w-4" title="Longest Road" />
                    </th>
                    <th className="py-2 pr-2 text-right" title="Largest Army">
                      <KnightIcon className="ml-auto h-4 w-4" title="Largest Army" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.map((s, i) => (
                    <tr key={s.player.id} className={i === 0 ? "bg-wheat/20" : ""}>
                      <td className="py-2.5 pr-2 pl-2 font-display font-bold text-wood">{i + 1}</td>
                      <td className="py-2.5 pr-2">
                        <PlayerChip player={s.player} bold={i === 0} />
                      </td>
                      <td
                        className={`py-2.5 pr-2 text-right tabular-nums ${rank === "rating" ? "font-display text-lg font-bold text-wood-dark" : ""}`}
                      >
                        {Math.round(ratingOf(s.player.id))}
                        {/* The empty mark keeps the numbers lined up. */}
                        <span className="inline-block w-2.5 text-left">
                          {isProvisional(elo.gamesPlayed.get(s.player.id) ?? 0) ? <ProvisionalMark /> : null}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 pr-2 text-right ${rank === "wins" ? "font-display text-lg font-bold text-wood-dark" : "tabular-nums"}`}
                      >
                        {s.wins}
                      </td>
                      <td className="py-2.5 pr-2 text-right">{s.games}</td>
                      <td className="py-2.5 pr-2 pl-6">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-24 overflow-hidden rounded-full bg-sand/60">
                            <div className="grow h-full rounded-full bg-brick" style={{ width: pct(s.winRate) }} />
                          </div>
                          <span className="w-10 text-sm tabular-nums">{pct(s.winRate)}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{s.avgVp.toFixed(1)}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{s.longestRoad}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{s.largestArmy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {stats.some((s) => isProvisional(elo.gamesPlayed.get(s.player.id) ?? 0)) ? <ProvisionalNote /> : null}
          </section>

          {/* Recent games */}
          <section className="panel-light p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="section-title">Recent games</h2>
              <Link href={expansion ? `/games?expansion=${expansion}` : "/games"} className="link tap text-sm">
                All games →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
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
