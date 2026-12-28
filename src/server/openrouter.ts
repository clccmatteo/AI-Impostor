import "server-only";
import type { Contestant } from "../game/roster";

const URL = "https://openrouter.ai/api/v1/chat/completions";
const TIMEOUT_MS = 14_000;

/** Asks one model for a small JSON object of strings. Returns null if it fails or stalls. */
export async function ask<K extends string>(
  who: Contestant, system: string, user: string, fields: readonly K[],
): Promise<Record<K, string> | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set");
  try {
    const res = await fetch(URL, {
      method: "POST",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Title": "Impostor" },
      body: JSON.stringify({
        model: who.model,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        reasoning: { effort: who.effort },
        max_tokens: 1200,
        provider: { sort: "latency" },
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "move", strict: true,
            schema: {
              type: "object", additionalProperties: false, required: fields,
              properties: Object.fromEntries(fields.map((f) => [f, { type: "string" }])),
            },
          },
        },
      }),
    });
    if (!res.ok) {
      console.error(`[openrouter] ${who.model} ${res.status} ${(await res.text()).slice(0, 200)}`);
      return null;
    }
    const text: unknown = (await res.json())?.choices?.[0]?.message?.content;
    const json = typeof text === "string" ? text.match(/\{[\s\S]*\}/)?.[0] : null;
    const data = json ? JSON.parse(json) : null;
    // A move without its private note is still a move.
    return data && fields.every((f) => f === "note" || typeof data[f] === "string") ? data : null;
  } catch (error) {
    console.error(`[openrouter] ${who.model}`, error instanceof Error ? error.message : error);
    return null;
  }
}
