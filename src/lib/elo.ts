import type { Game, Player } from "@/lib/types";

/**
 * Normalized margin-weighted pairwise Elo.
 *
 * Every pair of players in a game is compared. Each comparison scores
 * `alpha` for finishing order and `1 - alpha` for the (expansion-normalised)
 * VP gap, minus what the ratings predicted. Pairs that don't include the
 * winner count `nonWinnerPairWeight`. Each pair uses the average of the two
 * players' K, so rating points are always conserved.
 */
export const ELO = {
  initial: 1000,
  scale: 400,
  /** The top VP in every game is rescaled to this, so 10-, 12- and 13-VP games compare fairly. */
  normVpTarget: 10,
  /** Weight of finishing order vs VP margin in each pairwise score (1 = finishing order only). */
  alpha: 0.7,
  /** Pairs where neither player won count this much (1 = same as pairs with the winner). */
  nonWinnerPairWeight: 0.75,
  /** K for a player's first `provisionalGames` games, then `kEstablished`. */
  kProvisional: 32,
  kEstablished: 16,
  provisionalGames: 10,
} as const;

export const ELO_START = ELO.initial;

export class InvalidMatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidMatchError";
  }
}

export type MatchPlayer = {
  id: string;
  /** Rating before the game. */
  elo: number;
  /** Raw final VP. */
  vp: number;
  isWinner?: boolean;
  /** This player's K for this game (see `kForGamesPlayed`). */
  k?: number;
};

export type PairDetail = {
  opponentId: string;
  /** 1 finished ahead, 0.5 tied, 0 behind (the declared winner always finishes ahead). */
  placement: number;
  /** 0.5 + normalised VP gap ÷ 20, between 0 and 1. */
  margin: number;
  /** alpha × placement + (1 − alpha) × margin. */
  score: number;
  /** Chance of finishing ahead of this opponent, from the two ratings. */
  expected: number;
  /** Average of both players' K. */
  k: number;
  /** 1 if the pair includes the winner, otherwise `nonWinnerPairWeight`. */
  weight: number;
  /** This pair's contribution to the player's rating change. */
  points: number;
};

export type PlayerOutcome = {
  id: string;
  oldElo: number;
  newElo: number;
  delta: number;
  /** VP rescaled so the game's top score is 10. */
  normVp: number;
  pairs: PairDetail[];
};

export type RateOptions = { alpha?: number; nonWinnerPairWeight?: number; defaultK?: number };

/** Chance that a player rated `rating` finishes ahead of one rated `opponent`. */
export function expectedScore(rating: number, opponent: number) {
  return 1 / (1 + 10 ** ((opponent - rating) / ELO.scale));
}

/**
 * Each player's chance of winning a game, from ratings: their share of the
 * table's strength (10^(rating/400)). With 2 players this is exactly
 * `expectedScore`, so it's the natural extension to bigger tables.
 */
export function winChances(ratings: number[]): number[] {
  if (ratings.length === 0) return [];
  const top = Math.max(...ratings); // subtract the max to keep the powers small
  const strengths = ratings.map((r) => 10 ** ((r - top) / ELO.scale));
  const total = strengths.reduce((a, b) => a + b, 0);
  return strengths.map((s) => s / total);
}

export function kForGamesPlayed(gamesPlayed: number) {
  return gamesPlayed < ELO.provisionalGames ? ELO.kProvisional : ELO.kEstablished;
}

export function isProvisional(gamesPlayed: number) {
  return gamesPlayed < ELO.provisionalGames;
}

/** Rate one game. All comparisons use the ratings from before the game. */
export function rateMatch(players: MatchPlayer[], options: RateOptions = {}): PlayerOutcome[] {
  const alpha = options.alpha ?? ELO.alpha;
  const pairWeight = options.nonWinnerPairWeight ?? ELO.nonWinnerPairWeight;
  const defaultK = options.defaultK ?? ELO.kEstablished;
  const n = players.length;

  if (!(alpha >= 0 && alpha <= 1)) throw new InvalidMatchError("alpha must be between 0 and 1.");
  if (!(pairWeight >= 0 && pairWeight <= 1)) {
    throw new InvalidMatchError("nonWinnerPairWeight must be between 0 and 1.");
  }
  if (n < 2) throw new InvalidMatchError("A game needs at least 2 players.");
  if (new Set(players.map((p) => p.id)).size !== n) throw new InvalidMatchError("A player appears twice.");
  for (const p of players) {
    if (!Number.isFinite(p.vp) || p.vp < 0) throw new InvalidMatchError("VP must be a number of at least 0.");
    if (!Number.isFinite(p.elo)) throw new InvalidMatchError("Ratings must be numbers.");
    const k = p.k ?? defaultK;
    if (!Number.isFinite(k) || k <= 0) throw new InvalidMatchError("K must be greater than 0.");
  }
  const winners = players.filter((p) => p.isWinner);
  if (winners.length > 1) throw new InvalidMatchError("Only one player can be the winner.");
  const maxVp = Math.max(...players.map((p) => p.vp));
  if (winners.length === 1 && winners[0].vp < maxVp) {
    throw new InvalidMatchError("The winner must have the most VP.");
  }
  // Without a declared winner, no pair is "a winner's pair", so all pairs count fully.
  const hasWinner = winners.length === 1;

  const norm = players.map((p) => (maxVp > 0 ? (p.vp / maxVp) * ELO.normVpTarget : 0));
  const kOf = (p: MatchPlayer) => p.k ?? defaultK;

  return players.map((pi, i) => {
    const pairs: PairDetail[] = [];
    let delta = 0;
    players.forEach((pj, j) => {
      if (i === j) return;
      const placement =
        pi.isWinner && !pj.isWinner ? 1 : pj.isWinner && !pi.isWinner ? 0 : norm[i] > norm[j] ? 1 : norm[i] === norm[j] ? 0.5 : 0;
      const margin = 0.5 + (norm[i] - norm[j]) / (2 * ELO.normVpTarget);
      const score = alpha * placement + (1 - alpha) * margin;
      const expected = expectedScore(pi.elo, pj.elo);
      const k = (kOf(pi) + kOf(pj)) / 2;
      const weight = !hasWinner || pi.isWinner || pj.isWinner ? 1 : pairWeight;
      const points = (k * weight * (score - expected)) / (n - 1);
      delta += points;
      pairs.push({ opponentId: pj.id, placement, margin, score, expected, k, weight, points });
    });
    return { id: pi.id, oldElo: pi.elo, newElo: pi.elo + delta, delta, normVp: norm[i], pairs };
  });
}

/** Replay order: date played, then time recorded, then id, so replays are always identical. */
export function compareGames(
  a: Pick<Game, "played_on" | "created_at" | "id">,
  b: Pick<Game, "played_on" | "created_at" | "id">,
) {
  return a.played_on.localeCompare(b.played_on) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
}

export type RatingPoint = { gameId: string; date: string; rating: number; delta: number };

export type EloResult = {
  /** Current rating per player id (players with no rated games are absent). */
  rating: Map<string, number>;
  peak: Map<string, number>;
  gamesPlayed: Map<string, number>;
  /** Rating change per game, per player. */
  deltas: Map<string, Map<string, number>>;
  /** Full per-pair breakdown per game. */
  breakdown: Map<string, PlayerOutcome[]>;
  /** Rating after each game, oldest first, per player. */
  history: Map<string, RatingPoint[]>;
};

/**
 * Replay every game from the start. Ratings are never stored, so editing or
 * deleting a game (or retuning the settings above) recalculates everything.
 */
export function computeElo(games: Game[], players?: Player[]): EloResult {
  const known = players ? new Set(players.map((p) => p.id)) : null;
  const rating = new Map<string, number>();
  const peak = new Map<string, number>();
  const gamesPlayed = new Map<string, number>();
  const deltas = new Map<string, Map<string, number>>();
  const breakdown = new Map<string, PlayerOutcome[]>();
  const history = new Map<string, RatingPoint[]>();

  for (const game of [...games].sort(compareGames)) {
    const entries = game.game_players.filter((gp) => !known || known.has(gp.player_id));
    if (entries.length < 2) continue;

    let outcome: PlayerOutcome[];
    try {
      outcome = rateMatch(
        entries.map((gp) => ({
          id: gp.player_id,
          elo: rating.get(gp.player_id) ?? ELO.initial,
          vp: gp.victory_points,
          isWinner: gp.player_id === game.winner_id,
          k: kForGamesPlayed(gamesPlayed.get(gp.player_id) ?? 0),
        })),
      );
    } catch (error) {
      if (!(error instanceof InvalidMatchError)) throw error;
      // One bad record shouldn't take the leaderboard down.
      console.warn(`Skipping game ${game.id} in ratings: ${error.message}`);
      continue;
    }

    deltas.set(game.id, new Map(outcome.map((o) => [o.id, o.delta])));
    breakdown.set(game.id, outcome);
    for (const o of outcome) {
      rating.set(o.id, o.newElo);
      peak.set(o.id, Math.max(peak.get(o.id) ?? ELO.initial, o.newElo));
      gamesPlayed.set(o.id, (gamesPlayed.get(o.id) ?? 0) + 1);
      const h = history.get(o.id) ?? [];
      h.push({ gameId: game.id, date: game.played_on, rating: o.newElo, delta: o.delta });
      history.set(o.id, h);
    }
  }

  return { rating, peak, gamesPlayed, deltas, breakdown, history };
}

export function formatDelta(delta: number) {
  const r = Math.round(delta);
  return r > 0 ? `+${r}` : r < 0 ? `−${Math.abs(r)}` : "±0";
}
