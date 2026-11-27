"use client";

import { useActionState } from "react";
import { updateMyPlayer } from "@/app/actions";
import type { Player } from "@/lib/types";
import { PlayerFields } from "@/components/player-fields";

export function ProfileForm({ player }: { player: Player }) {
  const [state, formAction, pending] = useActionState(updateMyPlayer, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <PlayerFields defaultName={player.name} defaultColor={player.color} />
      {state?.error ? <p className="text-sm text-brick-dark">{state.error}</p> : null}
      {state?.message ? <p className="text-sm text-forest">{state.message}</p> : null}
      <button className="btn" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
