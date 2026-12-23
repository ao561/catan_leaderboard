import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canEditGame, getGame, getPlayers, getViewer } from "@/lib/data";
import { standings } from "@/lib/stats";
import { GameForm } from "@/components/game-form";
import { DeleteGameButton } from "@/components/delete-game-button";

export const metadata: Metadata = { title: "Edit game" };

export default async function EditGamePage(props: PageProps<"/games/[id]/edit">) {
  const { id } = await props.params;
  const [viewer, game, players] = await Promise.all([getViewer(), getGame(id), getPlayers()]);
  if (!game) notFound();
  if (!viewer) redirect(`/login?next=/games/${id}/edit`);
  if (!canEditGame(game, viewer)) redirect(`/games/${id}`);

  return (
    <div className="mx-auto max-w-3xl">
      <section className="panel p-5 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h1 className="panel-title text-3xl">Edit game</h1>
          <Link href={`/games/${id}`} className="link tap text-sm">
            Cancel
          </Link>
        </div>
        <GameForm
          mode="edit"
          players={players}
          initial={{
            id: game.id,
            playedOn: game.played_on,
            location: game.location ?? "",
            notes: game.notes ?? "",
            expansion: game.expansion,
            winnerId: game.winner_id,
            longestRoadId: game.longest_road_id,
            largestArmyId: game.largest_army_id,
            rows: standings(game).map((gp) => ({ playerId: gp.player_id, vp: String(gp.victory_points) })),
          }}
        />
        <div className="mt-8 border-t border-dashed border-wood/30 pt-6">
          <DeleteGameButton gameId={game.id} />
        </div>
      </section>
    </div>
  );
}
