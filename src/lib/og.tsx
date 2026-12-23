import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { initials } from "@/lib/initials";
import { COLOR_HEX, type PlayerColor } from "@/lib/types";

/** Shared pieces for link-preview images (rendered by next/og, which only supports inline styles + flexbox). */
export const OG_SIZE = { width: 1200, height: 630 };

export const C = {
  seaTop: "#2a6d9c",
  seaBottom: "#123c5e",
  parchment: "#f6ebcf",
  wood: "#6e4325",
  woodDark: "#46290f",
  ink: "#3a2714",
  inkSoft: "#6b5338",
  brick: "#b2442a",
  wheat: "#e2ae35",
  sand: "#dcc48e",
};

export async function loadOgFonts() {
  const [cinzel, lora] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Cinzel-Bold.ttf")),
    readFile(join(process.cwd(), "assets/fonts/Lora-Regular.ttf")),
  ]);
  return [
    { name: "Cinzel", data: cinzel, weight: 700 as const, style: "normal" as const },
    { name: "Lora", data: lora, weight: 400 as const, style: "normal" as const },
  ];
}

const HEX = "50,0 100,28.75 100,86.25 50,115 0,86.25 0,28.75";

/** A hexagon tile, optionally with a letter on it. */
export function OgHex({
  size,
  fill,
  ring,
  letter,
  letterColor = "#fff8ec",
}: {
  size: number;
  fill: string;
  ring?: string;
  letter?: string;
  letterColor?: string;
}) {
  const h = size * 1.15;
  return (
    <div style={{ display: "flex", position: "relative", width: size, height: h }}>
      <svg width={size} height={h} viewBox="0 0 100 115" style={{ position: "absolute", top: 0, left: 0 }}>
        <polygon points={HEX} fill={ring ?? fill} />
        <polygon points={HEX} fill={fill} transform="translate(7 8) scale(0.86)" />
      </svg>
      {letter ? (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: size,
            height: h,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Cinzel",
            fontSize: size * 0.4,
            color: letterColor,
          }}
        >
          {letter}
        </div>
      ) : null}
    </div>
  );
}

export function OgPlayerHex({ name, color, size = 64 }: { name: string; color: PlayerColor; size?: number }) {
  const c = COLOR_HEX[color] ?? COLOR_HEX.red;
  return <OgHex size={size} fill={c.fill} ring={c.ring} letter={initials(name)} letterColor={c.text} />;
}

/** Sea background with a parchment card in a wooden frame. */
export function OgFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundImage: `linear-gradient(180deg, ${C.seaTop} 0%, ${C.seaBottom} 100%)`,
        fontFamily: "Lora",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 1100,
          height: 540,
          padding: "40px 56px",
          backgroundColor: C.parchment,
          border: `14px solid ${C.wood}`,
          borderRadius: 32,
          boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
        }}
      >
        {children}
      </div>
    </div>
  );
}

export const TERRAIN = ["#2f6b3a", "#b2442a", "#8dbf4c", "#e2ae35", "#6f7782"];

export function short(name: string, max = 12) {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}
