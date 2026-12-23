import { ELO, type PlayerOutcome } from "@/lib/elo";
import type { Player } from "@/lib/types";
import { PlayerHex } from "@/components/catan";

const signed = (x: number) => {
  const r = Math.round(x * 10) / 10;
  return r > 0 ? `+${r.toFixed(1)}` : r < 0 ? `−${Math.abs(r).toFixed(1)}` : "±0.0";
};
const tone = (x: number) => (x > 0.05 ? "text-forest" : x < -0.05 ? "text-brick-dark" : "text-ink-soft");

/** Explains a game's rating changes pair by pair. */
export function RatingBreakdown({
  outcome,
  players,
  order,
}: {
  outcome: PlayerOutcome[];
  players: Map<string, Player>;
  /** Player ids in finishing order. */
  order: string[];
}) {
  const byId = new Map(outcome.map((o) => [o.id, o]));
  const anyProvisional = outcome.some((o) => o.pairs.some((p) => p.k > ELO.kEstablished));

  return (
    <details className="card group mt-6 px-4 py-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-display text-sm font-bold tracking-wide text-wood">
        <span aria-hidden className="inline-block transition group-open:rotate-90">
          ▸
        </span>{" "}
        How the rating changes were worked out
      </summary>
      <div className="mt-1 mb-2 space-y-4 text-sm">
        <p className="text-ink-soft">
          Every pair of players is compared. Finishing ahead counts {Math.round(ELO.alpha * 100)}% and the VP gap{" "}
          {Math.round((1 - ELO.alpha) * 100)}%, measured against what the two ratings predicted. Pairs that don&apos;t
          include the winner count ¾.
          {anyProvisional ? ` Players in their first ${ELO.provisionalGames} games move twice as fast.` : ""}
        </p>
        <ul className="space-y-3">
          {order.map((id) => {
            const o = byId.get(id);
            const p = players.get(id);
            if (!o || !p) return null;
            return (
              <li key={id}>
                <div className="flex items-center gap-2">
                  <PlayerHex player={p} size={26} />
                  <span className="font-semibold">{p.name}</span>
                  <span className={`ml-auto font-display font-bold tabular-nums ${tone(o.delta)}`}>
                    {signed(o.delta)}
                  </span>
                </div>
                <ul className="mt-1 flex flex-wrap gap-1.5 pl-8">
                  {o.pairs.map((pair) => {
                    const opp = players.get(pair.opponentId);
                    const verb = pair.placement === 1 ? "beat" : pair.placement === 0 ? "lost to" : "tied";
                    return (
                      <li
                        key={pair.opponentId}
                        className="rounded-full border border-sand bg-parchment px-2 py-0.5 text-xs"
                        title={`Expected ${Math.round(pair.expected * 100)}% · scored ${Math.round(pair.score * 100)}%${pair.weight < 1 ? " · counts ¾" : ""}`}
                      >
                        {verb} {opp?.name ?? "?"}{" "}
                        <b className={`tabular-nums ${tone(pair.points)}`}>{signed(pair.points)}</b>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </details>
  );
}
