import type { Player } from "@/lib/types";
import { PlayerHex } from "@/components/catan";

export type WinChance = { player: Player; chance: number; rating: number; provisional: boolean };

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Each player's chance of winning, from current ratings. Bars start at zero; the dashed line is an even split. */
export function WinChances({ entries }: { entries: WinChance[] }) {
  if (entries.length < 2) return null;
  const rows = [...entries].sort((a, b) => b.chance - a.chance);
  const even = 1 / entries.length;
  const domain = Math.max(rows[0].chance, even) * 1.08;
  const provisional = entries.filter((e) => e.provisional).length;

  return (
    <div className="@container">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="section-title">Win chances</h2>
        <span className="flex items-center gap-1.5 text-xs text-ink-soft">
          <span className="inline-block h-3 border-l-2 border-dashed border-ink-soft" aria-hidden />
          even split ({pct(even)})
        </span>
      </div>
      <ul className="space-y-2">
        {rows.map((e) => (
          <li
            key={e.player.id}
            className="grid grid-cols-[minmax(0,9rem)_1fr_3rem] items-center gap-3 text-sm @max-[14rem]:grid-cols-[1fr_3rem] @max-[14rem]:[&>:nth-child(2)]:hidden"
            title={`${e.player.name}: rated ${Math.round(e.rating)} → ${pct(e.chance)} chance`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <PlayerHex player={e.player} size={26} />
              <span className="truncate font-semibold">{e.player.name}</span>
            </span>
            <span className="relative h-2.5 rounded-full bg-sand/40">
              <span
                className="grow absolute inset-y-0 left-0 rounded-full bg-brick"
                style={{ width: `${(e.chance / domain) * 100}%` }}
              />
              <span
                className="absolute -inset-y-1 border-l-2 border-dashed border-ink-soft"
                style={{ left: `${(even / domain) * 100}%` }}
                aria-hidden
              />
            </span>
            <span className="text-right font-display font-bold tabular-nums text-wood-dark">{pct(e.chance)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ink-soft">
        From current ratings.
        {provisional === entries.length
          ? " Everyone's rating is still provisional, so treat these as rough guesses."
          : provisional > 0
            ? " Some ratings are still provisional, so these are rough."
            : ""}
      </p>
    </div>
  );
}
