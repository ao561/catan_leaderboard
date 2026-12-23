import Link from "next/link";
import { initials } from "@/lib/initials";
import { COLOR_HEX, type Player } from "@/lib/types";

export function PlayerHex({ player, size = 36 }: { player: Pick<Player, "name" | "color">; size?: number }) {
  const c = COLOR_HEX[player.color] ?? COLOR_HEX.red;
  return (
    <span
      aria-hidden
      className="hex inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size * 1.12, background: c.ring }}
    >
      <span
        className="hex flex items-center justify-center font-display leading-none font-bold"
        style={{
          width: size - 4,
          height: (size - 4) * 1.12,
          background: c.fill,
          color: c.text,
          fontSize: size * 0.4,
        }}
      >
        {initials(player.name)}
      </span>
    </span>
  );
}

export function PlayerChip({ player, size = 28, bold }: { player: Player; size?: number; bold?: boolean }) {
  return (
    <Link href={`/players/${player.id}`} className="group tap inline-flex items-center gap-2">
      <PlayerHex player={player} size={size} />
      <span className={`${bold ? "font-bold" : ""} group-hover:underline underline-offset-2`}>{player.name}</span>
    </Link>
  );
}

/** A number token. `hot` renders it red, like the 6 and 8. */
export function NumberToken({
  value,
  label,
  hot,
  onSea,
}: {
  value: string | number;
  label: string;
  hot?: boolean;
  /** For tokens straight on the sea background instead of on a panel. */
  onSea?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="token h-16 w-16 text-[1.35rem] sm:h-19 sm:w-19 sm:text-[1.6rem]">
        <span className={hot ? "text-brick-dark" : "text-ink"}>{value}</span>
      </div>
      <span
        className={`text-center font-display text-[0.6875rem] leading-tight font-bold tracking-wide uppercase sm:tracking-wider ${onSea ? "text-parchment" : "text-wood"}`}
      >
        {label}
      </span>
    </div>
  );
}

const TILES = [
  { fill: "#2f6b3a", emoji: "🌲", name: "Forest" },
  { fill: "#b2442a", emoji: "🧱", name: "Hills" },
  { fill: "#8dbf4c", emoji: "🐑", name: "Pasture" },
  { fill: "#e2ae35", emoji: "🌾", name: "Fields" },
  { fill: "#6f7782", emoji: "⛰️", name: "Mountains" },
];

/** One terrain tile. */
export function HexTile({ emoji, fill, size }: { emoji: string; fill: string; size: number }) {
  return (
    <span
      aria-hidden
      className="hex flex items-center justify-center"
      style={{ width: size, height: size * 1.12, background: "#e8d39c" }}
    >
      <span
        className="hex flex items-center justify-center"
        style={{ width: size - 5, height: (size - 5) * 1.12, background: fill, fontSize: size * 0.42 }}
      >
        {emoji}
      </span>
    </span>
  );
}

/** Marks a rating that's still settling. Pair with ProvisionalNote. */
export function ProvisionalMark() {
  return (
    <span className="font-sans text-sm font-normal text-ink-soft" title="Provisional rating">
      ?<span className="sr-only"> provisional</span>
    </span>
  );
}

export function ProvisionalNote() {
  return (
    <p className="mt-2 border-t border-dashed border-wood/30 pt-2 text-xs text-ink-soft">
      ? Provisional rating: fewer than 10 games, so still settling.
    </p>
  );
}

export function ResourceStrip({ size = 44 }: { size?: number }) {
  return (
    <div aria-hidden className="flex items-center gap-1">
      {TILES.map((t) => (
        <HexTile key={t.name} emoji={t.emoji} fill={t.fill} size={size} />
      ))}
    </div>
  );
}

type IconProps = { className?: string; title?: string };

function Svg({ children, className, title }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className ?? "h-4 w-4"}
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** A city: a winner's mark. */
export function CityIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M2 21V11l5-4 5 4v1h10v9H2Zm3-2h3v-3H5v3Zm9 0h3v-3h-3v3Zm4 0h2v-3h-2v3ZM7 4l2-2 2 2v2.5L9 5 7 6.5V4Z" />
    </Svg>
  );
}

export function SettlementIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M4 21V10l8-7 8 7v11h-6v-6h-4v6H4Z" />
    </Svg>
  );
}

export function RoadIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 17.5 17.5 3 21 6.5 6.5 21 3 17.5Z" />
    </Svg>
  );
}

export function KnightIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3Zm-1 5h2v4h3v2h-3v5h-2v-5H8v-2h3V7Z" />
    </Svg>
  );
}

export function CameraIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9Zm3 4.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
    </Svg>
  );
}

export function PinIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
    </Svg>
  );
}

export function CalendarIcon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7Zm-2 8h14v10H5V10Z" />
    </Svg>
  );
}

export function EmptyBoard({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <ResourceStrip size={38} />
      <p className="section-title">{title}</p>
      {children ? <div className="max-w-md text-ink-soft">{children}</div> : null}
    </div>
  );
}

export function ExpansionBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-sand bg-parchment-dark/60 px-2.5 py-0.5 text-xs font-semibold text-wood">
      {label}
    </span>
  );
}
