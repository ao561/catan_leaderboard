"use client";

import { useActionState, useState, useTransition } from "react";
import { claimPlayer, createMyPlayer } from "@/app/actions";
import type { Player } from "@/lib/types";
import { PlayerHex } from "@/components/catan";
import { PlayerFields } from "@/components/player-fields";

export function CreatePlayerForm() {
  const [state, formAction, pending] = useActionState(createMyPlayer, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <PlayerFields />
      {state?.error ? <p className="text-sm text-brick-dark">{state.error}</p> : null}
      <button className="btn" disabled={pending}>
        {pending ? "Building settlement…" : "Create my player"}
      </button>
    </form>
  );
}

export function ClaimPlayerList({ guests }: { guests: Player[] }) {
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <ul className="grid gap-2 sm:grid-cols-2">
        {guests.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              disabled={!!pendingId}
              onClick={() => {
                if (!confirm(`Claim "${p.name}" as you? Their game history becomes yours.`)) return;
                setError(null);
                setPendingId(p.id);
                startTransition(async () => {
                  const res = await claimPlayer(p.id);
                  if (res?.error) {
                    setError(res.error);
                    setPendingId(null);
                  }
                });
              }}
              className="flex w-full items-center gap-3 rounded-xl border-2 border-sand bg-[#fffaf0]/70 p-3 text-left transition hover:border-wheat disabled:opacity-60"
            >
              <PlayerHex player={p} size={34} />
              <span className="font-semibold">{p.name}</span>
              <span className="ml-auto text-sm text-brick">{pendingId === p.id ? "Claiming…" : "This is me"}</span>
            </button>
          </li>
        ))}
      </ul>
      {error ? <p className="text-sm text-brick-dark">{error}</p> : null}
    </div>
  );
}
