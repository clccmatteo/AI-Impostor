import type { ModelKey } from "./roster.ts";

// Seat 0 is always the human. Seats 1..n are the models, clockwise.
export const HUMAN = 0;
export const ROUNDS = 2;
export const MAX_CLUE_LENGTH = 24;

export type Phase = "clues" | "vote" | "guess" | "result";
export type Outcome = "escaped" | "guessed" | "caught";

export interface Turn { seat: number; clue: string | null }
export interface Vote { from: number; to: number | null; reason: string }

/** Full state. Server only: it holds the word and the impostor's seat. */
export interface GameState {
  word: string;
  category: string;
  cast: ModelKey[];
  impostor: number;
  starter: number;
  turns: Turn[];
  votes: Vote[];
  guess: string | null;
  phase: Phase;
  outcome: Outcome | null;
}

/** What the browser gets. Secrets appear only once the game has given them away. */
export interface GameView {
  id: string;
  cast: ModelKey[];
  youAreImpostor: boolean;
  word: string | null;
  category: string;
  phase: Phase;
  turnSeat: number | null;
  round: number;
  turns: Turn[];
  votes: Vote[];
  accused: number | null;
  impostor: number | null;
  guess: string | null;
  outcome: Outcome | null;
  points: number[] | null;
}

export const seatCount = (s: { cast: ModelKey[] }) => s.cast.length + 1;

export function newGame(cast: ModelKey[], word: string, category: string, random = Math.random): GameState {
  const seats = cast.length + 1;
  return {
    word, category, cast,
    impostor: Math.floor(random() * seats),
    starter: Math.floor(random() * seats),
    turns: [], votes: [], guess: null, phase: "clues", outcome: null,
  };
}

export function turnSeat(s: GameState): number | null {
  return s.phase === "clues" ? (s.starter + s.turns.length) % seatCount(s) : null;
}

export function addTurn(s: GameState, clue: string | null): GameState {
  const seat = turnSeat(s);
  if (seat === null) throw new Error("Not a clue turn");
  const turns = [...s.turns, { seat, clue }];
  return { ...s, turns, phase: turns.length >= seatCount(s) * ROUNDS ? "vote" : "clues" };
}

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** First word of whatever was typed or generated, or null if nothing usable is left. */
export function cleanClue(raw: string): string | null {
  const word = raw.trim().split(/\s+/)[0]?.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") ?? "";
  return word && word.length <= MAX_CLUE_LENGTH ? word : null;
}

/**
 * Why a clue can't be played, or null if it can. Pass the secret word only for
 * players who know it: telling the impostor "that's the word" would give it away.
 */
export function clueProblem(clue: string, played: readonly Turn[], word: string | null): string | null {
  const key = fold(clue);
  if (!key) return "Type one word.";
  if (played.some((t) => t.clue && fold(t.clue) === key)) return `${clue} has already been said.`;
  if (word) {
    if (pieces(word).some((p) => key === p || (p.length > 3 && key.includes(p)))) return "That gives the word away.";
  }
  return null;
}

/** The word and its longer parts: "Tom Holland" also counts as "Holland". */
const pieces = (word: string) => [fold(word), ...word.split(/[\s-]+/).map(fold).filter((p) => p.length > 3)];

/** True when a sentence contains the word or a telling part of it. */
export const mentions = (sentence: string, word: string) => pieces(word).some((p) => fold(sentence).includes(p));

/** Forgiving about case, accents, spaces, a leading article, a plural and small typos. */
export function guessMatches(guess: string, word: string): boolean {
  const strip = (t: string) => fold(t.replace(/^\s*(the|a|an)\s+/i, ""));
  const a = strip(guess), b = strip(word);
  if (!a) return false;
  if (a === b || a === `${b}s` || b === `${a}s`) return true;
  return b.length >= 7 && distance(a, b) <= 1;
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** The seat with most votes, or null on a tie: the table needs to agree. */
export function accusedSeat(votes: readonly Vote[]): number | null {
  const count = new Map<number, number>();
  for (const v of votes) if (v.to !== null) count.set(v.to, (count.get(v.to) ?? 0) + 1);
  const ranked = [...count].sort((a, b) => b[1] - a[1]);
  if (!ranked.length || ranked[1]?.[1] === ranked[0][1]) return null;
  return ranked[0][0];
}

export function closeVote(s: GameState, votes: Vote[]): GameState {
  if (s.phase !== "vote") throw new Error("Not voting");
  return accusedSeat(votes) === s.impostor
    ? { ...s, votes, phase: "guess" }
    : { ...s, votes, phase: "result", outcome: "escaped" };
}

export function closeGuess(s: GameState, guess: string | null): GameState {
  if (s.phase !== "guess") throw new Error("Not guessing");
  const right = guess !== null && guessMatches(guess, s.word);
  return { ...s, guess, phase: "result", outcome: right ? "guessed" : "caught" };
}

/** Impostor: 3 for escaping, 2 for naming the word. Others: 1 for a catch, +2 for a correct vote. */
export function points(s: GameState): number[] {
  return Array.from({ length: seatCount(s) }, (_, seat) => {
    if (seat === s.impostor) return s.outcome === "escaped" ? 3 : s.outcome === "guessed" ? 2 : 0;
    const right = s.votes.some((v) => v.from === seat && v.to === s.impostor);
    return (s.outcome === "caught" ? 1 : 0) + (right ? 2 : 0);
  });
}

export function viewFor(id: string, s: GameState): GameView {
  const youAreImpostor = s.impostor === HUMAN;
  const over = s.phase === "result";
  const voted = over || s.phase === "guess";
  return {
    id, youAreImpostor,
    cast: s.cast,
    word: over || !youAreImpostor ? s.word : null,
    category: s.category,
    phase: s.phase,
    turnSeat: turnSeat(s),
    round: Math.min(ROUNDS, Math.floor(s.turns.length / seatCount(s)) + 1),
    turns: s.turns,
    votes: voted ? s.votes : [],
    accused: voted ? accusedSeat(s.votes) : null,
    impostor: voted ? s.impostor : null,
    guess: s.guess,
    outcome: s.outcome,
    points: over ? points(s) : null,
  };
}
