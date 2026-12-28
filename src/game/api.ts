import type { Lang } from "./lang.ts";
import type { ModelKey } from "./roster.ts";
import type { GameView } from "./rules.ts";

/** What the browser can ask of /api/game. */
export type Move =
  | { do: "resume" }
  | { do: "model" }
  | { do: "clue"; text: string }
  | { do: "vote"; seat: number }
  | { do: "guess"; text: string };
/** `lang` is added to every request: it sets the language of a new game and of error messages. */
export type Ask = { do: "start"; cast: ModelKey[] } | { do: "scores" } | (Move & { id: string });

export type Request = Ask & { lang?: Lang };

export type Result<T = GameView> = { ok: true; data: T } | { ok: false; error: string; gone?: boolean };

export interface StatsRow {
  player: string; games: number; wins: number; points: number;
  impostor_games: number; impostor_wins: number; votes: number; correct_votes: number;
}
