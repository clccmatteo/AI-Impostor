import type { Ask, Result } from "@/game/api";
import type { GameView } from "@/game/rules";
import { COPY } from "./copy";
import { getLang } from "./lang";

export async function ask<T = GameView>(body: Ask): Promise<Result<T>> {
  try {
    const res = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, lang: getLang() }) });
    return (await res.json()) as Result<T>;
  } catch {
    return { ok: false, error: COPY[getLang()].noConnection };
  }
}
