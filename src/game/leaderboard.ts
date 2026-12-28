import type { StatsRow } from "./api.ts";
import { ROSTER } from "./roster.ts";

export const categories = ["average", "points", "bluff", "vote"] as const;
export type Category = (typeof categories)[number];
const players = [{ key: null, name: "Humans", model: "human" }, ...ROSTER];

/** `part` of `whole` is what the score is based on: votes, impostor games, or points over games. */
function result(s: StatsRow | undefined, category: Category) {
  if (!s?.games) return null;
  const rate = (part: number, whole: number) => (whole ? { score: part / whole, part, whole } : null);
  switch (category) {
    case "points": return { score: s.points, part: s.points, whole: s.games };
    case "average": return rate(s.points, s.games);
    case "bluff": return rate(s.impostor_wins, s.impostor_games);
    case "vote": return rate(s.correct_votes, s.votes);
  }
}

export function standings(rows: StatsRow[], category: Category) {
  const sorted = players
    .map((player) => ({
      ...player,
      result: result(
        rows.find((row) => row.player === player.model),
        category,
      ),
    }))
    .sort((a, b) => (b.result?.score ?? -1) - (a.result?.score ?? -1));
  // Competition ranking: two first places leave the next player in third.
  return sorted.map((player) => {
    const score = player.result?.score;
    const rank = score === undefined ? null : sorted.findIndex((p) => p.result?.score === score) + 1;
    const tied = rank !== null && sorted[rank]?.result?.score === score;
    const display =
      score === undefined
        ? "—"
        : category === "points"
          ? String(score)
          : category === "average"
            ? score.toFixed(2)
            : Math.round(score * 100) + "%";
    return { ...player, rank, tied, display };
  });
}
