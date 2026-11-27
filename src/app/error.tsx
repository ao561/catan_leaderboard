"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md">
      <section className="panel flex flex-col items-center gap-4 p-8 text-center">
        <span className="text-5xl">🎲</span>
        <h1 className="panel-title text-2xl">You rolled a 7</h1>
        <p className="text-ink-soft">Something went wrong: {error.message}</p>
        <button onClick={reset} className="btn">
          Roll again
        </button>
      </section>
    </div>
  );
}
