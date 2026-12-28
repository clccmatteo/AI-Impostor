import assert from "node:assert/strict";
import { test } from "node:test";
import { drawCast, isCast, type ModelKey } from "../src/game/roster.ts";
import * as r from "../src/game/rules.ts";

const cast: ModelKey[] = ["claude", "gpt", "muse", "qwen", "glm"];
const game = (over: Partial<r.GameState> = {}): r.GameState =>
  ({ ...r.newGame(cast, "Lighthouse", "Places"), impostor: 2, starter: 3, ...over });
const vote = (from: number, to: number | null) => ({ from, to, reason: "" });

test("a cast is five different known models", () => {
  for (let i = 0; i < 50; i++) assert.ok(isCast(drawCast()));
  assert.ok(!isCast(["claude", "claude", "gpt", "muse", "qwen"]));
  assert.ok(!isCast(["claude", "gpt", "muse", "qwen", "nope"]));
  assert.ok(!isCast(null));
});

test("everyone speaks twice, clockwise from the starter, then the vote opens", () => {
  let s = game();
  const seats: number[] = [];
  while (s.phase === "clues") { seats.push(r.turnSeat(s)!); s = r.addTurn(s, `c${seats.length}`); }
  assert.deepEqual(seats, [3, 4, 5, 0, 1, 2, 3, 4, 5, 0, 1, 2]);
  assert.equal(s.phase, "vote");
  assert.throws(() => r.addTurn(s, "late"));
});

test("clue checks", () => {
  const played = [{ seat: 1, clue: "Beacon" }, { seat: 2, clue: null }];
  assert.match(r.clueProblem("beacon", played, null)!, /already/);
  assert.match(r.clueProblem("lighthouses", played, "Lighthouse")!, /gives/);
  assert.match(r.clueProblem("Godfather", played, "The Godfather")!, /gives/);
  assert.equal(r.clueProblem("Lighthouse", played, null), null, "never confirms the word to the impostor");
  assert.match(r.clueProblem("Cola", played, "Coca-Cola")!, /gives/);
  assert.ok(r.mentions("Holland played Spider-Man", "Tom Holland"));
  assert.ok(!r.mentions("Too vague for this category", "Tom Holland"));
  assert.equal(r.clueProblem("there", [], "The Office"), null);
  assert.equal(r.cleanClue('  "Coast." it is'), "Coast");
  assert.equal(r.cleanClue("..."), null);
  assert.equal(r.cleanClue("x".repeat(25)), null);
});

test("guesses forgive spelling, not meaning", () => {
  for (const [g, w] of [["the eiffeltower", "Eiffel Tower"], ["cafe", "Café"], ["waffle", "Waffles"], ["Leonardo DiCapro", "Leonardo DiCaprio"]])
    assert.ok(r.guessMatches(g, w), `${g} = ${w}`);
  for (const [g, w] of [["berlinwall", "Berlin"], ["", "Berlin"], ["Lion", "Loin"], ["cat", "Bat"]])
    assert.ok(!r.guessMatches(g, w), `${g} != ${w}`);
});

test("a tie or an empty ballot accuses nobody", () => {
  assert.equal(r.accusedSeat([vote(0, 1), vote(1, 2)]), null);
  assert.equal(r.accusedSeat([vote(0, null)]), null);
  assert.equal(r.accusedSeat([vote(0, 1), vote(1, 2), vote(3, 2)]), 2);
});

test("scoring for the three endings", () => {
  const ballot = [vote(0, 2), vote(1, 2), vote(3, 2), vote(2, 1), vote(4, 1), vote(5, null)];
  const caught = r.closeVote(game({ phase: "vote" }), ballot);
  assert.equal(caught.phase, "guess");
  assert.deepEqual(r.points(r.closeGuess(caught, "Harbor")), [3, 3, 0, 3, 1, 1]);
  assert.deepEqual(r.points(r.closeGuess(caught, "lighthouse")), [2, 2, 2, 2, 0, 0]);
  assert.equal(r.closeGuess(caught, null).outcome, "caught");
  const escaped = r.closeVote(game({ phase: "vote" }), [vote(0, 2), vote(1, 3), vote(2, 3)]);
  assert.equal(escaped.outcome, "escaped");
  assert.deepEqual(r.points(escaped), [2, 0, 3, 0, 0, 0]);
});

test("an impostor who says the word loses on the spot, and only the impostor", () => {
  const s = r.addTurn(game({ impostor: 3 }), "lighthouses");
  assert.equal(s.phase, "result");
  assert.equal(s.outcome, "blurted");
  assert.deepEqual(r.points(s), [1, 1, 1, 0, 1, 1]);
  assert.equal(r.viewFor("x", s).impostor, 3);
  assert.equal(r.addTurn(game({ impostor: 3 }), "Coast").phase, "clues");
  assert.equal(r.addTurn(game({ impostor: 3 }), null).phase, "clues");
});

test("private notes never reach the browser", () => {
  for (const phase of ["clues", "result"] as const)
    assert.ok(!JSON.stringify(r.viewFor("x", game({ phase, thoughts: [{ seat: 1, text: "secretnote" }] }))).includes("secretnote"));
});

test("the view leaks nothing before the vote is over", () => {
  for (const phase of ["clues", "vote"] as const) {
    const you = r.viewFor("x", game({ impostor: 0, phase }));
    assert.equal(you.word, null);
    assert.ok(!JSON.stringify(you).includes("Lighthouse"));
    const crew = r.viewFor("x", game({ phase, votes: [vote(1, 2)] }));
    assert.equal(crew.word, "Lighthouse");
    assert.equal(crew.impostor, null);
    assert.deepEqual(crew.votes, []);
  }
  const caughtYou = r.viewFor("x", game({ impostor: 0, phase: "guess" }));
  assert.equal(caughtYou.word, null, "you still have to guess it");
});
