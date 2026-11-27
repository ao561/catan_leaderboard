import type { Expansion, Game, Player } from "@/lib/types";

export type PlayerStats = {
  player: Player;
  games: number;
  wins: number;
  winRate: number; // 0..1
  avgVp: number;
  longestRoad: number;
  largestArmy: number;
  lastPlayed: string | null;
  currentStreak: number; // consecutive wins in most recent games
  bestStreak: number;
};

/** Games are expected newest-first (as returned by getGames). */
export function computeStats(players: Player[], games: Game[]): PlayerStats[] {
  const stats = new Map<string, PlayerStats>();
  for (const player of players) {
    stats.set(player.id, {
      player,
      games: 0,
      wins: 0,
      winRate: 0,
      avgVp: 0,
      longestRoad: 0,
      largestArmy: 0,
      lastPlayed: null,
      currentStreak: 0,
      bestStreak: 0,
    });
  }

  const vpTotals = new Map<string, number>();
  const streakOpen = new Map<string, boolean>();
  const running = new Map<string, number>();

  // Walk oldest → newest for best streak; newest → oldest for current streak.
  const oldestFirst = [...games].reverse();
  for (const game of oldestFirst) {
    for (const gp of game.game_players) {
      const s = stats.get(gp.player_id);
      if (!s) continue;
      s.games += 1;
      vpTotals.set(gp.player_id, (vpTotals.get(gp.player_id) ?? 0) + gp.victory_points);
      if (!s.lastPlayed || game.played_on > s.lastPlayed) s.lastPlayed = game.played_on;
      if (game.longest_road_id === gp.player_id) s.longestRoad += 1;
      if (game.largest_army_id === gp.player_id) s.largestArmy += 1;

      if (game.winner_id === gp.player_id) {
        s.wins += 1;
        const r = (running.get(gp.player_id) ?? 0) + 1;
        running.set(gp.player_id, r);
        s.bestStreak = Math.max(s.bestStreak, r);
      } else {
        running.set(gp.player_id, 0);
      }
    }
  }

  for (const game of games) {
    for (const gp of game.game_players) {
      const s = stats.get(gp.player_id);
      if (!s || streakOpen.get(gp.player_id) === false) continue;
      if (game.winner_id === gp.player_id) {
        s.currentStreak += 1;
      } else {
        streakOpen.set(gp.player_id, false);
      }
    }
  }

  for (const s of stats.values()) {
    s.winRate = s.games ? s.wins / s.games : 0;
    s.avgVp = s.games ? (vpTotals.get(s.player.id) ?? 0) / s.games : 0;
  }

  return [...stats.values()].sort(
    (a, b) =>
      b.wins - a.wins ||
      b.winRate - a.winRate ||
      b.games - a.games ||
      a.player.name.localeCompare(b.player.name),
  );
}

export function filterGames(
  games: Game[],
  opts: { expansion?: Expansion | null; playerId?: string | null },
): Game[] {
  return games.filter(
    (g) =>
      (!opts.expansion || g.expansion === opts.expansion) &&
      (!opts.playerId || g.game_players.some((gp) => gp.player_id === opts.playerId)),
  );
}

export type HeadToHead = {
  opponent: Player;
  games: number;
  myWins: number;
  theirWins: number;
};

export function headToHead(playerId: string, players: Player[], games: Game[]): HeadToHead[] {
  const rows = new Map<string, HeadToHead>();
  for (const game of games) {
    if (!game.game_players.some((gp) => gp.player_id === playerId)) continue;
    for (const gp of game.game_players) {
      if (gp.player_id === playerId) continue;
      const opponent = players.find((p) => p.id === gp.player_id);
      if (!opponent) continue;
      const row = rows.get(opponent.id) ?? { opponent, games: 0, myWins: 0, theirWins: 0 };
      row.games += 1;
      if (game.winner_id === playerId) row.myWins += 1;
      if (game.winner_id === opponent.id) row.theirWins += 1;
      rows.set(opponent.id, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.games - a.games);
}

/** Players in a game, sorted by VP (winner first). */
export function standings(game: Game) {
  return [...game.game_players].sort(
    (a, b) =>
      Number(b.player_id === game.winner_id) - Number(a.player_id === game.winner_id) ||
      b.victory_points - a.victory_points,
  );
}

export function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}
