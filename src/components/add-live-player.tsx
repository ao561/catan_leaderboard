"use client";

import { useState, useTransition } from "react";
import { addLivePlayer } from "@/app/actions";
import type { Player } from "@/lib/types";
import { AddPlayerSelect } from "@/components/player-picker";
import { Notice } from "@/components/notice";

/** Lobby dropdown for adding signed-up players who haven't joined yet. */
export function AddLivePlayer({ liveId, candidates }: { liveId: string; candidates: Player[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (candidates.length === 0) return null;

  return (
    <div className="mt-3">
      <AddPlayerSelect
        options={candidates}
        disabled={pending}
        label={pending ? "Adding…" : "+ Add a player…"}
        onAdd={(id) =>
          startTransition(async () => {
            setError(null);
            const result = await addLivePlayer(liveId, id);
            if (result?.error) setError(result.error);
          })
        }
      />
      <Notice className="mt-2">{error}</Notice>
    </div>
  );
}
