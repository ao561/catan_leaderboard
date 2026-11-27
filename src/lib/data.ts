import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Game, Player } from "@/lib/types";

/** The logged-in user (verified) and their linked player, if any. */
export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: player } = await supabase
    .from("players")
    .select("*")
    .eq("user_id", claims.sub)
    .maybeSingle<Player>();

  return { userId: claims.sub, email: (claims.email as string | undefined) ?? null, player };
});

export const getPlayers = cache(async (): Promise<Player[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("players").select("*").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as Player[];
});

export const getGames = cache(async (): Promise<Game[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select("*, game_players(player_id, victory_points)")
    .order("played_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Game[];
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
