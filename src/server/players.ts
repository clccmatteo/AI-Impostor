import "server-only";
import { contestant } from "../game/roster";
import { cleanClue, clueProblem, HUMAN, mentions, type GameState, type Vote } from "../game/rules";
import { ask } from "./openrouter";
import { PROMPTS } from "./prompts";

const say = (s: GameState) => PROMPTS[s.lang ?? "en"];
const nameOf = (s: GameState, seat: number) => (seat === HUMAN ? say(s).human : contestant(s.cast[seat - 1]).name);

function transcript(s: GameState): string {
  if (!s.turns.length) return say(s).silence;
  return s.turns.map((t) => `${nameOf(s, t.seat)}: ${t.clue ?? say(s).passed}`).join("\n");
}

function briefing(s: GameState, seat: number): string {
  const table = Array.from({ length: s.cast.length + 1 }, (_, i) => nameOf(s, i)).join(", ");
  const secret = seat === s.impostor ? say(s).impostor(s.category) : say(s).crew(s.word, s.category);
  return say(s).briefing(nameOf(s, seat), table, secret);
}

export async function playClue(s: GameState, seat: number): Promise<string | null> {
  const who = contestant(s.cast[seat - 1]);
  const impostor = seat === s.impostor;
  let user = say(s).clue(transcript(s), impostor ? say(s).bluff : say(s).hint);
  for (let attempt = 0; attempt < 2; attempt++) {
    const move = await ask(who, briefing(s, seat), user, ["clue"]);
    const clue = move && cleanClue(move.clue);
    if (clue) {
      const problem = clueProblem(clue, s.turns, impostor ? null : s.word, s.lang);
      if (!problem) return clue;
      user += say(s).again(clue, problem);
    }
  }
  return null;
}

export async function castVote(s: GameState, seat: number): Promise<Vote> {
  const who = contestant(s.cast[seat - 1]);
  const others = Array.from({ length: s.cast.length + 1 }, (_, i) => i).filter((i) => i !== seat);
  const goal = seat === s.impostor ? say(s).blame : say(s).accuse;
  const move = await ask(
    who, briefing(s, seat),
    say(s).vote(transcript(s), goal, others.map((i) => nameOf(s, i)).join(", ")),
    ["reason", "vote"],
  );
  if (!move) return { from: seat, to: null, reason: "" };
  const said = move.vote.toLowerCase();
  const to = others.find((i) => said.includes(nameOf(s, i).toLowerCase())) ?? null;
  // A human impostor reads these before guessing, so a slip here would hand them the word.
  const reason = mentions(move.reason, s.word, s.lang) ? "" : move.reason.replace(/\s+/g, " ").trim().slice(0, 160);
  return { from: seat, to, reason };
}

export async function guessWord(s: GameState): Promise<string | null> {
  const move = await ask(
    contestant(s.cast[s.impostor - 1]), briefing(s, s.impostor),
    say(s).guess(transcript(s), s.category),
    ["guess"],
  );
  return move?.guess.trim().slice(0, 60) || null;
}
