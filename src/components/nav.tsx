import Link from "next/link";
import { getActiveLiveGames, getViewer } from "@/lib/data";
import { PlayerHex, SettlementIcon } from "@/components/catan";
import { LiveGamesDot } from "@/components/live-games-dot";

const navLink = "inline-flex min-h-11 items-center rounded-full px-2 hover:bg-wood-dark sm:px-3";

export async function Nav() {
  const [viewer, liveGames] = await Promise.all([getViewer(), getActiveLiveGames()]);

  return (
    <header className="border-b-4 border-wood-dark bg-wood pt-[env(safe-area-inset-top)] shadow-lg">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-1 px-3 py-2 sm:gap-3 sm:px-4 sm:py-3">
        <Link
          href="/"
          aria-label="Catan Leaderboard home"
          className="tap flex min-h-11 shrink-0 items-center gap-2.5 text-parchment"
        >
          <span className="hex flex h-10 w-9 items-center justify-center bg-wheat text-wood-dark">
            <SettlementIcon className="h-5 w-5" />
          </span>
          <span className="hidden font-display text-xl font-bold tracking-wider lg:inline">Catan Leaderboard</span>
        </Link>

        <nav
          aria-label="Main"
          className="flex min-w-0 flex-1 flex-wrap items-center font-display text-[0.8125rem] font-bold whitespace-nowrap text-parchment sm:gap-2 sm:text-sm sm:tracking-wide lg:flex-none"
        >
          <Link href="/" className={navLink}>
            Leaderboard
          </Link>
          <Link href="/games" className={navLink}>
            <span className="relative">
              Games
              {/* Remount when the server's count changes so a refresh resyncs it. */}
              <LiveGamesDot key={liveGames.length} initialCount={liveGames.length} />
            </span>
          </Link>
          <Link
            href="/games/new"
            aria-label="New game"
            className="btn ml-auto h-11 w-11 shrink-0 !p-0 text-lg sm:h-auto sm:w-auto sm:!px-4 sm:!py-1.5 sm:text-sm lg:ml-1"
          >
            +<span className="hidden sm:inline">New game</span>
          </Link>
          {viewer ? (
            viewer.player ? (
              <Link
                href="/profile"
                className="ml-1 flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-1 hover:bg-wood-dark lg:pr-3"
                title="Your profile"
              >
                <PlayerHex player={viewer.player} size={28} />
                <span className="sr-only lg:not-sr-only lg:max-w-40 lg:truncate">{viewer.player.name}</span>
                <span className="sr-only">, your profile</span>
              </Link>
            ) : (
              <Link href="/onboarding" className={`${navLink} underline underline-offset-4`}>
                <span className="sm:hidden">Set up</span>
                <span className="hidden sm:inline">Choose your player</span>
              </Link>
            )
          ) : (
            <Link href="/login" className={navLink}>
              Log in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
