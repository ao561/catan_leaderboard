"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { cancelLiveGame, joinLiveGame, leaveLiveGame, removeLivePlayer } from "@/app/actions";
import type { Player } from "@/lib/types";
import { GameForm, type GameFormInitial } from "@/components/game-form";

type ViewerState = "anon" | "no-player" | "in-game" | "can-join" | "full";

export function LiveActions({
  liveId,
  viewerState,
  canManage,
  players,
  finishInitial,
}: {
  liveId: string;
  viewerState: ViewerState;
  canManage: boolean;
  players: Player[];
  finishInitial: GameFormInitial;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const next = encodeURIComponent(`/live/${liveId}`);

  const run = (fn: () => Promise<{ error?: string } | undefined>) =>
    startTransition(async () => {
      setError(null);
      const res = await fn();
      if (res?.error) setError(res.error);
    });

  const playerCount = finishInitial.rows.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {viewerState === "anon" ? (
          <>
            <Link href={`/signup?next=${next}`} className="btn">
              Sign up to join
            </Link>
            <Link href={`/login?next=${next}`} className="btn btn-secondary">
              Log in
            </Link>
          </>
        ) : viewerState === "no-player" ? (
          <Link href={`/onboarding?next=${next}`} className="btn">
            Set up your player to join
          </Link>
        ) : viewerState === "can-join" ? (
          <button className="btn" disabled={pending} onClick={() => run(() => joinLiveGame(liveId))}>
            {pending ? "Joining…" : "Join this game"}
          </button>
        ) : viewerState === "full" ? (
          <span className="text-sm text-ink-soft">This game is full (8 players).</span>
        ) : null}

        {canManage && !finishing ? (
          <button
            className="btn"
            disabled={pending || playerCount < 2}
            title={playerCount < 2 ? "At least 2 players need to join first" : undefined}
            onClick={() => setFinishing(true)}
          >
            Finish game &amp; enter scores
          </button>
        ) : null}

        {viewerState === "in-game" && !finishing ? (
          <button
            className="btn btn-secondary"
            disabled={pending}
            onClick={() => confirm("Leave this game?") && run(() => leaveLiveGame(liveId))}
          >
            Leave
          </button>
        ) : null}

        {canManage && !finishing ? (
          <button
            className="btn btn-danger"
            disabled={pending}
            onClick={() =>
              confirm("Cancel this game for everyone? Nothing will be recorded.") && run(() => cancelLiveGame(liveId))
            }
          >
            Cancel game
          </button>
        ) : null}
      </div>

      {canManage && playerCount < 2 ? (
        <p className="text-sm text-ink-soft">Waiting for at least one more player to join before it can be finished.</p>
      ) : null}

      {error ? (
        <p className="rounded-lg border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick-dark">{error}</p>
      ) : null}

      {finishing ? (
        <div className="rounded-xl border-2 border-wheat bg-wheat/10 p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="panel-title text-xl">Final scores</h2>
            <button className="link text-sm" onClick={() => setFinishing(false)}>
              Back
            </button>
          </div>
          <GameForm mode="finish" liveGameId={liveId} players={players} initial={finishInitial} />
        </div>
      ) : null}
    </div>
  );
}

export function RemovePlayerButton({ liveId, player }: { liveId: string; player: Player }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      title={`Remove ${player.name}`}
      aria-label={`Remove ${player.name}`}
      disabled={pending}
      onClick={() => {
        if (!confirm(`Remove ${player.name} from this game?`)) return;
        startTransition(async () => {
          const res = await removeLivePlayer(liveId, player.id);
          if (res?.error) alert(res.error);
        });
      }}
      className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-ink-soft/60 hover:bg-brick/10 hover:text-brick"
    >
      ×
    </button>
  );
}
