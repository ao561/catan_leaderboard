"use client";

import { useActionState } from "react";
import { createMyPlayer } from "@/app/actions";
import { PlayerFields } from "@/components/player-fields";

export function CreatePlayerForm({ next = "/" }: { next?: string }) {
  const [state, formAction, pending] = useActionState(createMyPlayer, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <PlayerFields />
      {state?.error ? <p className="text-sm text-brick-dark">{state.error}</p> : null}
      <button className="btn" disabled={pending}>
        {pending ? "Building settlement…" : "Create my player"}
      </button>
    </form>
  );
}
