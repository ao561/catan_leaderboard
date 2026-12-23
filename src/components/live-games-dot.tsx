"use client";

import { useEffect, useState } from "react";
import { countLiveGames, getRealtimeClient } from "@/lib/supabase/live";

/**
 * Red dot on the Games tab while any game is live. Starts from the server's
 * count, then follows live games in real time on every page.
 */
export function LiveGamesDot({ initialCount }: { initialCount: number }) {
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    const realtime = getRealtimeClient();
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const recount = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const live = await countLiveGames();
        if (!cancelled && live !== null) setCount(live);
      }, 150);
    };

    // Starting, finishing and cancelling a game all change live_games.
    const channel = realtime
      .channel("nav-live-games-dot")
      .on("postgres_changes", { event: "*", schema: "public", table: "live_games" }, recount)
      .subscribe();
    const onVisible = () => document.visibilityState === "visible" && recount();
    document.addEventListener("visibilitychange", onVisible);
    const poll = setInterval(() => document.visibilityState === "visible" && recount(), 60_000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      realtime.removeChannel(channel);
    };
  }, []);

  if (count < 1) return null;
  const label = count === 1 ? "A game is in progress" : `${count} games in progress`;
  return (
    <span className="absolute -top-1 -right-2.5 flex h-2.5 w-2.5" title={label}>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ff5a36] opacity-70" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ff5a36] ring-2 ring-wood" />
      <span className="sr-only">({label})</span>
    </span>
  );
}
