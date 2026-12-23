import Link from "next/link";
import { EXPANSIONS, type Game, type Player } from "@/lib/types";
import { formatDate, standings } from "@/lib/stats";
import {
  CalendarIcon,
  CameraIcon,
  CityIcon,
  ExpansionBadge,
  KnightIcon,
  PinIcon,
  PlayerHex,
  RoadIcon,
} from "@/components/catan";

export function GameCard({ game, players }: { game: Game; players: Player[] }) {
  const byId = new Map(players.map((p) => [p.id, p]));
  const winner = byId.get(game.winner_id);

  return (
    <Link
      href={`/games/${game.id}`}
      className="card block p-4 transition hover:border-wheat hover:shadow-md motion-safe:hover:-translate-y-0.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <CalendarIcon className="h-4 w-4 text-wood" />
          {formatDate(game.played_on)}
          {game.location ? (
            <>
              <span aria-hidden className="mx-1 text-edge">
                •
              </span>
              <PinIcon className="h-4 w-4 text-wood" />
              {game.location}
            </>
          ) : null}
        </span>
        <span className="flex items-center gap-2">
          {game.photo_path ? <CameraIcon className="h-4 w-4 text-wood" title="Has a board photo" /> : null}
          <ExpansionBadge label={EXPANSIONS[game.expansion]} />
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <CityIcon className="h-5 w-5 shrink-0 text-gold" title="Winner" />
        <span className="min-w-0 wrap-anywhere text-ink-soft">
          <span className="font-display text-lg font-bold text-wood-dark">{winner?.name ?? "Unknown"}</span> won
        </span>
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {standings(game).map((gp) => {
          const p = byId.get(gp.player_id);
          if (!p) return null;
          return (
            <li key={gp.player_id} className="flex max-w-full items-center gap-1.5 text-sm">
              <PlayerHex player={p} size={26} />
              <span className={`min-w-0 wrap-anywhere ${gp.player_id === game.winner_id ? "font-bold" : ""}`}>
                {p.name}
              </span>
              <span className="font-display font-bold text-wood">{gp.victory_points}</span>
              {game.longest_road_id === gp.player_id ? (
                <RoadIcon className="h-3.5 w-3.5 text-brick" title="Longest Road" />
              ) : null}
              {game.largest_army_id === gp.player_id ? (
                <KnightIcon className="h-3.5 w-3.5 text-ore" title="Largest Army" />
              ) : null}
            </li>
          );
        })}
      </ul>
    </Link>
  );
}
