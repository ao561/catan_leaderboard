"use client";

import { useActionState } from "react";
import { updateMyPlayer } from "@/app/actions";
import type { Player } from "@/lib/types";
import { PlayerFields } from "@/components/player-fields";
import { Notice } from "@/components/notice";

export function ProfileForm({ player }: { player: Player }) {
  const [state, formAction, pending] = useActionState(updateMyPlayer, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <PlayerFields defaultName={player.name} defaultColor={player.color} />
      <Notice>{state?.error}</Notice>
      <Notice tone="success">{state?.message}</Notice>
      <button className="btn" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
