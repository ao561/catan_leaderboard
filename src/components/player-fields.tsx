"use client";

import { useState } from "react";
import { COLOR_HEX, PLAYER_COLORS, type PlayerColor } from "@/lib/types";
import { PlayerHex } from "@/components/catan";

/** Name input + colour picker, posting `name` and `color` form fields. */
export function PlayerFields({
  defaultName = "",
  defaultColor = "red",
}: {
  defaultName?: string;
  defaultColor?: PlayerColor;
}) {
  const [name, setName] = useState(defaultName);
  const [color, setColor] = useState<PlayerColor>(defaultColor);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <PlayerHex player={{ name: name || "?", color }} size={56} />
        <div className="min-w-0 flex-1">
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
        <legend className="label">
          Your colour: <span className="text-ink-soft">{color}</span>
        </legend>
        <input type="hidden" name="color" value={color} />
        <div className="flex flex-wrap gap-0.5 sm:gap-2">
          {PLAYER_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              aria-pressed={color === c}
              aria-label={c}
              title={c}
              className="flex h-11 w-11 items-center justify-center rounded-lg"
            >
              <span
                className={`hex flex h-11 w-10 items-center justify-center transition ${color === c ? "scale-110" : "hover:scale-105"}`}
                style={{ background: color === c ? "#3a2714" : COLOR_HEX[c].ring }}
              >
                <span
                  className="hex flex h-9 w-8 items-center justify-center text-lg leading-none font-bold"
                  style={{ background: COLOR_HEX[c].fill, color: COLOR_HEX[c].text }}
                >
                  {color === c ? "✓" : ""}
                </span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
