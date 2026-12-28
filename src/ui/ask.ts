import type { Ask, Result } from "@/game/api";
import type { GameView } from "@/game/rules";

export async function ask<T = GameView>(body: Ask): Promise<Result<T>> {
  try {
    const res = await fetch("/api/game", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await res.json()) as Result<T>;
  } catch {
    return { ok: false, error: "No connection. Check your network and try again." };
  }
}
