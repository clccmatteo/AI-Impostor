import type { Request as GameRequest, Result } from "@/game/api";
import { isLang, REFUSALS, type Lang } from "@/game/lang";
import { loadScores } from "@/server/store";
import { play, start } from "@/server/table";

// A slow provider can take close to 30 seconds, and a second request may wait for the first.
export const maxDuration = 60;

/** The address the host itself saw. A client can prepend to x-forwarded-for, not append after the proxy. */
function address(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local";
}

async function answer(body: GameRequest | null, lang: Lang, headers: Headers): Promise<Result<unknown>> {
  if (!body || typeof body !== "object") return { ok: false, error: REFUSALS[lang].bad };
  if (body.do === "start") return start(body.cast, lang, address(headers));
  if (body.do === "scores") return { ok: true, data: await loadScores() };
  return play(body.id, body, lang);
}

export async function POST(request: Request) {
  // Requiring JSON forces a preflight, so other sites can't spend this server's budget from a visitor's browser.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const body: GameRequest | null = await request.json().catch(() => null);
  const lang = isLang(body?.lang) ? body.lang : "en";
  try {
    return Response.json(await answer(body, lang, request.headers));
  } catch (error) {
    console.error("[impostor]", error);
    return Response.json({ ok: false, error: REFUSALS[lang].lost } satisfies Result, { status: 500 });
  }
}
