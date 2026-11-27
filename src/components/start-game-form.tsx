"use client";

import { useActionState } from "react";
import { startLiveGame } from "@/app/actions";
import { EXPANSIONS, type Expansion } from "@/lib/types";

export function StartGameForm() {
  const [state, formAction, pending] = useActionState(startLiveGame, undefined);
  return (
    <form action={formAction} className="space-y-4">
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
      {state?.error ? <p className="text-sm text-brick-dark">{state.error}</p> : null}
      <button className="btn" disabled={pending}>
        {pending ? "Setting up the board…" : "Start game"}
      </button>
    </form>
  );
}
