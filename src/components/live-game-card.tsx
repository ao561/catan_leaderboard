import Link from "next/link";
import { EXPANSIONS, type LiveGame, type Player } from "@/lib/types";
import { timeAgo } from "@/lib/time";
import { ExpansionBadge, PinIcon, PlayerHex } from "@/components/catan";

export function LiveDot() {
  return (
    <span className="relative flex h-2.5 w-2.5">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brick opacity-60" />
      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brick" />
    </span>
  );
}

export function LiveGameCard({ game, players, isMine }: { game: LiveGame; players: Player[]; isMine?: boolean }) {
  const byId = new Map(players.map((p) => [p.id, p]));
  const host = players.find((p) => p.user_id && p.user_id === game.created_by);
  return (
    <Link
      href={`/live/${game.id}`}
      className="card flex flex-col gap-3 !border-brick/50 p-4 transition hover:!border-brick hover:shadow-md motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-display text-sm font-bold tracking-wider text-brick-dark">
          <LiveDot /> IN PROGRESS
        </span>
        <ExpansionBadge label={EXPANSIONS[game.expansion]} />
      </div>
      <div className="text-sm text-ink-soft">
        {host ? (
          <>
            Started by <b className="text-ink">{host.name}</b> ·{" "}
          </>
        ) : null}
        {timeAgo(game.started_at)}
        {game.location ? (
          <span className="ml-2 inline-flex items-center gap-1">
            <PinIcon className="h-3.5 w-3.5 text-wood" /> {game.location}
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {game.live_game_players.map((lp) => {
          const p = byId.get(lp.player_id);
          return p ? (
            <span key={lp.player_id} className="inline-flex items-center gap-1.5 text-sm">
              <PlayerHex player={p} size={26} /> {p.name}
            </span>
          ) : null;
        })}
        <span className="ml-auto font-display text-sm font-bold text-brick-dark">{isMine ? "Open →" : "Join →"}</span>
      </div>
    </Link>
  );
}
