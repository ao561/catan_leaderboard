"use client";

import { useActionState } from "react";
import { createMyPlayer } from "@/app/actions";
import { PlayerFields } from "@/components/player-fields";
import { Notice } from "@/components/notice";

export function CreatePlayerForm({ next = "/" }: { next?: string }) {
  const [state, formAction, pending] = useActionState(createMyPlayer, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <PlayerFields />
      <Notice>{state?.error}</Notice>
      <button className="btn" disabled={pending}>
        {pending ? "Building settlement…" : "Create my player"}
      </button>
    </form>
  );
}
