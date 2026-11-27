"use client";

import { useMemo, useState, useTransition } from "react";
import { createGuestPlayer, finishLiveGame, saveGame, type GameInput } from "@/app/actions";
import { EXPANSIONS, PLAYER_COLORS, COLOR_HEX, type Expansion, type Player, type PlayerColor } from "@/lib/types";
import { CityIcon, KnightIcon, PlayerHex, RoadIcon } from "@/components/catan";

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

export function GameForm({
  players: initialPlayers,
  initial,
  liveGameId,
}: {
  players: Player[];
  initial: GameFormInitial;
  /** When set, this form finishes a live game: the player list is fixed to whoever joined. */
  liveGameId?: string;
}) {
  const live = !!liveGameId;
  const [players, setPlayers] = useState(initialPlayers);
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

  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState<PlayerColor>("blue");
  const [creating, setCreating] = useState(false);

  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const available = players.filter((p) => !rows.some((r) => r.playerId === p.id));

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
    if (!id || rows.length >= 8) return;
    updateRows([...rows, { playerId: id, vp: "" }]);
  }

  async function addGuest() {
    setCreating(true);
    setError(null);
    const res = await createGuestPlayer({ name: newName, color: newColor });
    setCreating(false);
    if (res.error || !res.player) {
      setError(res.error ?? "Could not add player.");
      return;
    }
    setPlayers((ps) => [...ps, res.player!].sort((a, b) => a.name.localeCompare(b.name)));
    addPlayer(res.player.id);
    setNewName("");
    setShowNew(false);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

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
      const res = liveGameId ? await finishLiveGame(liveGameId, input) : await saveGame(input);
      if (res?.error) setError(res.error);
    });
  }

  const toggleBtn = (active: boolean) =>
    `flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
      active ? "border-wood-dark bg-wood text-parchment" : "border-sand bg-[#fffaf0] text-ink-soft/50 hover:text-wood"
    }`;

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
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
      <div>
        <div className="mb-2 flex items-end justify-between">
          <span className="label !mb-0">Players &amp; victory points</span>
          <span className="flex items-center gap-3 text-xs text-ink-soft">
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
                className={`flex flex-wrap items-center gap-3 rounded-xl border-2 p-2.5 transition ${
                  isWinner ? "border-wheat bg-wheat/15" : "border-sand bg-[#fffaf0]/70"
                }`}
              >
                <PlayerHex player={p} size={32} />
                <span className="min-w-24 flex-1 font-semibold">{p.name}</span>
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
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    title="Winner"
                    aria-label={`${p.name} won`}
                    aria-pressed={isWinner}
                    onClick={() => {
                      setWinnerId(row.playerId);
                      setWinnerPicked(true);
                    }}
                    className={`${toggleBtn(isWinner)} ${isWinner ? "!border-[#a47a12] !bg-wheat !text-wood-dark" : ""}`}
                  >
                    <CityIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Longest Road"
                    aria-label={`${p.name} had Longest Road`}
                    aria-pressed={longestRoadId === row.playerId}
                    onClick={() => setLongestRoadId(longestRoadId === row.playerId ? null : row.playerId)}
                    className={toggleBtn(longestRoadId === row.playerId)}
                  >
                    <RoadIcon className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Largest Army"
                    aria-label={`${p.name} had Largest Army`}
                    aria-pressed={largestArmyId === row.playerId}
                    onClick={() => setLargestArmyId(largestArmyId === row.playerId ? null : row.playerId)}
                    className={toggleBtn(largestArmyId === row.playerId)}
                  >
                    <KnightIcon className="h-4 w-4" />
                  </button>
                  {live ? null : (
                    <button
                      type="button"
                      title="Remove"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => updateRows(rows.filter((r) => r.playerId !== row.playerId))}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-xl text-ink-soft/60 hover:bg-brick/10 hover:text-brick"
                    >
                      ×
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {!live && rows.length < 8 ? (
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
            <button type="button" onClick={() => setShowNew((s) => !s)} className="btn btn-secondary !py-2 text-sm">
              {showNew ? "Cancel" : "+ New player"}
            </button>
          </div>
        ) : null}

        {!live && showNew ? (
          <div className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border-2 border-dashed border-sand p-3">
            <div className="flex-1">
              <label className="label" htmlFor="new_name">
                Name
              </label>
              <input
                id="new_name"
                maxLength={30}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="input"
                placeholder="They can claim this player when they sign up"
              />
            </div>
            <div className="flex gap-1">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={newColor === c}
                  onClick={() => setNewColor(c)}
                  className={`hex h-9 w-8 transition ${newColor === c ? "scale-110" : "opacity-60"}`}
                  style={{ background: newColor === c ? "#3a2714" : COLOR_HEX[c].ring }}
                >
                  <span className="hex mx-auto block h-7 w-6" style={{ background: COLOR_HEX[c].fill }} />
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={creating || !newName.trim()}
              onClick={addGuest}
              className="btn !py-2 text-sm"
            >
              {creating ? "Adding…" : "Add"}
            </button>
          </div>
        ) : null}
      </div>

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

      {error ? (
        <p className="rounded-lg border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick-dark">{error}</p>
      ) : null}

      <button type="submit" className="btn w-full sm:w-auto" disabled={pending}>
        {pending ? "Recording…" : live ? "Finish game" : initial.id ? "Save changes" : "Record game"}
      </button>
    </form>
  );
}
