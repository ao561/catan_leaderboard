import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPlayers, getViewer } from "@/lib/data";
import { ResourceStrip } from "@/components/catan";
import { StartGameForm } from "@/components/start-game-form";

export const metadata: Metadata = { title: "Start a game" };

export default async function StartGamePage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/live/new");
  if (!viewer.player) redirect("/onboarding?next=/live/new");
  const me = viewer.player;
  const candidates = (await getPlayers()).filter((p) => p.user_id && p.id !== me.id);

  return (
    <div className="mx-auto max-w-xl">
      <section className="panel p-6 sm:p-8">
        <ResourceStrip size={30} />
        <h1 className="panel-title mt-4 text-3xl">Start a game</h1>
        <p className="mt-1 mb-6 text-ink-soft">
          Add anyone who&apos;s already signed up, and you&apos;ll get a link for everyone else to join with their own
          accounts. When the game ends, anyone playing enters the final scores.
        </p>
        <StartGameForm me={me} candidates={candidates} />
        <p className="mt-6 border-t border-dashed border-wood/30 pt-4 text-sm text-ink-soft">
          Logging a game you&apos;ve already played?{" "}
          <Link href="/games/new" className="link">
            Record a past game
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
