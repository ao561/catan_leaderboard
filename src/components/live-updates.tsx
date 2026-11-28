"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { getBrowserClient } from "@/lib/supabase/client";

type Row = Record<string, unknown>;

/**
 * Refreshes the page's server data the moment a live game changes, via
 * Supabase Realtime. Pass `gameId` to watch one game, or omit it to watch all
 * live games. A slow poll stays on as a fallback in case the socket drops.
 */
export function LiveUpdates({ gameId, fallbackSeconds = 30 }: { gameId?: string; fallbackSeconds?: number }) {
  const router = useRouter();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const refresh = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => router.refresh(), 150);
    };

    const supabase = getBrowserClient();
    const matches = (row: Row | undefined, key: string) => !gameId || row?.[key] === gameId;

    // DELETE events can't be filtered server-side, so those are checked here.
    const channel = supabase
      .channel(`live:${gameId ?? "all"}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "live_game_players",
          ...(gameId && { filter: `live_game_id=eq.${gameId}` }),
        },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "live_game_players" },
        (p: RealtimePostgresChangesPayload<Row>) => {
          if (matches(p.old as Row, "live_game_id")) refresh();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "live_games", ...(gameId && { filter: `id=eq.${gameId}` }) },
        refresh,
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "live_games" },
        (p: RealtimePostgresChangesPayload<Row>) => {
          if (matches(p.old as Row, "id")) refresh();
        },
      )
      .subscribe();

    const poll = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, fallbackSeconds * 1000);
    const onVisible = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [router, gameId, fallbackSeconds]);

  return null;
}
