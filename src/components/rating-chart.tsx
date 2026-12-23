import { ELO_START, formatDelta, type RatingPoint } from "@/lib/elo";
import { formatDate } from "@/lib/stats";

const LINE = "#b2442a";

// The phone size has its own drawing: scaling the wide one down makes its labels unreadable.
const WIDE = { W: 640, H: 200, font: 11, pad: { top: 18, right: 44, bottom: 22, left: 40 } };
const PHONE = { W: 300, H: 180, font: 12.5, pad: { top: 14, right: 40, bottom: 12, left: 36 } };

/** Elo rating after each game, starting from the 1000 baseline. */
export function RatingChart({ history }: { history: RatingPoint[] }) {
  if (history.length === 0) return null;
  const last = history[history.length - 1];

  return (
    <figure>
      <Line history={history} size={PHONE} className="sm:hidden" />
      <Line history={history} size={WIDE} className="hidden sm:block" />
      <figcaption className="sr-only">
        Rating after each of {history.length} games, starting at {ELO_START}; now {Math.round(last.rating)}.
      </figcaption>
    </figure>
  );
}

function Line({ history, size, className }: { history: RatingPoint[]; size: typeof WIDE; className: string }) {
  const { W, H, font, pad } = size;
  const points = [{ gameId: "start", date: "", rating: ELO_START, delta: 0 }, ...history];
  const values = points.map((p) => p.rating);
  const lo = Math.floor((Math.min(...values) - 10) / 10) * 10;
  const hi = Math.ceil((Math.max(...values) + 10) / 10) * 10;

  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const x = (i: number) => pad.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - ((v - lo) / (hi - lo)) * innerH;
  // Drop the top or bottom label if it would collide with the starting-rating one.
  const ticks = [lo, ELO_START, hi].filter(
    (t) => t === ELO_START || Math.abs(y(t) - y(ELO_START)) >= font * 1.4,
  );
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.rating).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  const slot = innerW / Math.max(points.length - 1, 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`h-auto w-full ${className}`} role="img" aria-label="Rating over time">
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={pad.left}
            x2={W - pad.right}
            y1={y(t)}
            y2={y(t)}
            stroke="#6e4325"
            strokeOpacity={t === ELO_START ? 0.45 : 0.12}
            strokeDasharray={t === ELO_START ? "4 4" : undefined}
          />
          <text x={pad.left - 6} y={y(t) + 4} textAnchor="end" fontSize={font} fill="#6b5338">
            {t}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke={LINE} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={p.gameId} className="group">
          <rect x={x(i) - slot / 2} y={pad.top} width={slot} height={innerH} fill="transparent">
            <title>
              {p.gameId === "start"
                ? `Starting rating: ${ELO_START}`
                : `${formatDate(p.date)}: ${Math.round(p.rating)} (${formatDelta(p.delta)})`}
            </title>
          </rect>
          {/* With many games the dots would merge into a blob, so only the latest is drawn. */}
          {slot >= 10 || i === points.length - 1 ? (
            <circle
              cx={x(i)}
              cy={y(p.rating)}
              r={4}
              fill={LINE}
              stroke="#f6ebcf"
              strokeWidth={2}
              className="pointer-events-none transition-[r] group-hover:[r:6]"
            />
          ) : null}
        </g>
      ))}
      <text x={x(points.length - 1) + 8} y={y(last.rating) + 4} fontSize={font + 1} fontWeight="700" fill="#3a2714">
        {Math.round(last.rating)}
      </text>
    </svg>
  );
}
