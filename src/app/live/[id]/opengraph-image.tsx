import { ImageResponse } from "next/og";
import { C, loadOgFonts, OG_SIZE, OgFrame, OgPlayerHex, short } from "@/lib/og";
import { createPublicClient } from "@/lib/supabase/public";
import { EXPANSIONS, type Expansion, type PlayerColor } from "@/lib/types";

export const alt = "Join this Catan game";
export const size = OG_SIZE;
export const contentType = "image/png";
// Who's joined changes by the minute, so never serve a cached image.
export const dynamic = "force-dynamic";

type Row = {
  expansion: Expansion;
  location: string | null;
  created_by: string | null;
  finished_game_id: string | null;
  live_game_players: { player_id: string; joined_at: string }[];
};
type P = { id: string; name: string; color: PlayerColor; user_id: string | null };

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fonts = await loadOgFonts();
  const supabase = createPublicClient();

  let game: Row | null = null;
  let players: P[] = [];
  let winner: string | null = null;
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    const [g, p] = await Promise.all([
      supabase.from("live_games").select("*, live_game_players(player_id, joined_at)").eq("id", id).maybeSingle<Row>(),
      supabase.from("players").select("id, name, color, user_id"),
    ]);
    game = g.data;
    players = (p.data ?? []) as P[];
    if (game?.finished_game_id) {
      const { data } = await supabase.from("games").select("winner_id").eq("id", game.finished_game_id).maybeSingle();
      winner = players.find((x) => x.id === data?.winner_id)?.name ?? null;
    }
  }

  if (!game) {
    return new ImageResponse(
      <OgFrame>
        <div style={{ display: "flex", fontFamily: "Cinzel", fontSize: 32, letterSpacing: 6, color: C.brick }}>
          CATAN LEADERBOARD
        </div>
        <div style={{ display: "flex", marginTop: 20, fontFamily: "Cinzel", fontSize: 80, color: C.woodDark }}>
          This game isn&apos;t running
        </div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 36, color: C.inkSoft }}>
          It was cancelled, or the link is wrong.
        </div>
      </OgFrame>,
      { ...size, fonts },
    );
  }

  const byId = new Map(players.map((p) => [p.id, p]));
  const host = players.find((p) => p.user_id && p.user_id === game.created_by);
  const joined = [...game.live_game_players]
    .sort((a, b) => a.joined_at.localeCompare(b.joined_at))
    .map((lp) => byId.get(lp.player_id))
    .filter((p): p is P => !!p);
  const shown = joined.slice(0, 6);
  const finished = !!game.finished_game_id;
  const details = [EXPANSIONS[game.expansion], game.location].filter(Boolean).join("  ·  ");

  return new ImageResponse(
    <OgFrame>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            display: "flex",
            width: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: finished ? C.inkSoft : C.brick,
          }}
        />
        <div
          style={{
            display: "flex",
            fontFamily: "Cinzel",
            fontSize: 30,
            letterSpacing: 6,
            color: finished ? C.inkSoft : C.brick,
          }}
        >
          {finished ? "GAME FINISHED" : "GAME IN PROGRESS"}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          marginTop: 14,
          fontFamily: "Cinzel",
          fontSize: 76,
          color: C.woodDark,
          lineHeight: 1.05,
        }}
      >
        {finished && winner ? `${short(winner, 16)} won` : host ? `${short(host.name, 16)}'s game` : "Live game"}
      </div>
      <div style={{ display: "flex", marginTop: 8, fontSize: 34, color: C.inkSoft }}>{details}</div>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 24, marginTop: 24 }}>
        {shown.map((p) => (
          <div key={p.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
            <OgPlayerHex name={p.name} color={p.color} size={60} />
            <div style={{ display: "flex", fontSize: 24, color: C.ink }}>{short(p.name, 10)}</div>
          </div>
        ))}
        {joined.length > shown.length ? (
          <div style={{ display: "flex", fontSize: 32, color: C.inkSoft, marginBottom: 40 }}>
            +{joined.length - shown.length}
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", alignItems: "center", marginTop: "auto", gap: 24 }}>
        <div
          style={{
            display: "flex",
            padding: "12px 32px",
            borderRadius: 999,
            backgroundColor: C.brick,
            border: "4px solid #8a3220",
            fontFamily: "Cinzel",
            fontSize: 34,
            color: "#fff6e6",
          }}
        >
          {finished ? "See the result" : "Tap to join"}
        </div>
        {!finished ? (
          <div style={{ display: "flex", fontSize: 30, color: C.inkSoft }}>{joined.length} of 8 seats taken</div>
        ) : null}
      </div>
    </OgFrame>,
    { ...size, fonts },
  );
}
