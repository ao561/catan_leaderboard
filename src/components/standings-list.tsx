import Link from "next/link";
import { pct, type PlayerStats } from "@/lib/stats";
import { KnightIcon, PlayerHex, RoadIcon } from "@/components/catan";

export type StandingsRow = { stats: PlayerStats; rating: number; provisional: boolean };

const COLS = "grid grid-cols-[1.25rem_1.625rem_minmax(0,1fr)_3rem_2.25rem_2.75rem] gap-x-1";

/** The standings for narrow screens: the main numbers in columns, the rest on a second line. */
export function StandingsList({ rows, rank }: { rows: StandingsRow[]; rank: "wins" | "rating" }) {
  const strong = "font-display text-lg leading-6 font-bold text-wood-dark";
  const head = "text-right";
  return (
    <>
      <div
        aria-hidden
        className={`${COLS} pb-2 font-display text-[0.6875rem] font-bold tracking-wide text-wood uppercase`}
      >
        <span>#</span>
        <span className="col-span-2">Player</span>
        <span className={head}>Rating</span>
        <span className={head}>Wins</span>
        <span className={head}>Win %</span>
      </div>
      <ol>
        {rows.map(({ stats: s, rating, provisional }, i) => (
          <li key={s.player.id} className={`${COLS} items-start border-t border-dashed border-wood/30 py-2.5`}>
            <span className="font-display leading-6 font-bold text-wood">{i + 1}</span>
            <PlayerHex player={s.player} size={24} />
            <Link
              href={`/players/${s.player.id}`}
              className={`pl-1 text-[0.9375rem] leading-6 break-words hover:underline ${i === 0 ? "font-bold" : ""}`}
            >
              {s.player.name}
            </Link>
            <span className={`text-right tabular-nums ${rank === "rating" ? strong : "leading-6"}`}>
              <span className="sr-only">Rating </span>
              {Math.round(rating)}
              {provisional ? (
                <span className="font-sans text-sm font-normal text-ink-soft" title="Provisional rating">
                  ?
                </span>
              ) : null}
            </span>
            <span className={`text-right tabular-nums ${rank === "wins" ? strong : "leading-6"}`}>
              <span className="sr-only">Wins </span>
              {s.wins}
            </span>
            <span className="text-right leading-6 tabular-nums">
              <span className="sr-only">Win rate </span>
              {pct(s.winRate)}
            </span>
            <span className="col-span-4 col-start-3 flex flex-wrap items-center gap-x-3 pl-1 text-xs text-ink-soft tabular-nums">
              <span>
                {s.games} {s.games === 1 ? "game" : "games"}
              </span>
              <span>{s.avgVp.toFixed(1)} avg VP</span>
              <span className="inline-flex items-center gap-1">
                <RoadIcon className="h-3 w-3" title="Longest Road" /> {s.longestRoad}
              </span>
              <span className="inline-flex items-center gap-1">
                <KnightIcon className="h-3 w-3" title="Largest Army" /> {s.largestArmy}
              </span>
            </span>
          </li>
        ))}
      </ol>
      {rows.some((r) => r.provisional) ? (
        <p className="mt-2 border-t border-dashed border-wood/30 pt-2 text-xs text-ink-soft">
          ? Provisional rating: fewer than 10 games, so still settling.
        </p>
      ) : null}
    </>
  );
}
