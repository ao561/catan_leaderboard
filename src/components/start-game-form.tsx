"use client";

import { useActionState, useState } from "react";
import { startLiveGame } from "@/app/actions";
import { EXPANSIONS, type Expansion, type Player } from "@/lib/types";
import { AddPlayerSelect, PickedPlayer } from "@/components/player-picker";

const MAX_PLAYERS = 8;

export function StartGameForm({ me, candidates }: { me: Player; candidates: Player[] }) {
  const [state, formAction, pending] = useActionState(startLiveGame, undefined);
  const [picked, setPicked] = useState<Player[]>([]);
  const remaining = candidates.filter((p) => !picked.some((q) => q.id === p.id));

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="expansion">
            Expansion
          </label>
          <select id="expansion" name="expansion" defaultValue="base" className="input">
            {(Object.keys(EXPANSIONS) as Expansion[]).map((k) => (
              <option key={k} value={k}>
                {EXPANSIONS[k]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="location">
            Location
          </label>
          <input id="location" name="location" maxLength={80} placeholder="e.g. Sam's flat" className="input" />
        </div>
      </div>

      <div>
        <span className="label">Who&apos;s playing?</span>
        <ul className="space-y-2">
          <PickedPlayer player={me} note="(you)" />
          {picked.map((p) => (
            <PickedPlayer key={p.id} player={p} onRemove={() => setPicked(picked.filter((q) => q.id !== p.id))} />
          ))}
        </ul>
        {picked.map((p) => (
          <input key={p.id} type="hidden" name="player" value={p.id} />
        ))}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {picked.length + 1 < MAX_PLAYERS ? (
            <AddPlayerSelect
              options={remaining}
              onAdd={(id) => {
                const p = remaining.find((x) => x.id === id);
                if (p) setPicked([...picked, p]);
              }}
            />
          ) : null}
          <span className="text-sm text-ink-soft">Optional. Anyone else can join from the link you&apos;ll get.</span>
        </div>
      </div>

      {state?.error ? <p className="text-sm text-brick-dark">{state.error}</p> : null}
      <button className="btn" disabled={pending}>
        {pending ? "Setting up the board…" : "Start game"}
      </button>
    </form>
  );
}
