import { REFUSALS, type Lang } from "./lang.ts";
import type { ModelKey } from "./roster.ts";

// Seat 0 is always the human. Seats 1..n are the models, clockwise.
export const HUMAN = 0;
export const ROUNDS = 2;
export const MAX_CLUE_LENGTH = 24;

export type Phase = "clues" | "vote" | "guess" | "result";
export type Outcome = "escaped" | "guessed" | "caught" | "blurted";

export interface Turn { seat: number; clue: string | null }
export interface Vote { from: number; to: number | null; reason: string }
/** What a model told itself on one of its turns. Only that model ever reads it back. */
export interface Thought { seat: number; text: string }

/** Full state. Server only: it holds the word and the impostor's seat. */
export interface GameState {
  /** Missing in games saved before Italian existed: those are English. */
  lang?: Lang;
  word: string;
  category: string;
  cast: ModelKey[];
  impostor: number;
  starter: number;
  turns: Turn[];
  votes: Vote[];
  /** Never part of the view. */
  thoughts?: Thought[];
  guess: string | null;
  phase: Phase;
  outcome: Outcome | null;
}

/** What the browser gets. Secrets appear only once the game has given them away. */
export interface GameView {
  id: string;
  lang: Lang;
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

export function newGame(cast: ModelKey[], word: string, category: string, lang: Lang = "en", random = Math.random): GameState {
  const seats = cast.length + 1;
  return {
    lang, word, category, cast,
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
  // The impostor may only name the word once caught. Refusing the clue would confirm the word, so it ends the game.
  if (seat === s.impostor && clue && saysWord(clue, s.word, s.lang)) return { ...s, turns, phase: "result", outcome: "blurted" };
  return { ...s, turns, phase: turns.length >= seatCount(s) * ROUNDS ? "vote" : "clues" };
}

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/** First word of whatever was typed or generated, or null if nothing usable is left. */
export function cleanClue(raw: string): string | null {
  const word = raw.trim().split(/\s+/)[0]?.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "") ?? "";
  return word && word.length <= MAX_CLUE_LENGTH ? word : null;
}

/** Whether a clue is the secret word, or gives away a telling part of it. */
export function saysWord(clue: string, word: string, lang: Lang = "en"): boolean {
  const key = fold(clue);
  return lang === "it" ? mentions(clue, word, "it") : pieces(word).some((p) => key === p || (p.length > 3 && key.includes(p)));
}

/**
 * Why a clue can't be played, or null if it can. Pass the secret word only for
 * players who know it: telling the impostor "that's the word" would give it away.
 */
export function clueProblem(clue: string, played: readonly Turn[], word: string | null, lang: Lang = "en"): string | null {
  const no = REFUSALS[lang];
  const key = fold(clue);
  if (!key) return no.oneWord;
  if (played.some((t) => t.clue && fold(t.clue) === key)) return no.said(clue);
  if (word && saysWord(clue, word, lang)) return no.givesAway;
  return null;
}

/** The word and its longer parts: "Tom Holland" also counts as "Holland". */
const pieces = (word: string) => [fold(word), ...word.split(/[\s-]+/).map(fold).filter((p) => p.length > 3)];

/** True when a sentence contains the word or a telling part of it. */
export function mentions(sentence: string, word: string, lang: Lang = "en"): boolean {
  if (lang === "en") return pieces(word).some((p) => fold(sentence).includes(p));
  // Italian inflects the ending and joins articles with an apostrophe, so compare word by word:
  // "Arte" is not in "parte", but "gatti" gives away "Gatto" and "chitarrista" gives away "Chitarra".
  const split = (text: string) => text.split(/[^\p{L}\p{M}\p{N}&]+/u).map(fold).filter(Boolean);
  const whole = fold(word);
  const parts = [whole, ...split(word).filter((p) => p.length > 3 && !LINKING.has(p))];
  return (whole.length > 3 && split(word).length > 1 && fold(sentence).includes(whole)) || split(sentence).some((said) => parts.some((p) =>
    sameItalian(said, p) || (p.length > 3 && said.startsWith(p)) || (p.length > 5 && /[aeiou]$/.test(p) && said.startsWith(p.slice(0, -1)))));
}

const LINKING = new Set(["della", "delle", "dello", "degli", "dell", "alla", "nella"]);

// Singular and plural endings.
const ENDINGS = [["co", "chi"], ["go", "ghi"], ["ca", "che"], ["ga", "ghe"], ["cia", "ce"], ["gia", "ge"], ["io", "i"], ["o", "i"], ["a", "e"], ["e", "i"], ["a", "i"]];
const pluralOf = (one: string, many: string) => ENDINGS.some(([s, p]) =>
  one.length > s.length + 1 && one.endsWith(s) && many === one.slice(0, -s.length) + p);
const sameItalian = (a: string, b: string) => a === b || pluralOf(a, b) || pluralOf(b, a);

const ARTICLE = {
  en: /^\s*(the|a|an)\s+/i,
  it: /^\s*(?:(?:the|a|an|il|lo|la|i|gli|le|un|uno|una)\s+|(?:l|un)['’]\s*)/i,
};

/** Forgiving about case, accents, spaces, a leading article, a plural and small typos. */
export function guessMatches(guess: string, word: string, lang: Lang = "en"): boolean {
  const strip = (t: string) => fold(t.replace(ARTICLE[lang], ""));
  const a = strip(guess), b = strip(word);
  if (!a) return false;
  if (lang === "it" ? sameItalian(a, b) : a === b || a === `${b}s` || b === `${a}s`) return true;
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
  const right = guess !== null && guessMatches(guess, s.word, s.lang);
  return { ...s, guess, phase: "result", outcome: right ? "guessed" : "caught" };
}

export const impostorWon = (outcome: Outcome | null) => outcome === "escaped" || outcome === "guessed";

/** Impostor: 3 for escaping, 2 for naming the word. Others: 1 for a catch or a blurted word, +2 for a correct vote. */
export function points(s: GameState): number[] {
  return Array.from({ length: seatCount(s) }, (_, seat) => {
    if (seat === s.impostor) return s.outcome === "escaped" ? 3 : s.outcome === "guessed" ? 2 : 0;
    const right = s.votes.some((v) => v.from === seat && v.to === s.impostor);
    return (impostorWon(s.outcome) ? 0 : 1) + (right ? 2 : 0);
  });
}

export function viewFor(id: string, s: GameState): GameView {
  const youAreImpostor = s.impostor === HUMAN;
  const over = s.phase === "result";
  const voted = over || s.phase === "guess";
  return {
    id, youAreImpostor,
    lang: s.lang ?? "en",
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
