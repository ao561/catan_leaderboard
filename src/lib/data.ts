import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import type { Game, LiveGame, Player } from "@/lib/types";

/**
 * Players and recorded games are the same for everyone, so they're kept in a
 * cache shared by all visitors. The actions that change them clear it straight
 * away with updateTag(). The time limit only matters for changes made outside
 * the app, such as in the Supabase dashboard.
 *
 * Never cache anything here that depends on who is asking.
 */
export const PLAYERS_TAG = "players";
export const GAMES_TAG = "games";
const CACHE_SECONDS = 60;
const database = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** The logged-in user (verified) and their linked player, if any. */
export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const player = (await getPlayers()).find((p) => p.user_id === claims.sub) ?? null;

  return { userId: claims.sub, email: (claims.email as string | undefined) ?? null, player };
});

async function fetchPlayers(): Promise<Player[]> {
  const { data, error } = await createPublicClient().from("players").select("*").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Player[];
}

const PAGE = 1000; // the most rows Supabase returns at once

async function fetchGames(): Promise<Game[]> {
  const supabase = createPublicClient();
  const games: Game[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("games")
      .select("*, game_players(player_id, victory_points)")
      .order("played_on", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(games.length, games.length + PAGE - 1);
    if (error) throw new Error(error.message);
    games.push(...((data ?? []) as Game[]));
    if (!data || data.length < PAGE) return games;
  }
}

/** Every player, by name. */
export const getPlayers = cache(
  unstable_cache(fetchPlayers, ["players", database], { tags: [PLAYERS_TAG], revalidate: CACHE_SECONDS }),
);

/** Every recorded game, newest first. */
export const getGames = cache(
  unstable_cache(fetchGames, ["games", database], { tags: [GAMES_TAG], revalidate: CACHE_SECONDS }),
);

/** Every recorded game, making sure this one is included even if it was only just saved. */
export const getGamesWith = cache(async (id: string): Promise<Game[]> => {
  const [games, game] = await Promise.all([getGames(), getGame(id)]);
  return !game || games.some((g) => g.id === id) ? games : fetchGames();
});

export const getGame = cache(async (id: string): Promise<Game | null> => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select("*, game_players(player_id, victory_points)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Game | null;
});

/** Mirrors public.can_edit_game() so the UI only shows buttons that will work. */
export function canEditGame(
  game: Game,
  viewer: Awaited<ReturnType<typeof getViewer>>,
): boolean {
  if (!viewer) return false;
  if (game.created_by === viewer.userId) return true;
  const myPlayerId = viewer.player?.id;
  return !!myPlayerId && game.game_players.some((gp) => gp.player_id === myPlayerId);
}

const LIVE_SELECT = "*, live_game_players(player_id, joined_at)";

export const getActiveLiveGames = cache(async (): Promise<LiveGame[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("live_games")
    .select(LIVE_SELECT)
    .is("finished_game_id", null)
    .order("started_at", { ascending: false });
  if (error) {
    // Live games are an extra; never let them take down the leaderboard.
    console.error("getActiveLiveGames:", error.message);
    return [];
  }
  return (data ?? []) as LiveGame[];
});

export const getLiveGame = cache(async (id: string): Promise<LiveGame | null> => {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("live_games").select(LIVE_SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (data) (data as LiveGame).live_game_players.sort((a, b) => a.joined_at.localeCompare(b.joined_at));
  return data as LiveGame | null;
});

/** Mirrors public._can_manage_live_game(). */
export function canManageLiveGame(
  game: LiveGame,
  viewer: Awaited<ReturnType<typeof getViewer>>,
): boolean {
  if (!viewer) return false;
  if (game.created_by === viewer.userId) return true;
  const me = viewer.player?.id;
  return !!me && game.live_game_players.some((p) => p.player_id === me);
}
