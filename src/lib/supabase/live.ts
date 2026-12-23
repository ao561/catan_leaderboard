import { RealtimeClient } from "@supabase/realtime-js";

// Every page listens for live games. This uses just the realtime part of
// Supabase, because the full client would more than double the code to download.
// Live games are publicly readable, so the publishable key is all it needs.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "");
const apikey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

let client: RealtimeClient | undefined;

/** Singleton browser client for live-game changes. */
export function getRealtimeClient() {
  client ??= new RealtimeClient(`${url.replace(/^http/, "ws")}/realtime/v1`, { params: { apikey } });
  return client;
}

/** How many live games are running, or null if that couldn't be checked. */
export async function countLiveGames(): Promise<number | null> {
  try {
    const res = await fetch(`${url}/rest/v1/live_games?select=id&finished_game_id=is.null`, { headers: { apikey } });
    return res.ok ? ((await res.json()) as unknown[]).length : null;
  } catch {
    return null;
  }
}
