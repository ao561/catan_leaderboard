import Link from "next/link";
import { getActiveLiveGames, getViewer } from "@/lib/data";
import { PlayerHex, SettlementIcon } from "@/components/catan";
import { LiveGamesDot } from "@/components/live-games-dot";

export async function Nav() {
  const [viewer, liveGames] = await Promise.all([getViewer(), getActiveLiveGames()]);

  return (
    <header className="border-b-4 border-wood-dark bg-wood pt-[env(safe-area-inset-top)] shadow-lg">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-parchment">
          <span className="hex flex h-10 w-9 items-center justify-center bg-wheat text-wood-dark">
            <SettlementIcon className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-wider sm:text-xl">Catan Leaderboard</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-0.5 font-display text-sm font-bold tracking-wide text-parchment sm:gap-2">
          <Link href="/" className="rounded-full px-3 py-1.5 hover:bg-wood-dark">
            Leaderboard
          </Link>
          <Link href="/games" className="rounded-full px-3 py-1.5 hover:bg-wood-dark">
            <span className="relative">
              Games
              {/* Remount when the server's count changes so a refresh resyncs it. */}
              <LiveGamesDot key={liveGames.length} initialCount={liveGames.length} />
            </span>
          </Link>
          <Link href="/live/new" className="btn ml-1 !px-4 !py-1.5 text-sm">
            + Start game
          </Link>
          {viewer ? (
            viewer.player ? (
              <Link
                href="/profile"
                className="ml-1 flex items-center gap-2 rounded-full py-1 pr-3 pl-1 hover:bg-wood-dark"
                title="Your profile"
              >
                <PlayerHex player={viewer.player} size={28} />
                <span className="hidden sm:inline">{viewer.player.name}</span>
              </Link>
            ) : (
              <Link href="/onboarding" className="ml-1 rounded-full px-3 py-1.5 text-wheat hover:bg-wood-dark">
                Choose your player
              </Link>
            )
          ) : (
            <Link href="/login" className="ml-1 rounded-full px-3 py-1.5 hover:bg-wood-dark">
              Log in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
