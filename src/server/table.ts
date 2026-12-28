import "server-only";
import { createHmac, randomInt, randomUUID } from "node:crypto";
import type { Move, Result } from "../game/api";
import { REFUSALS, type Lang } from "../game/lang";
import { drawCast, isCast } from "../game/roster";
import {
  addTurn, cleanClue, closeGuess, closeVote, clueProblem, HUMAN, newGame, seatCount, turnSeat, viewFor,
  type GameState, type GameView,
} from "../game/rules";
import { WORDS } from "../game/words";
import { castVote, guessWord, playClue, remember } from "./players";
import { claimMove, createGame, loadGame, saveGame } from "./store";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const WAIT_MS = 42_000;

const no = (error: string): Result<never> => ({ ok: false, error });
const gone = (lang: Lang): Result<never> => ({ ok: false, error: REFUSALS[lang].gone, gone: true });
const secureRandom = () => randomInt(2 ** 40) / 2 ** 40;

/** One step of the game: a new state, the reason it was refused, or null for "nothing to do". */
type Step = { needsModels: boolean; run: () => Promise<GameState> } | string | null;

function plan(s: GameState, move: Move): Step {
  const say = REFUSALS[s.lang ?? "en"];
  const instant = (state: GameState): Step => ({ needsModels: false, run: async () => state });
  switch (move.do) {
    case "clue": {
      if (turnSeat(s) !== HUMAN) return null;
      if (typeof move.text !== "string" || move.text.length > 200) return say.oneWord;
      if (/\S\s+\S/.test(move.text.trim())) return say.onlyOne;
      const clue = cleanClue(move.text);
      if (!clue) return say.tooLong;
      return clueProblem(clue, s.turns, s.impostor === HUMAN ? null : s.word, s.lang) ?? instant(addTurn(s, clue));
    }
    case "guess": {
      if (s.phase !== "guess" || s.impostor !== HUMAN) return null;
      const guess = typeof move.text === "string" ? move.text.trim().slice(0, 60) : "";
      return guess ? instant(closeGuess(s, guess)) : say.noGuess;
    }
    case "vote": {
      if (s.phase !== "vote") return null;
      const to = move.seat;
      if (!Number.isInteger(to) || to <= HUMAN || to >= seatCount(s)) return say.pickSomeone;
      // The models vote at the same time and never see your ballot.
      return {
        needsModels: true,
        run: async () => {
          const ballots = await Promise.all(s.cast.map((_, i) => castVote(s, i + 1)));
          return closeVote(remember(s, ballots.flatMap((b) => b.thoughts)), [...ballots.map((b) => b.vote), { from: HUMAN, to, reason: "" }]);
        },
      };
    }
    case "model": {
      const seat = turnSeat(s);
      if (seat !== null && seat !== HUMAN) return {
        needsModels: true,
        run: async () => {
          const { clue, thoughts } = await playClue(s, seat);
          return addTurn(remember(s, thoughts), clue);
        },
      };
      if (s.phase === "guess" && s.impostor !== HUMAN) return {
        needsModels: true,
        run: async () => {
          const { guess, thoughts } = await guessWord(s);
          return closeGuess(remember(s, thoughts), guess);
        },
      };
      return null;
    }
    default:
      return null;
  }
}

export async function play(id: string, move: Move, lang: Lang): Promise<Result<GameView>> {
  const saved = typeof id === "string" && UUID.test(id) ? await loadGame(id) : null;
  if (!saved) return gone(lang);
  const step = plan(saved.state, move);
  if (typeof step === "string") return no(step);
  if (!step) return { ok: true, data: viewFor(id, saved.state) };

  if (!step.needsModels || (await claimMove(id, saved.version))) {
    const next = await step.run();
    if (await saveGame(id, saved.version, next)) return { ok: true, data: viewFor(id, next) };
  }
  // Another request is already playing this move: wait for it instead of paying twice.
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const now = await loadGame(id);
    if (!now) return gone(lang);
    if (now.version !== saved.version) return { ok: true, data: viewFor(id, now.state) };
    await new Promise((r) => setTimeout(r, 700));
  }
  return no(REFUSALS[lang].lost);
}

export async function start(cast: unknown, lang: Lang, ip: string): Promise<Result<GameView>> {
  const categories = Object.keys(WORDS[lang]);
  const category = categories[randomInt(categories.length)];
  const word = WORDS[lang][category][randomInt(WORDS[lang][category].length)];
  const state = newGame(isCast(cast) ? cast : drawCast(secureRandom), word, category, lang, secureRandom);
  const ipHash = createHmac("sha256", process.env.GAME_SERVER_TOKEN ?? "").update(ip).digest("hex");
  const id = randomUUID();
  const status = await createGame(id, state, ipHash);
  if (status === "ip_limit") return no(REFUSALS[lang].hourly);
  if (status === "daily_limit") return no(REFUSALS[lang].daily);
  return { ok: true, data: viewFor(id, state) };
}
