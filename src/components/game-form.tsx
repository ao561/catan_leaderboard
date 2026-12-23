"use client";

import { useMemo, useState, useTransition } from "react";
import { finishLiveGame, saveGame, startLiveGame, type GameInput } from "@/app/actions";
import { EXPANSIONS, type Expansion, type Player } from "@/lib/types";
import { CityIcon, KnightIcon, PlayerHex, RoadIcon } from "@/components/catan";
import { AddPlayerSelect, PickedPlayer } from "@/components/player-picker";
import { Notice } from "@/components/notice";

type Row = { playerId: string; vp: string };

export type GameFormInitial = {
  id: string | null;
  playedOn: string;
  location: string;
  notes: string;
  expansion: Expansion;
  winnerId: string | null;
  longestRoadId: string | null;
  largestArmyId: string | null;
  rows: Row[];
};

/** "live" starts a lobby (results later); "past" records results now. */
export type NewGameKind = "live" | "past";

type Props = {
  players: Player[];
  initial: GameFormInitial;
} & (
  | {
      /** New game: choose between starting a live game and recording one that's already been played. */
      mode: "new";
      me: Player;
      startAs?: NewGameKind;
    }
  | { mode: "edit" }
  | {
      /** Finish a live game: the player list is fixed to whoever joined. */
      mode: "finish";
      liveGameId: string;
    }
);

const MAX_PLAYERS = 8;

export function GameForm(props: Props) {
  const { players, initial, mode } = props;
  const me = mode === "new" ? props.me : null;

  const [kind, setKind] = useState<NewGameKind>(mode === "new" ? (props.startAs ?? "live") : "past");
  const [rows, setRows] = useState<Row[]>(initial.rows);
  const [playedOn, setPlayedOn] = useState(initial.playedOn);
  const [location, setLocation] = useState(initial.location);
  const [notes, setNotes] = useState(initial.notes);
  const [expansion, setExpansion] = useState<Expansion>(initial.expansion);
  const [winnerId, setWinnerId] = useState<string | null>(initial.winnerId);
  const [winnerPicked, setWinnerPicked] = useState(initial.winnerId !== null);
  const [longestRoadId, setLongestRoadId] = useState(initial.longestRoadId);
  const [largestArmyId, setLargestArmyId] = useState(initial.largestArmyId);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const live = kind === "live"; // starting a live game: just pick who's playing
  const fixedPlayers = mode === "finish";
  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const available = players.filter((p) => !rows.some((r) => r.playerId === p.id));
  // Only players with accounts can be in a live game.
  const liveOptions = available.filter((p) => p.user_id);

  function switchKind(next: NewGameKind) {
    setError(null);
    setKind(next);
    // The person starting a live game is always at the table.
    if (next === "live" && me && !rows.some((r) => r.playerId === me.id)) {
      updateRows([{ playerId: me.id, vp: "" }, ...rows]);
    }
  }

  function autoWinner(next: Row[]) {
    if (winnerPicked) return;
    let best: Row | null = null;
    for (const r of next) {
      if (r.vp === "") continue;
      if (!best || Number(r.vp) > Number(best.vp)) best = r;
    }
    setWinnerId(best?.playerId ?? null);
  }

  function updateRows(next: Row[]) {
    setRows(next);
    const ids = new Set(next.map((r) => r.playerId));
    if (winnerId && !ids.has(winnerId)) {
      setWinnerId(null);
      setWinnerPicked(false);
    }
    if (longestRoadId && !ids.has(longestRoadId)) setLongestRoadId(null);
    if (largestArmyId && !ids.has(largestArmyId)) setLargestArmyId(null);
    autoWinner(next);
  }

  function addPlayer(id: string) {
    if (!id || rows.length >= MAX_PLAYERS) return;
    updateRows([...rows, { playerId: id, vp: "" }]);
  }

  function removePlayer(id: string) {
    updateRows(rows.filter((r) => r.playerId !== id));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (live) {
      const noAccount = rows.map((r) => byId.get(r.playerId)).filter((p) => p && !p.user_id);
      if (noAccount.length) {
        return setError(`${noAccount.map((p) => p!.name).join(", ")} can't be in a live game without an account.`);
      }
      startTransition(async () => {
        const res = await startLiveGame({
          expansion,
          location,
          playerIds: rows.map((r) => r.playerId).filter((id) => id !== me?.id),
        });
        if (res?.error) setError(res.error);
      });
      return;
    }

    if (rows.length < 2) return setError("Add at least 2 players.");
    if (rows.some((r) => r.vp === "")) return setError("Enter victory points for every player.");
    if (!winnerId) return setError("Tap the city next to the winner.");
    const winnerVp = Number(rows.find((r) => r.playerId === winnerId)?.vp);
    if (rows.some((r) => Number(r.vp) > winnerVp)) {
      return setError("The winner must have the most victory points.");
    }

    const input: GameInput = {
      id: initial.id,
      playedOn,
      location,
      notes,
      expansion,
      winnerId,
      longestRoadId,
      largestArmyId,
      players: rows.map((r) => ({ playerId: r.playerId, victoryPoints: Number(r.vp) })),
    };
    startTransition(async () => {
      const res = mode === "finish" ? await finishLiveGame(props.liveGameId, input) : await saveGame(input);
      if (res?.error) setError(res.error);
    });
  }

  const toggleBtn = (active: boolean) =>
    `flex h-11 w-11 items-center justify-center rounded-full border-2 transition ${
      active ? "border-wood-dark bg-wood text-parchment" : "border-edge bg-cream text-ink-soft hover:text-wood"
    }`;

  const submitLabel = pending
    ? live
      ? "Setting up the board…"
      : "Saving…"
    : live
      ? "Start game"
      : mode === "finish"
        ? "Finish game"
        : mode === "edit"
          ? "Save changes"
          : "Save game";

  return (
    <form onSubmit={submit} className="space-y-6">
      {mode === "new" ? (
        <div
          role="group"
          aria-label="When was this game played?"
          className="inline-flex flex-wrap rounded-3xl border-2 border-edge bg-cream/70 p-0.5"
        >
          {(
            [
              ["live", "Playing now"],
              ["past", "Already played"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => switchKind(k)}
              className={`min-h-11 rounded-full px-4 py-1.5 font-display text-sm font-bold tracking-wide transition ${
                kind === k ? "bg-wood text-parchment shadow" : "text-wood hover:bg-sand/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <div className={`grid grid-cols-1 gap-4 ${live ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
        {live ? null : (
          <div>
            <label className="label" htmlFor="played_on">
              Date
            </label>
            <input
              id="played_on"
              type="date"
              required
              value={playedOn}
              onChange={(e) => setPlayedOn(e.target.value)}
              className="input"
            />
          </div>
        )}
        <div>
          <label className="label" htmlFor="expansion">
            Expansion
          </label>
          <select
            id="expansion"
            value={expansion}
            onChange={(e) => setExpansion(e.target.value as Expansion)}
            className="input"
          >
            {(Object.keys(EXPANSIONS) as Expansion[]).map((k) => (
              <option key={k} value={k}>
                {EXPANSIONS[k]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="location">
            Location
          </label>
          <input
            id="location"
            maxLength={80}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Sam's flat"
            className="input"
          />
        </div>
      </div>

      {/* Players */}
      {live ? (
        <div>
          <span className="label">Who&apos;s playing?</span>
          <ul className="space-y-2">
            {rows.map((row) => {
              const p = byId.get(row.playerId);
              if (!p) return null;
              const isMe = p.id === me?.id;
              return (
                <PickedPlayer
                  key={row.playerId}
                  player={p}
                  note={isMe ? "(you)" : p.user_id ? undefined : "(no account)"}
                  onRemove={isMe ? undefined : () => removePlayer(p.id)}
                />
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {rows.length < MAX_PLAYERS ? <AddPlayerSelect options={liveOptions} onAdd={addPlayer} /> : null}
            <span className="text-sm text-ink-soft">Optional. Anyone else can join from the link you&apos;ll get.</span>
          </div>
        </div>
      ) : (
        <div>
          <div className="mb-2 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <span className="label !mb-0">Players &amp; victory points</span>
            <span className="flex flex-wrap items-center gap-x-3 text-xs text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <CityIcon className="h-3.5 w-3.5" /> winner
              </span>
              <span className="inline-flex items-center gap-1">
                <RoadIcon className="h-3.5 w-3.5" /> longest road
              </span>
              <span className="inline-flex items-center gap-1">
                <KnightIcon className="h-3.5 w-3.5" /> largest army
              </span>
            </span>
          </div>

          <ul className="space-y-2">
            {rows.map((row, i) => {
              const p = byId.get(row.playerId);
              if (!p) return null;
              const isWinner = winnerId === row.playerId;
              return (
                <li
                  key={row.playerId}
                  className={`flex flex-wrap items-center gap-3 p-2.5 transition ${
                    isWinner ? "rounded-xl border-2 border-wheat bg-wheat/15" : "card"
                  }`}
                >
                  <PlayerHex player={p} size={32} />
                  <span className="min-w-24 flex-1 font-semibold wrap-anywhere">
                    {p.name}
                    {p.id === me?.id ? <span className="ml-1 text-sm font-normal text-ink-soft">(you)</span> : null}
                  </span>
                  <label className="flex items-center gap-2 text-sm text-ink-soft">
                    VP
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={30}
                      value={row.vp}
                      onChange={(e) => {
                        const next = [...rows];
                        next[i] = { ...row, vp: e.target.value };
                        updateRows(next);
                      }}
                      className="input !w-20 text-center font-display text-lg font-bold"
                      aria-label={`${p.name} victory points`}
                    />
                  </label>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      title="Winner"
                      aria-label={`${p.name} won`}
                      aria-pressed={isWinner}
                      onClick={() => {
                        setWinnerId(row.playerId);
                        setWinnerPicked(true);
                      }}
                      className={`${toggleBtn(isWinner)} ${isWinner ? "!border-wood-dark !bg-wheat !text-wood-dark" : ""}`}
                    >
                      <CityIcon className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      title="Longest Road"
                      aria-label={`${p.name} had Longest Road`}
                      aria-pressed={longestRoadId === row.playerId}
                      onClick={() => setLongestRoadId(longestRoadId === row.playerId ? null : row.playerId)}
                      className={toggleBtn(longestRoadId === row.playerId)}
                    >
                      <RoadIcon className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      title="Largest Army"
                      aria-label={`${p.name} had Largest Army`}
                      aria-pressed={largestArmyId === row.playerId}
                      onClick={() => setLargestArmyId(largestArmyId === row.playerId ? null : row.playerId)}
                      className={toggleBtn(largestArmyId === row.playerId)}
                    >
                      <KnightIcon className="h-5 w-5" />
                    </button>
                    {fixedPlayers ? null : (
                      <button
                        type="button"
                        title="Remove"
                        aria-label={`Remove ${p.name}`}
                        onClick={() => removePlayer(row.playerId)}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl text-ink-soft hover:bg-brick/10 hover:text-brick-dark"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {!fixedPlayers && rows.length < MAX_PLAYERS ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {available.length > 0 ? (
                <select
                  value=""
                  onChange={(e) => addPlayer(e.target.value)}
                  className="input !w-auto"
                  aria-label="Add a player"
                >
                  <option value="">+ Add a player…</option>
                  {available.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                      {p.user_id ? "" : " (guest)"}
                    </option>
                  ))}
                </select>
              ) : null}
              <span className="text-sm text-ink-soft">
                Not listed? They need to <b>sign up</b> first, then they&apos;ll appear here.
              </span>
            </div>
          ) : null}
        </div>
      )}

      {live ? null : (
        <div>
          <label className="label" htmlFor="notes">
            Notes
          </label>
          <textarea
            id="notes"
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Robbed six turns in a row. Never forget."
            className="input"
          />
        </div>
      )}

      <Notice>{error}</Notice>

      <button type="submit" className="btn w-full sm:w-auto" disabled={pending}>
        {submitLabel}
      </button>
    </form>
  );
}
