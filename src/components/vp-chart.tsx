import type { Game } from "@/lib/types";
import { formatDate } from "@/lib/stats";

const WIN = "#b2442a";
const OTHER = "#2f6bb0";
const OTHER_FILL = "#c9d3d3";

const LINE = 1.75;

type Bar = { id: string; date: string; vp: number; won: boolean };

// The phone size has its own drawing: scaling the wide one down makes its labels unreadable.
const WIDE = { W: 640, H: 200, font: 11, games: 30, slots: 8, pad: { top: 22, right: 8, bottom: 22, left: 28 } };
const PHONE = { W: 300, H: 170, font: 12.5, games: 14, slots: 6, pad: { top: 22, right: 4, bottom: 10, left: 24 } };

/** Victory points per game, oldest → newest. Wins are solid brick, other games are outlined in sea blue, so colour is never the only difference. */
export function VpChart({ playerId, games }: { playerId: string; games: Game[] }) {
  const series: Bar[] = [...games].reverse().map((g) => ({
    id: g.id,
    date: g.played_on,
    vp: g.game_players.find((gp) => gp.player_id === playerId)?.victory_points ?? 0,
    won: g.winner_id === playerId,
  }));

  if (series.length === 0) return null;

  return (
    <figure>
      <div className="mb-2 flex items-center gap-4 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: WIN }} /> Won
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border-2" style={{ borderColor: OTHER, background: OTHER_FILL }} />{" "}
          Didn&apos;t win
        </span>
        {series.length > PHONE.games ? <span className="ml-auto sm:hidden">Last {PHONE.games} games</span> : null}
        {series.length > WIDE.games ? <span className="ml-auto hidden sm:inline">Last {WIDE.games} games</span> : null}
      </div>
      <Bars series={series.slice(-PHONE.games)} size={PHONE} className="sm:hidden" />
      <Bars series={series.slice(-WIDE.games)} size={WIDE} className="hidden sm:block" />
      <figcaption className="sr-only">
        Victory points in each recent game, oldest first. The full list is under Recent games.
      </figcaption>
    </figure>
  );
}

function Bars({ series, size, className }: { series: Bar[]; size: typeof WIDE; className: string }) {
  const { W, H, font, slots, pad } = size;
  const max = Math.max(10, ...series.map((s) => s.vp));
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const slot = innerW / Math.max(series.length, slots);
  const barW = Math.min(22, Math.max(6, slot - 4)) - LINE;
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const ticks = max <= 10 ? [0, 5, 10] : [0, Math.round(max / 2), max];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`h-auto w-full ${className}`}
      role="img"
      aria-label="Victory points per game"
    >
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={pad.left}
            x2={W - pad.right}
            y1={y(t)}
            y2={y(t)}
            stroke="#6e4325"
            strokeOpacity={t === 0 ? 0.5 : 0.12}
            strokeWidth={1}
          />
          <text x={pad.left - 6} y={y(t) + 4} textAnchor="end" fontSize={font} fill="#6b5338">
            {t}
          </text>
        </g>
      ))}
      {series.map((s, i) => {
        const cx = pad.left + slot * i + slot / 2;
        const top = y(s.vp);
        const h = Math.max(0, pad.top + innerH - top);
        const r = Math.min(4, h / 2, barW / 2);
        const x0 = cx - barW / 2;
        const base = pad.top + innerH;
        // Rounded top corners only, anchored to the baseline.
        const d = h
          ? `M${x0},${base} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + barW - r} Q${x0 + barW},${top} ${x0 + barW},${top + r} V${base} Z`
          : "";
        return (
          <g key={s.id} className="group">
            <rect x={cx - slot / 2} y={pad.top} width={slot} height={innerH} fill="transparent">
              <title>{`${formatDate(s.date)}: ${s.vp} VP${s.won ? " (won)" : ""}`}</title>
            </rect>
            {d ? (
              <path
                d={d}
                fill={s.won ? WIN : OTHER_FILL}
                stroke={s.won ? WIN : OTHER}
                strokeWidth={LINE}
                className="pointer-events-none transition-opacity group-hover:opacity-80"
              />
            ) : null}
            {s.won ? (
              <text
                x={cx}
                y={top - 6}
                textAnchor="middle"
                fontSize={font}
                fontWeight="700"
                fill="#3a2714"
                className="pointer-events-none"
              >
                {s.vp}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
