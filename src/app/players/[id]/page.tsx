import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGames, getPlayers, getViewer } from "@/lib/data";
import { computeStats, filterGames, headToHead, pct } from "@/lib/stats";
import { EXPANSIONS, type Expansion } from "@/lib/types";
import { EmptyBoard, NumberToken, PlayerChip, PlayerHex } from "@/components/catan";
import { GameCard } from "@/components/game-card";
import { VpChart } from "@/components/vp-chart";
import { RatingChart } from "@/components/rating-chart";
import { computeElo, ELO, ELO_START, isProvisional } from "@/lib/elo";
import { GuestTools } from "@/components/guest-tools";

export async function generateMetadata(props: PageProps<"/players/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const player = (await getPlayers()).find((p) => p.id === id);
  return { title: player?.name ?? "Player not found" };
}

export default async function PlayerPage(props: PageProps<"/players/[id]">) {
  const { id } = await props.params;
  const [players, allGames, viewer] = await Promise.all([getPlayers(), getGames(), getViewer()]);
  const player = players.find((p) => p.id === id);
  if (!player) notFound();

  const games = filterGames(allGames, { playerId: id });
  const stats = computeStats(players, allGames);
  const elo = computeElo(allGames, players);
  const rating = Math.round(elo.rating.get(id) ?? ELO_START);
  const peakRating = Math.round(elo.peak.get(id) ?? ELO_START);
  const ratingRank = [...elo.rating.entries()].sort((a, b) => b[1] - a[1]).findIndex(([pid]) => pid === id) + 1;
  const me = stats.find((s) => s.player.id === id)!;
  const rank = stats.filter((s) => s.games > 0).findIndex((s) => s.player.id === id) + 1;
  const h2h = headToHead(id, players, allGames);

  const byExpansion = (Object.keys(EXPANSIONS) as Expansion[])
    .map((key) => {
      const g = games.filter((x) => x.expansion === key);
      const wins = g.filter((x) => x.winner_id === id).length;
      return { key, games: g.length, wins };
    })
    .filter((r) => r.games > 0);

  return (
    <div className="space-y-6">
      <section className="panel p-5 sm:p-8">
        <div className="flex flex-col items-center gap-6 md:flex-row">
          <PlayerHex player={player} size={104} />
          <div className="text-center md:text-left">
            {rank > 0 ? (
              <p className="font-display text-sm font-bold tracking-[0.25em] text-brick-dark">RANK #{rank}</p>
            ) : null}
            <h1 className="panel-title text-3xl sm:text-4xl">{player.name}</h1>
            <p className="mt-1 text-sm text-ink-soft first-letter:uppercase">
              {[
                player.user_id ? null : "guest player (not yet claimed)",
                isProvisional(elo.gamesPlayed.get(id) ?? 0) && (elo.gamesPlayed.get(id) ?? 0) > 0
                  ? `provisional rating (${elo.gamesPlayed.get(id)}/${ELO.provisionalGames} games)`
                  : null,
                me.lastPlayed
                  ? `last played ${new Date(`${me.lastPlayed}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
        </div>

        <div className="@container mt-6 sm:mt-8">
          <div className="grid grid-cols-4 gap-x-1 gap-y-5 lg:grid-cols-8 @max-[14rem]:grid-cols-2">
            <NumberToken value={rating} label={ratingRank ? `Rating · #${ratingRank}` : "Rating"} hot />
            <NumberToken value={me.wins} label="Wins" />
            <NumberToken value={me.games} label="Games" />
            <NumberToken value={pct(me.winRate)} label="Win rate" />
            <NumberToken value={me.avgVp.toFixed(1)} label="Avg VP" />
            <NumberToken value={me.bestStreak} label="Best streak" />
            <NumberToken value={me.longestRoad} label="Longest Road" />
            <NumberToken value={me.largestArmy} label="Largest Army" />
          </div>
        </div>
      </section>

      {!player.user_id ? (
        <section className="panel-light p-4 sm:p-6">
          <h2 className="section-title mb-1">Guest player</h2>
          {viewer?.player ? (
            <div className="mt-3">
              <GuestTools guest={player} otherGuests={players.filter((p) => !p.user_id && p.id !== player.id)} />
            </div>
          ) : (
            <p className="text-sm text-ink-soft">
              {player.name} hasn&apos;t linked an account yet. If this is you, ask a friend who&apos;s signed up to send
              you the claim link from this page.
            </p>
          )}
        </section>
      ) : null}

      {games.length === 0 ? (
        <section className="panel-light p-4 sm:p-6">
          <EmptyBoard title="No games yet">
            <p>{player.name} hasn&apos;t played a recorded game yet.</p>
          </EmptyBoard>
        </section>
      ) : (
        <>
          <section className="panel-light p-4 sm:p-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="section-title">Rating over time</h2>
              <span className="text-sm text-ink-soft">
                Peak <b className="text-ink">{peakRating}</b> · everyone starts at {ELO_START}
              </span>
            </div>
            <RatingChart history={elo.history.get(id) ?? []} />
          </section>

          <section className="panel-light p-4 sm:p-6">
            <h2 className="section-title mb-3">Victory points per game</h2>
            <VpChart playerId={id} games={games} />
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="panel-light p-4 sm:p-6">
              <h2 className="section-title mb-3">Head to head</h2>
              <div className="overflow-x-auto">
                <table className="table-ledger w-full text-left text-sm">
                  <thead>
                    <tr>
                      <th className="py-2">Opponent</th>
                      <th className="py-2 text-right">Games</th>
                      <th className="py-2 text-right">{player.name} wins</th>
                      <th className="py-2 text-right">Their wins</th>
                    </tr>
                  </thead>
                  <tbody>
                    {h2h.map((r) => (
                      <tr key={r.opponent.id}>
                        <td className="py-2">
                          <PlayerChip player={r.opponent} size={26} />
                        </td>
                        <td className="py-2 text-right tabular-nums">{r.games}</td>
                        <td
                          className={`py-2 text-right tabular-nums ${r.myWins > r.theirWins ? "font-bold text-forest" : ""}`}
                        >
                          {r.myWins}
                        </td>
                        <td
                          className={`py-2 text-right tabular-nums ${r.theirWins > r.myWins ? "font-bold text-brick-dark" : ""}`}
                        >
                          {r.theirWins}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel-light p-4 sm:p-6">
              <h2 className="section-title mb-3">By expansion</h2>
              <div className="overflow-x-auto">
                <table className="table-ledger w-full text-left text-sm">
                  <thead>
                    <tr>
                      <th className="py-2">Expansion</th>
                      <th className="py-2 text-right">Games</th>
                      <th className="py-2 text-right">Wins</th>
                      <th className="py-2 text-right">Win rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byExpansion.map((r) => (
                      <tr key={r.key}>
                        <td className="py-2">{EXPANSIONS[r.key]}</td>
                        <td className="py-2 text-right tabular-nums">{r.games}</td>
                        <td className="py-2 text-right tabular-nums">{r.wins}</td>
                        <td className="py-2 text-right tabular-nums">{pct(r.wins / r.games)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="panel-light p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3">
              <h2 className="section-title">Recent games</h2>
              <Link href={`/games?player=${id}`} className="link tap shrink-0 text-sm">
                All {games.length} games →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {games.slice(0, 6).map((g) => (
                <GameCard key={g.id} game={g} players={players} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
