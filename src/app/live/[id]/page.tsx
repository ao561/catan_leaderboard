import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { canManageLiveGame, getGames, getLiveGame, getPlayers, getViewer } from "@/lib/data";
import { computeElo, ELO, isProvisional, winChances } from "@/lib/elo";
import { timeAgo } from "@/lib/time";
import { EXPANSIONS } from "@/lib/types";
import { ExpansionBadge, PinIcon, PlayerHex, ResourceStrip } from "@/components/catan";
import { LiveUpdates } from "@/components/live-updates";
import { LiveActions, RemovePlayerButton } from "@/components/live-actions";
import { AddLivePlayer } from "@/components/add-live-player";
import { LiveDot } from "@/components/live-game-card";
import { ShareLink } from "@/components/share-link";
import { WinChances } from "@/components/win-chances";

export async function generateMetadata(props: PageProps<"/live/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const [game, players] = await Promise.all([getLiveGame(id), getPlayers()]);
  if (!game) {
    const notRunning = { title: "This game isn't running", description: "It was cancelled, or the link is wrong." };
    return { ...notRunning, openGraph: { siteName: "Catan Leaderboard", type: "website", ...notRunning } };
  }

  const host = players.find((p) => p.user_id && p.user_id === game.created_by)?.name;
  const names = game.live_game_players.map((lp) => players.find((p) => p.id === lp.player_id)?.name).filter(Boolean);
  const title = host ? `${host}'s game` : "Live game";
  const description = game.finished_game_id
    ? "This game has finished. Tap to see the result."
    : `${[EXPANSIONS[game.expansion], game.location, `${names.length} at the table: ${names.join(", ")}`]
        .filter(Boolean)
        .join(" · ")}. Tap to join with your account.`;
  const ogTitle = game.finished_game_id ? `${title} (finished)` : `Join ${title}`;
  return {
    title,
    description,
    openGraph: { siteName: "Catan Leaderboard", type: "website", title: ogTitle, description },
    twitter: { card: "summary_large_image", title: ogTitle, description },
  };
}

export default async function LiveGamePage(props: PageProps<"/live/[id]">) {
  const { id } = await props.params;
  const [game, players, viewer, allGames] = await Promise.all([getLiveGame(id), getPlayers(), getViewer(), getGames()]);

  if (!game) {
    return (
      <div className="mx-auto max-w-md">
        <section className="panel flex flex-col items-center gap-4 p-8 text-center">
          <ResourceStrip size={34} />
          <h1 className="panel-title text-2xl">This game isn&apos;t running</h1>
          <p className="text-ink-soft">It was cancelled, or the link is wrong.</p>
          <Link href="/" className="btn">
            Back to the leaderboard
          </Link>
        </section>
      </div>
    );
  }
  if (game.finished_game_id) redirect(`/games/${game.finished_game_id}`);

  const byId = new Map(players.map((p) => [p.id, p]));
  const joined = game.live_game_players.map((lp) => byId.get(lp.player_id)).filter((p) => !!p);
  const host = players.find((p) => p.user_id && p.user_id === game.created_by);
  const me = viewer?.player ?? null;
  const inGame = !!me && joined.some((p) => p.id === me.id);
  const canManage = canManageLiveGame(game, viewer);

  const elo = computeElo(allGames, players);
  const ratings = joined.map((p) => elo.rating.get(p.id) ?? ELO.initial);
  const chances = winChances(ratings);
  const winChanceEntries = joined.map((p, i) => ({
    player: p,
    chance: chances[i],
    rating: ratings[i],
    provisional: isProvisional(elo.gamesPlayed.get(p.id) ?? 0),
  }));

  const viewerState = !viewer
    ? "anon"
    : !me
      ? "no-player"
      : inGame
        ? "in-game"
        : joined.length >= 8
          ? "full"
          : "can-join";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <LiveUpdates gameId={game.id} />

      <section className="panel overflow-hidden">
        <div className="flex flex-col items-center gap-3 border-b-4 border-dashed border-wood/20 bg-brick/10 px-6 py-8 text-center">
          <span className="inline-flex items-center gap-2 font-display text-sm font-bold tracking-[0.25em] text-brick">
            <LiveDot /> GAME IN PROGRESS
          </span>
          <h1 className="panel-title text-3xl sm:text-4xl">{host ? `${host.name}'s game` : "Live game"}</h1>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-ink-soft">
            <span>Started {timeAgo(game.started_at)}</span>
            {game.location ? (
              <span className="inline-flex items-center gap-1.5">
                <PinIcon className="h-4 w-4 text-wood" /> {game.location}
              </span>
            ) : null}
            <ExpansionBadge label={EXPANSIONS[game.expansion]} />
          </div>
        </div>

        <div className="space-y-6 p-5 sm:p-8">
          <div>
            <h2 className="panel-title mb-2 text-lg">Invite players</h2>
            <ShareLink path={`/live/${game.id}`} title="Join my Catan game" />
            <p className="mt-2 text-xs text-ink-soft">
              Anyone with an account can join from this link or from Live games on the Games page, or be added below by
              someone in the game.
            </p>
          </div>

          <div>
            <h2 className="panel-title mb-3 text-lg">
              At the table <span className="text-ink-soft">({joined.length}/8)</span>
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {joined.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center gap-3 rounded-xl border-2 border-sand bg-[#fffaf0]/70 p-2.5"
                >
                  <PlayerHex player={p} size={34} />
                  <Link href={`/players/${p.id}`} className="flex-1 font-semibold hover:underline">
                    {p.name}
                    {me?.id === p.id ? <span className="ml-1 text-sm font-normal text-ink-soft">(you)</span> : null}
                  </Link>
                  {canManage && me?.id !== p.id ? <RemovePlayerButton liveId={game.id} player={p} /> : null}
                </li>
              ))}
            </ul>
            {canManage && joined.length < 8 ? (
              <AddLivePlayer
                liveId={game.id}
                candidates={players.filter((p) => p.user_id && !joined.some((q) => q.id === p.id))}
              />
            ) : null}
          </div>

          {winChanceEntries.length >= 2 ? (
            <div className="border-t border-dashed border-wood/30 pt-5">
              <WinChances entries={winChanceEntries} />
            </div>
          ) : null}

          <div className="border-t border-dashed border-wood/30 pt-5">
            <LiveActions
              liveId={game.id}
              viewerState={viewerState}
              canManage={canManage}
              players={players}
              finishInitial={{
                id: null,
                playedOn: game.started_at.slice(0, 10),
                location: game.location ?? "",
                notes: "",
                expansion: game.expansion,
                winnerId: null,
                longestRoadId: null,
                largestArmyId: null,
                rows: joined.map((p) => ({ playerId: p.id, vp: "" })),
              }}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
