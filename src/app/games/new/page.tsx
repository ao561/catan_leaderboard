import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getPlayers, getViewer } from "@/lib/data";
import { ResourceStrip } from "@/components/catan";
import { GameForm } from "@/components/game-form";

export const metadata: Metadata = { title: "New game" };

export default async function NewGamePage(props: PageProps<"/games/new">) {
  const sp = await props.searchParams;
  const startAs = sp.mode === "past" ? "past" : "live";
  const viewer = await getViewer();
  if (!viewer)
    redirect(`/login?next=${encodeURIComponent(startAs === "past" ? "/games/new?mode=past" : "/games/new")}`);
  if (!viewer.player) redirect("/onboarding?next=/games/new");

  const players = await getPlayers();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto max-w-3xl">
      <section className="panel p-5 sm:p-8">
        <ResourceStrip size={30} />
        <h1 className="panel-title mt-4 text-3xl">New game</h1>
        <p className="mt-1 mb-6 text-ink-soft">
          Playing now? Start a live game and share the link with the table. Already played? Enter the results.
        </p>
        <GameForm
          mode="new"
          me={viewer.player}
          startAs={startAs}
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
