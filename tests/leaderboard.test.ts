import assert from "node:assert/strict";
import { test } from "node:test";
import { standings } from "../src/game/leaderboard.ts";
import { ROSTER } from "../src/game/roster.ts";
import type { StatsRow } from "../src/game/api.ts";

const row = (player: string, values: Partial<StatsRow>): StatsRow => ({
  player,
  games: 1,
  wins: 0,
  points: 0,
  impostor_games: 0,
  impostor_wins: 0,
  votes: 0,
  correct_votes: 0,
  ...values,
});

test("shared places skip the next rank and do not break points-per-game ordering", () => {
  const rows = [
    row("human", { points: 3, games: 2 }),
    row(ROSTER[0].model, { points: 3 }),
    row(ROSTER[1].model, { points: 2 }),
  ];
  const total = standings(rows, "points").slice(0, 3);
  assert.deepEqual(
    total.map((p) => p.rank),
    [1, 1, 3],
  );
  assert.deepEqual(
    total.map((p) => p.tied),
    [true, true, false],
  );
  assert.deepEqual(
    standings(rows, "average")
      .slice(0, 3)
      .map((p) => p.display),
    ["3.00", "2.00", "1.50"],
  );
});

test("zero counts as a result, missing opportunities do not", () => {
  const rows = [row("human", { votes: 2 }), row(ROSTER[0].model, { impostor_games: 1 })];
  for (const id of ["bluff", "vote"] as const) {
    const [first, ...others] = standings(rows, id);
    assert.equal(first.rank, 1);
    assert.equal(first.display, "0%");
    assert.equal(first.model, id === "vote" ? "human" : ROSTER[0].model);
    assert.ok(others.every((p) => p.rank === null));
  }
  assert.ok(standings([], "points").every((p) => p.rank === null));
});

test("rates use the relevant attempts, not the total number of games", () => {
  const rows = [row("human", { games: 10, votes: 4, correct_votes: 3, impostor_games: 2, impostor_wins: 1 })];
  assert.equal(standings(rows, "bluff")[0].display, "50%");
  assert.equal(standings(rows, "vote")[0].display, "75%");
});
