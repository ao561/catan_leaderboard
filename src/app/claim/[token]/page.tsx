import type { Metadata } from "next";
import Link from "next/link";
import { getGames, getViewer } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { computeStats } from "@/lib/stats";
import type { Player } from "@/lib/types";
import { PlayerHex } from "@/components/catan";
import { ClaimButton } from "@/components/claim-button";

export const metadata: Metadata = { title: "Claim your player" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ClaimPage(props: PageProps<"/claim/[token]">) {
  const { token } = await props.params;

  let guest: Pick<Player, "id" | "name" | "color"> | null = null;
  if (UUID_RE.test(token)) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("get_claim_preview", { p_token: token });
    guest = (data as Pick<Player, "id" | "name" | "color">[] | null)?.[0] ?? null;
  }

  if (!guest) {
    return (
      <div className="mx-auto max-w-md">
        <section className="panel flex flex-col items-center gap-4 p-8 text-center">
          <h1 className="panel-title text-2xl">This claim link has expired</h1>
          <p className="text-ink-soft">
            It&apos;s already been used, or the player was merged into someone else. Ask whoever sent it for a new
            one.
          </p>
          <Link href="/" className="btn btn-secondary">
            Back to the leaderboard
          </Link>
        </section>
      </div>
    );
  }

  const [viewer, games] = await Promise.all([getViewer(), getGames()]);
  const stats = computeStats([{ ...guest, user_id: null, created_at: "" } as Player], games)[0];
  const next = `/claim/${token}`;

  return (
    <div className="mx-auto max-w-md">
      <section className="panel flex flex-col items-center gap-4 p-8 text-center">
        <p className="font-display text-sm font-bold tracking-[0.25em] text-brick">CLAIM YOUR PLAYER</p>
        <PlayerHex player={guest} size={88} />
        <h1 className="panel-title text-3xl">{guest.name}</h1>
        <p className="text-ink-soft">
          {stats.games} {stats.games === 1 ? "game" : "games"} · {stats.wins} {stats.wins === 1 ? "win" : "wins"}
        </p>

        {!viewer ? (
          <>
            <p className="text-sm text-ink-soft">Is this you? Sign up or log in to link this player to your account.</p>
            <div className="flex gap-3">
              <Link href={`/signup?next=${encodeURIComponent(next)}`} className="btn">
                Sign up
              </Link>
              <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn btn-secondary">
                Log in
              </Link>
            </div>
          </>
        ) : viewer.player ? (
          <>
            <p className="text-sm text-ink-soft">
              You already play as <b>{viewer.player.name}</b>. Claiming will <b>merge</b> {guest.name}&apos;s games
              into your player and remove {guest.name}. This can&apos;t be undone.
            </p>
            <ClaimButton token={token} label={`Merge into ${viewer.player.name}`} />
          </>
        ) : (
          <>
            <p className="text-sm text-ink-soft">
              {guest.name} and all their games will be linked to your account.
            </p>
            <ClaimButton token={token} label={`Yes, I'm ${guest.name}`} />
          </>
        )}
      </section>
    </div>
  );
}
