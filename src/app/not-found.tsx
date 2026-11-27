import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md">
      <section className="panel flex flex-col items-center gap-4 p-8 text-center">
        <span className="hex flex h-24 w-20 items-center justify-center bg-ink text-4xl">🥷</span>
        <h1 className="panel-title text-3xl">The robber took this page</h1>
        <p className="text-ink-soft">Whatever you were looking for has been moved to the desert.</p>
        <Link href="/" className="btn">
          Back to the leaderboard
        </Link>
      </section>
    </div>
  );
}
