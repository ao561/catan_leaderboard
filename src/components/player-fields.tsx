"use client";

import { useState } from "react";
import { COLOR_HEX, PLAYER_COLORS, type PlayerColor } from "@/lib/types";
import { PlayerHex } from "@/components/catan";

/** Name input + colour picker, posting `name` and `color` form fields. */
export function PlayerFields({ defaultName = "", defaultColor = "red" }: { defaultName?: string; defaultColor?: PlayerColor }) {
  const [name, setName] = useState(defaultName);
  const [color, setColor] = useState<PlayerColor>(defaultColor);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <PlayerHex player={{ name: name || "?", color }} size={56} />
        <div className="flex-1">
          <label className="label" htmlFor="name">
            Display name
          </label>
          <input
            id="name"
            name="name"
            required
            maxLength={30}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
            placeholder="e.g. Robber Baron"
          />
        </div>
      </div>
      <fieldset>
        <legend className="label">Your colour</legend>
        <input type="hidden" name="color" value={color} />
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {PLAYER_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-pressed={color === c}
              aria-label={c}
              title={c}
              className={`hex h-11 w-10 transition ${color === c ? "scale-110" : "opacity-70 hover:opacity-100"}`}
              style={{ background: color === c ? "#3a2714" : COLOR_HEX[c].ring }}
            >
              <span className="hex mx-auto block h-9 w-8" style={{ background: COLOR_HEX[c].fill }} />
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
