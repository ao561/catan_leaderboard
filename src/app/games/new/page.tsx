import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPlayers, getViewer } from "@/lib/data";
import { GameForm } from "@/components/game-form";

export const metadata: Metadata = { title: "Record a game" };

export default async function NewGamePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/games/new");
  if (!viewer.player) redirect("/onboarding");

  const players = await getPlayers();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-3xl">
      <section className="panel p-5 sm:p-8">
        <h1 className="panel-title text-3xl">Record a game</h1>
        <p className="mt-1 mb-6 text-ink-soft">Who built their way to victory?</p>
        <GameForm
          players={players}
          initial={{
            id: null,
            playedOn: today,
            location: "",
            notes: "",
            expansion: "base",
            winnerId: null,
            longestRoadId: null,
            largestArmyId: null,
            rows: [{ playerId: viewer.player.id, vp: "" }],
          }}
        />
      </section>
    </div>
  );
}
