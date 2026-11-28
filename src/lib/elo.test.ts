import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { Game } from "./types.ts";
import { computeElo, ELO, expectedScore, InvalidMatchError, rateMatch, winChances, type MatchPlayer } from "./elo.ts";

const P = (id: string, elo: number, vp: number, isWinner = false, k?: number): MatchPlayer => ({ id, elo, vp, isWinner, k });
const deltas = (players: MatchPlayer[], options = {}) =>
  Object.fromEntries(rateMatch(players, options).map((o) => [o.id, o.delta]));
const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≉ ${b}`);

// Small deterministic PRNG so the property tests are reproducible.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function randomMatch(rand: () => number, mixedK: boolean): MatchPlayer[] {
  const n = 3 + Math.floor(rand() * 4); // 3–6 players
  const players = Array.from({ length: n }, (_, i) =>
    P(`p${i}`, 700 + rand() * 600, Math.floor(rand() * 14), false, mixedK ? (rand() < 0.5 ? 32 : 16) : 24),
  );
  const winner = players[Math.floor(rand() * n)];
  winner.isWinner = true;
  winner.vp = Math.max(...players.map((p) => p.vp)); // the winner must have the most VP
  return players;
}

function shuffle<T>(items: T[], rand: () => number) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

describe("spec invariants", () => {
  test("1. zero-sum with uniform K, for 3–6 players and arbitrary ratings/VP", () => {
    const rand = rng(1);
    for (let t = 0; t < 2000; t++) {
      const total = rateMatch(randomMatch(rand, false)).reduce((s, o) => s + o.delta, 0);
      assert.ok(Math.abs(total) < 1e-9, `sum ${total}`);
    }
  });

  test("1b. still zero-sum when provisional and established players mix (pair-averaged K)", () => {
    const rand = rng(2);
    for (let t = 0; t < 2000; t++) {
      const total = rateMatch(randomMatch(rand, true)).reduce((s, o) => s + o.delta, 0);
      assert.ok(Math.abs(total) < 1e-9, `sum ${total}`);
    }
  });

  test("2. order invariance: shuffling the players gives the same results", () => {
    const rand = rng(3);
    for (let t = 0; t < 500; t++) {
      const match = randomMatch(rand, true);
      const a = deltas(match);
      const b = deltas(shuffle(match, rand));
      for (const id of Object.keys(a)) close(a[id], b[id]);
    }
  });

  test("3. expansion invariance: [13, 10, 8, 6] rates the same as its 10-VP rescaling (within 1e-9)", () => {
    const ck = deltas([P("A", 1000, 13, true), P("B", 1010, 10), P("C", 990, 8), P("D", 1000, 6)]);
    const base = deltas([
      P("A", 1000, 10, true),
      P("B", 1010, 7.6923076923),
      P("C", 990, 6.1538461538),
      P("D", 1000, 4.6153846154),
    ]);
    for (const id of Object.keys(ck)) close(ck[id], base[id]);
  });

  test("4a. 2-player tie: equal ratings → identical deltas; unequal → lower-rated gains, higher-rated loses", () => {
    const even = deltas([P("X", 1000, 7), P("Y", 1000, 7)]);
    close(even.X, even.Y);
    close(even.X, 0);
    const uneven = deltas([P("Hi", 1100, 7), P("Lo", 900, 7)]);
    assert.ok(uneven.Lo > 0 && uneven.Hi < 0);
  });

  test("4b. tie inside a bigger game: the lower-rated tied player does better than the higher-rated one", () => {
    // Both lost to the winner, so both may lose points; the tie still favours the lower-rated player.
    const d = deltas([P("A", 1000, 10, true), P("Hi", 1100, 6), P("Lo", 900, 6)]);
    assert.ok(d.Lo > d.Hi);
    const equal = deltas([P("A", 1000, 10, true), P("X", 1000, 6), P("Y", 1000, 6)]);
    close(equal.X, equal.Y);
  });

  test("5. winner override: in a 10–10 tie the declared winner finishes ahead", () => {
    const out = rateMatch([P("W", 1000, 10, true), P("T", 1000, 10), P("Z", 1000, 6)]);
    const w = out.find((o) => o.id === "W")!;
    const t = out.find((o) => o.id === "T")!;
    assert.equal(w.pairs.find((p) => p.opponentId === "T")!.placement, 1);
    assert.equal(t.pairs.find((p) => p.opponentId === "W")!.placement, 0);
    assert.ok(w.delta > t.delta);
  });

  test("6. pure placement (alpha = 1): [10, 8, 6, 4] and [10, 9, 8, 7] give the same deltas", () => {
    const a = deltas([P("A", 1000, 10, true), P("B", 1000, 8), P("C", 1000, 6), P("D", 1000, 4)], { alpha: 1 });
    const b = deltas([P("A", 1000, 10, true), P("B", 1000, 9), P("C", 1000, 8), P("D", 1000, 7)], { alpha: 1 });
    for (const id of Object.keys(a)) close(a[id], b[id]);
  });

  test("7. 2 players, alpha = 1, K = 32 matches standard Elo: +16 / −16", () => {
    const d = deltas([P("A", 1000, 10, true, 32), P("B", 1000, 7, false, 32)], { alpha: 1 });
    close(d.A, 16);
    close(d.B, -16);
  });
});

describe("validation", () => {
  const bad: [string, MatchPlayer[], object?][] = [
    ["fewer than 2 players", [P("A", 1000, 10, true)]],
    ["duplicate player", [P("A", 1000, 10, true), P("A", 1000, 7)]],
    ["negative VP", [P("A", 1000, 10, true), P("B", 1000, -1)]],
    ["two winners", [P("A", 1000, 10, true), P("B", 1000, 10, true)]],
    ["winner without the most VP", [P("A", 1000, 8, true), P("B", 1000, 10)]],
    ["K of 0", [P("A", 1000, 10, true, 0), P("B", 1000, 7)]],
    ["alpha above 1", [P("A", 1000, 10, true), P("B", 1000, 7)], { alpha: 1.5 }],
  ];
  for (const [label, players, options] of bad) {
    test(`rejects ${label}`, () => assert.throws(() => rateMatch(players, options), InvalidMatchError));
  }
});

describe("our settings", () => {
  test("pairs without the winner count 3/4; pairs with the winner count fully", () => {
    const out = rateMatch([P("A", 1000, 10, true), P("B", 1000, 8), P("C", 1000, 6)]);
    const b = out.find((o) => o.id === "B")!;
    assert.equal(b.pairs.find((p) => p.opponentId === "A")!.weight, 1);
    assert.equal(b.pairs.find((p) => p.opponentId === "C")!.weight, ELO.nonWinnerPairWeight);
  });

  test("each pair uses the average of both players' K", () => {
    const out = rateMatch([P("New", 1000, 10, true, 32), P("Vet", 1000, 7, false, 16)]);
    assert.equal(out[0].pairs[0].k, 24);
  });

  test("your first game: 10 / 6 / 6, everyone new → +13.12 / −6.56 / −6.56", () => {
    const d = deltas([P("Ali", 1000, 10, true, 32), P("Ismail", 1000, 6, false, 32), P("Lagrangian", 1000, 6, false, 32)]);
    close(d.Ali, 13.12);
    close(d.Ismail, -6.56);
    close(d.Lagrangian, -6.56);
  });
});

describe("win chances", () => {
  test("equal ratings give everyone 1/N", () => {
    for (const c of winChances([1000, 1000, 1000, 1000])) close(c, 0.25);
  });

  test("with 2 players it matches the expected score", () => {
    const [a, b] = winChances([1100, 950]);
    close(a, expectedScore(1100, 950));
    close(b, expectedScore(950, 1100));
  });

  test("chances add up to 1 and favour higher ratings", () => {
    const c = winChances([1025, 1014, 982, 1300, 700]);
    close(c.reduce((x, y) => x + y, 0), 1);
    assert.ok(c[3] > c[0] && c[0] > c[1] && c[1] > c[2] && c[2] > c[4]);
  });
});

describe("replaying history", () => {
  let n = 0;
  const game = (playedOn: string, createdAt: string, results: [string, number][], id = `g${++n}`): Game => ({
    id,
    played_on: playedOn,
    created_at: createdAt,
    updated_at: createdAt,
    location: null,
    notes: null,
    expansion: "base",
    winner_id: results[0][0],
    longest_road_id: null,
    largest_army_id: null,
    created_by: null,
    photo_path: null,
    game_players: results.map(([player_id, victory_points]) => ({ player_id, victory_points })),
  });

  test("K drops from 32 to 16 after a player's 10th game", () => {
    const games = Array.from({ length: 11 }, (_, i) =>
      game(`2026-01-${String(i + 1).padStart(2, "0")}`, "2026-01-01T00:00:00Z", [["A", 10], ["B", 7], ["C", 6]]),
    );
    const { breakdown, gamesPlayed } = computeElo(games);
    assert.equal(breakdown.get(games[9].id)![0].pairs[0].k, 32);
    assert.equal(breakdown.get(games[10].id)![0].pairs[0].k, 16);
    assert.equal(gamesPlayed.get("A"), 11);
  });

  test("same-day games replay in a fixed order (time recorded, then id) whatever order they're loaded in", () => {
    const games = [
      game("2026-02-01", "2026-02-01T18:00:00Z", [["A", 10], ["B", 9], ["C", 4]], "x1"),
      game("2026-02-01", "2026-02-01T18:00:00Z", [["B", 10], ["C", 8], ["A", 3]], "x2"),
      game("2026-02-01", "2026-02-01T20:00:00Z", [["C", 10], ["A", 7], ["B", 7]], "x3"),
    ];
    const a = computeElo(games).rating;
    const b = computeElo([...games].reverse()).rating;
    for (const id of ["A", "B", "C"]) close(a.get(id)!, b.get(id)!);
  });

  test("a game with invalid data is skipped instead of breaking the ratings", () => {
    const broken = game("2026-03-01", "2026-03-01T00:00:00Z", [["A", 8], ["B", 10]]); // "winner" A has fewer VP
    const valid = game("2026-03-02", "2026-03-02T00:00:00Z", [["B", 10], ["A", 6]]);
    const warnings: string[] = [];
    const original = console.warn;
    console.warn = (message: string) => warnings.push(message);
    let result;
    try {
      result = computeElo([broken, valid]);
    } finally {
      console.warn = original;
    }
    const { rating, deltas: d } = result;
    assert.equal(d.has(broken.id), false);
    assert.match(warnings[0], /winner must have the most VP/);
    assert.ok(rating.get("B")! > ELO.initial);
  });
});
