import type { Game, Player } from "@/lib/types";

export const ELO_START = 1000;
export const ELO_K = 32;

export type RatingPoint = { gameId: string; date: string; rating: number; delta: number };

export type EloResult = {
  /** Current rating per player id (players with no games are absent). */
  rating: Map<string, number>;
  peak: Map<string, number>;
  /** Rating change per game, per player. */
  deltas: Map<string, Map<string, number>>;
  /** Rating after each game, oldest first, per player. */
  history: Map<string, RatingPoint[]>;
};

/** Chance that a player rated `a` beats a player rated `b`. */
export function expectedScore(a: number, b: number) {
  return 1 / (1 + 10 ** ((b - a) / 400));
}

/**
 * Winner-only multiplayer Elo, replayed from the full game history.
 *
 * Each game is treated as the winner beating every other player once; losers
 * don't affect each other. Every matchup is worth K / (players − 1), so one
 * game moves ratings by a similar amount whatever the table size. All
 * matchups in a game use the ratings from before that game.
 */
export function computeElo(games: Game[], players?: Player[]): EloResult {
  const rating = new Map<string, number>();
  const peak = new Map<string, number>();
  const deltas = new Map<string, Map<string, number>>();
  const history = new Map<string, RatingPoint[]>();
  const known = players ? new Set(players.map((p) => p.id)) : null;

  const chronological = [...games].sort(
    (a, b) => a.played_on.localeCompare(b.played_on) || a.created_at.localeCompare(b.created_at),
  );

  for (const game of chronological) {
    const ids = game.game_players.map((gp) => gp.player_id).filter((id) => !known || known.has(id));
    if (ids.length < 2 || !ids.includes(game.winner_id)) continue;

    const before = new Map(ids.map((id) => [id, rating.get(id) ?? ELO_START]));
    const change = new Map(ids.map((id) => [id, 0]));
    const k = ELO_K / (ids.length - 1);
    const w = game.winner_id;

    for (const loser of ids) {
      if (loser === w) continue;
      const delta = k * (1 - expectedScore(before.get(w)!, before.get(loser)!));
      change.set(w, change.get(w)! + delta);
      change.set(loser, change.get(loser)! - delta);
    }

    deltas.set(game.id, change);
    for (const id of ids) {
      const next = before.get(id)! + change.get(id)!;
      rating.set(id, next);
      peak.set(id, Math.max(peak.get(id) ?? ELO_START, next));
      const h = history.get(id) ?? [];
      h.push({ gameId: game.id, date: game.played_on, rating: next, delta: change.get(id)! });
      history.set(id, h);
    }
  }

  return { rating, peak, deltas, history };
}

export function formatDelta(delta: number) {
  const r = Math.round(delta);
  return r > 0 ? `+${r}` : r < 0 ? `−${Math.abs(r)}` : "±0";
}
