import { contestant } from "@/game/roster";
import { HUMAN, type GameView } from "@/game/rules";
import type { Copy } from "./copy";

export const nameAt = (view: Pick<GameView, "cast">, seat: number, t: Copy) =>
  seat === HUMAN ? t.you : contestant(view.cast[seat - 1]).name;
