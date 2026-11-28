"use client";

import type { Player } from "@/lib/types";
import { PlayerHex } from "@/components/catan";

/** A "+ Add a player…" dropdown of signed-up players. */
export function AddPlayerSelect({
  options,
  onAdd,
  disabled,
  label = "+ Add a player…",
}: {
  options: Player[];
  onAdd: (playerId: string) => void;
  disabled?: boolean;
  label?: string;
}) {
  if (options.length === 0) return null;
  return (
    <select
      value=""
      disabled={disabled}
      onChange={(e) => e.target.value && onAdd(e.target.value)}
      className="input !w-auto"
      aria-label="Add a player"
    >
      <option value="">{label}</option>
      {options.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}

/** One player in a list, with an optional remove button. */
export function PickedPlayer({ player, note, onRemove }: { player: Player; note?: string; onRemove?: () => void }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border-2 border-sand bg-[#fffaf0]/70 p-2.5">
      <PlayerHex player={player} size={30} />
      <span className="flex-1 font-semibold">
        {player.name}
        {note ? <span className="ml-1 text-sm font-normal text-ink-soft">{note}</span> : null}
      </span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${player.name}`}
          title={`Remove ${player.name}`}
          className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-ink-soft/60 hover:bg-brick/10 hover:text-brick"
        >
          ×
        </button>
      ) : null}
    </li>
  );
}
