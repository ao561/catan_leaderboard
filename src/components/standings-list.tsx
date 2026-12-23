import Link from "next/link";
import { pct, type PlayerStats } from "@/lib/stats";
import { KnightIcon, PlayerHex, ProvisionalMark, RoadIcon } from "@/components/catan";

export type StandingsRow = { stats: PlayerStats; rating: number; provisional: boolean };

const COLS =
  "grid grid-cols-[1.25rem_1.625rem_minmax(0,1fr)_3rem_2.25rem_2.75rem] gap-x-1 @max-[13rem]:grid-cols-[1.25rem_1.625rem_minmax(0,1fr)]";
/** With very large text there's no room for columns, so each number gets its own labelled line. */
const STACK = "@max-[13rem]:col-start-3 @max-[13rem]:pl-1 @max-[13rem]:text-left";
const LABEL = "sr-only @max-[13rem]:not-sr-only";

/** The standings for narrow screens: the main numbers in columns, the rest on a second line. */
export function StandingsList({ rows, rank }: { rows: StandingsRow[]; rank: "wins" | "rating" }) {
  const strong = "font-display text-lg leading-6 font-bold text-wood-dark";
  const head = "text-right";
  return (
    <div className="@container">
      <div
        aria-hidden
        className={`${COLS} pb-2 font-display text-[0.6875rem] font-bold tracking-wide text-wood uppercase @max-[13rem]:hidden`}
      >
        <span>#</span>
        <span className="col-span-2">Player</span>
        <span className={head}>Rating</span>
        <span className={head}>Wins</span>
        <span className={head}>Win %</span>
      </div>
      <ol>
        {rows.map(({ stats: s, rating, provisional }, i) => (
          <li
            key={s.player.id}
            className={`${COLS} relative -mx-1 items-start border-t border-dashed border-wood/30 px-1 py-2.5 ${i === 0 ? "bg-wheat/20" : ""}`}
          >
            <span className="font-display leading-6 font-bold text-wood">{i + 1}</span>
            <PlayerHex player={s.player} size={26} />
            <Link
              href={`/players/${s.player.id}`}
              className={`pl-1 text-[0.9375rem] leading-6 wrap-anywhere after:absolute after:inset-0 hover:underline ${i === 0 ? "font-bold" : ""}`}
            >
              {s.player.name}
            </Link>
            <span className={`text-right tabular-nums ${STACK} ${rank === "rating" ? strong : "leading-6"}`}>
              <span className={LABEL}>Rating </span>
              {Math.round(rating)}
              {provisional ? <ProvisionalMark /> : null}
            </span>
            <span className={`text-right tabular-nums ${STACK} ${rank === "wins" ? strong : "leading-6"}`}>
              <span className={LABEL}>Wins </span>
              {s.wins}
            </span>
            <span className={`text-right leading-6 tabular-nums ${STACK}`}>
              <span className={LABEL}>Win rate </span>
              {pct(s.winRate)}
            </span>
            <span className="col-span-4 col-start-3 @max-[13rem]:col-span-1 flex flex-wrap items-center gap-x-3 pl-1 text-xs text-ink-soft tabular-nums">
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
    </div>
  );
}
