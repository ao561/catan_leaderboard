import Link from "next/link";
import { getViewer } from "@/lib/data";
import { PlayerHex, SettlementIcon } from "@/components/catan";

export async function Nav() {
  const viewer = await getViewer();

  return (
    <header className="border-b-4 border-wood-dark bg-wood shadow-lg">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 text-parchment">
          <span className="hex flex h-10 w-9 items-center justify-center bg-wheat text-wood-dark">
            <SettlementIcon className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-wider">Catan Leaderboard</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-1 font-display text-sm font-bold tracking-wide text-parchment sm:gap-2">
          <Link href="/" className="rounded-full px-3 py-1.5 hover:bg-wood-dark">
            Leaderboard
          </Link>
          <Link href="/games" className="rounded-full px-3 py-1.5 hover:bg-wood-dark">
            Games
          </Link>
          <Link href="/games/new" className="btn ml-1 !px-4 !py-1.5 text-sm">
            + Record game
          </Link>
          {viewer ? (
            viewer.player ? (
              <Link
                href="/profile"
                className="ml-1 flex items-center gap-2 rounded-full py-1 pr-3 pl-1 hover:bg-wood-dark"
                title="Your profile"
              >
                <PlayerHex player={viewer.player} size={28} />
                <span>{viewer.player.name}</span>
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
