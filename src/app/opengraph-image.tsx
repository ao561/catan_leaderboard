import { ImageResponse } from "next/og";
import { C, loadOgFonts, OG_SIZE, OgFrame, OgHex, TERRAIN } from "@/lib/og";

export const alt = "Catan Leaderboard: who rules the island?";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", gap: 14 }}>
        {TERRAIN.map((fill) => (
          <OgHex key={fill} size={64} fill={fill} ring="#e8d39c" />
        ))}
      </div>
      <div
        style={{ display: "flex", marginTop: 34, fontFamily: "Cinzel", fontSize: 36, letterSpacing: 8, color: C.brick }}
      >
        CATAN LEADERBOARD
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 6,
          fontFamily: "Cinzel",
          fontSize: 96,
          color: C.woodDark,
          lineHeight: 1.05,
        }}
      >
        Who rules the island?
      </div>
      <div style={{ display: "flex", marginTop: 26, fontSize: 36, color: C.inkSoft }}>
        Wins, ratings and live games for our Catan group.
      </div>
    </OgFrame>,
    { ...size, fonts: await loadOgFonts() },
  );
}
