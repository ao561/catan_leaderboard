import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { canEditGame, getGame, getGamesWith, getPlayers, getViewer } from "@/lib/data";
import { formatDate, standings } from "@/lib/stats";
import { computeElo, formatDelta, winChances } from "@/lib/elo";
import { RatingBreakdown } from "@/components/rating-breakdown";
import { BoardPhoto } from "@/components/board-photo";
import { EXPANSIONS } from "@/lib/types";
import {
  CalendarIcon,
  CityIcon,
  ExpansionBadge,
  KnightIcon,
  PinIcon,
  PlayerHex,
  RoadIcon,
  SettlementIcon,
} from "@/components/catan";

export async function generateMetadata(props: PageProps<"/games/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const game = await getGame(id);
  return { title: game ? `Game on ${formatDate(game.played_on)}` : "Game not found" };
}

export default async function GamePage(props: PageProps<"/games/[id]">) {
  const { id } = await props.params;
  const [game, players, viewer, allGames] = await Promise.all([
    getGame(id),
    getPlayers(),
    getViewer(),
    getGamesWith(id),
  ]);
  const elo = computeElo(allGames, players);
  const ratingChange = elo.deltas.get(id);
  const ratingBreakdown = elo.breakdown.get(id);
  // Who was favoured going in, from ratings before this game.
  const pregame = ratingBreakdown
    ? (() => {
        const chances = winChances(ratingBreakdown.map((o) => o.oldElo));
        const spread =
          Math.max(...ratingBreakdown.map((o) => o.oldElo)) - Math.min(...ratingBreakdown.map((o) => o.oldElo));
        if (spread < 1) return null; // everyone started level
        const fav = chances.indexOf(Math.max(...chances));
        const win = ratingBreakdown.findIndex((o) => o.id === game?.winner_id);
        if (win < 0) return null;
        return {
          favourite: ratingBreakdown[fav].id,
          favouriteChance: chances[fav],
          winnerChance: chances[win],
          upset: chances[win] < chances[fav] - 1e-9,
        };
      })()
    : null;
  if (!game) notFound();

  const byId = new Map(players.map((p) => [p.id, p]));
  const winner = byId.get(game.winner_id);
  const rows = standings(game);
  const editable = canEditGame(game, viewer);
  const recorder = players.find((p) => p.user_id && p.user_id === game.created_by);

  return (
    <div className="mx-auto max-w-3xl space-y-2">
      <Link
        href="/games"
        className="flex min-h-11 w-fit items-center font-display text-sm font-bold tracking-wide text-parchment hover:underline"
      >
        ← All games
      </Link>

      <section className="panel overflow-hidden">
        <div className="flex flex-col items-center gap-3 border-b-4 border-dashed border-wood/20 bg-wheat/20 px-6 py-8 text-center">
          {winner ? (
            <>
              <div className="relative">
                <PlayerHex player={winner} size={84} />
                <CityIcon className="absolute -top-5 left-1/2 h-8 w-8 -translate-x-1/2 text-wheat drop-shadow" />
              </div>
              <h1 className="panel-title text-3xl sm:text-4xl">
                <Link href={`/players/${winner.id}`} className="tap hover:underline">
                  {winner.name}
                </Link>{" "}
                won
              </h1>
            </>
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <CalendarIcon className="h-4 w-4 text-wood" /> {formatDate(game.played_on)}
            </span>
            {game.location ? (
              <span className="inline-flex items-center gap-1.5">
                <PinIcon className="h-4 w-4 text-wood" /> {game.location}
              </span>
            ) : null}
            <ExpansionBadge label={EXPANSIONS[game.expansion]} />
            <span>{game.game_players.length} players</span>
          </div>
        </div>

        <div className="p-4 sm:p-8">
          <h2 className="section-title mb-3">Final standings</h2>
          {pregame
            ? (() => {
                const won = winner?.name ?? "The winner";
                const fav = byId.get(pregame.favourite)?.name ?? "Someone else";
                const w = Math.round(pregame.winnerChance * 100);
                const f = Math.round(pregame.favouriteChance * 100);
                // Only call it an upset when the winner was clearly less likely, not just a point or two behind.
                const bigUpset = pregame.upset && f - w >= 5;
                return (
                  <p className={`-mt-1 mb-3 text-sm ${bigUpset ? "font-semibold text-brick-dark" : "text-ink-soft"}`}>
                    {!pregame.upset
                      ? `${won} was the favourite going in (${w}%).`
                      : bigUpset
                        ? `Upset! ${won} won with a ${w}% chance. ${fav} was the favourite at ${f}%.`
                        : `${won} won with a ${w}% chance. ${fav} was the slight favourite at ${f}%.`}
                  </p>
                );
              })()
            : null}
          <ol className="space-y-2">
            {rows.map((gp, i) => {
              const p = byId.get(gp.player_id);
              if (!p) return null;
              const isWinner = gp.player_id === game.winner_id;
              return (
                <li
                  key={gp.player_id}
                  className={`flex items-center gap-2 p-2.5 sm:gap-3 sm:p-3 ${
                    isWinner ? "rounded-xl border-2 border-wheat bg-wheat/15" : "card"
                  }`}
                >
                  <span className="w-4 shrink-0 text-center font-display font-bold text-wood sm:w-6">{i + 1}</span>
                  <PlayerHex player={p} size={36} />
                  {/* On phones the awards sit under the name so the score always fits. */}
                  <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <Link href={`/players/${p.id}`} className="tap w-fit font-semibold wrap-anywhere hover:underline">
                      {p.name}
                    </Link>
                    <span className="flex flex-wrap items-center gap-1.5 empty:hidden sm:gap-2">
                      {isWinner ? <CityIcon className="h-5 w-5 text-gold" title="Winner" /> : null}
                      {game.longest_road_id === p.id ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brick/10 px-1.5 py-0.5 text-[0.6875rem] sm:px-2 sm:text-xs font-semibold text-brick-dark">
                          <RoadIcon className="h-3.5 w-3.5" /> Longest Road
                        </span>
                      ) : null}
                      {game.largest_army_id === p.id ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ore/15 px-1.5 py-0.5 text-[0.6875rem] sm:px-2 sm:text-xs font-semibold text-ink">
                          <KnightIcon className="h-3.5 w-3.5" /> Largest Army
                        </span>
                      ) : null}
                    </span>
                  </div>
                  {ratingChange?.has(p.id) ? (
                    <span
                      title="Rating change from this game"
                      className={`w-9 shrink-0 text-right font-display text-sm font-bold tabular-nums ${
                        ratingChange.get(p.id)! > 0.5
                          ? "text-forest"
                          : ratingChange.get(p.id)! < -0.5
                            ? "text-brick-dark"
                            : "text-ink-soft"
                      }`}
                    >
                      {formatDelta(ratingChange.get(p.id)!)}
                    </span>
                  ) : null}
                  <span className="token h-11 w-11 shrink-0 text-lg" title="Victory points">
                    <span className={isWinner ? "text-brick-dark" : ""}>{gp.victory_points}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <BoardPhoto
            gameId={game.id}
            path={game.photo_path}
            editable={editable}
            alt={`The final board, ${formatDate(game.played_on)}${winner ? `, won by ${winner.name}` : ""}`}
          />

          {ratingBreakdown ? (
            <RatingBreakdown outcome={ratingBreakdown} players={byId} order={rows.map((gp) => gp.player_id)} />
          ) : null}

          {game.notes ? (
            <div className="mt-6">
              <h2 className="section-title mb-2">Notes</h2>
              <p className="whitespace-pre-wrap rounded-xl border-2 border-dashed border-sand bg-cream/50 p-4 italic">
                {game.notes}
              </p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-wood/30 pt-4 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <SettlementIcon className="h-4 w-4" />
              Recorded{recorder ? ` by ${recorder.name}` : ""}
            </span>
            {editable ? (
              <Link href={`/games/${game.id}/edit`} className="btn btn-secondary !py-1.5 text-sm">
                Edit game
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
