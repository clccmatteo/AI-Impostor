import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { StatsRow } from "../game/api";
import { HUMAN, points, type GameState } from "../game/rules";
import { contestant } from "../game/roster";

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

/** A mistyped limit falls back to the default instead of switching the guard off. */
function limit(name: string, fallback: number): number {
  const value = Number(process.env[name] || fallback);
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const db = createClient(need("SUPABASE_URL"), need("SUPABASE_PUBLISHABLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.rpc(name, { p_token: need("GAME_SERVER_TOKEN"), ...args });
  if (error) throw new Error(`${name}: ${error.message}`);
  return data as T;
}

export interface Saved { state: GameState; version: number }

export const createGame = (id: string, state: GameState, ipHash: string) =>
  rpc<"ok" | "ip_limit" | "daily_limit">("impostor_create", {
    p_id: id, p_state: state, p_ip_hash: ipHash,
    p_per_hour: limit("GAMES_PER_IP_PER_HOUR", 20),
    p_per_day: limit("GAMES_PER_DAY", 500),
  });

export const loadGame = (id: string) => rpc<Saved | null>("impostor_load", { p_id: id });

/** Reserves the move before any paid call. False if another request already holds it. */
export const claimMove = (id: string, version: number) => rpc<boolean>("impostor_claim", { p_id: id, p_version: version });

/** False when another request saved first. */
export function saveGame(id: string, version: number, state: GameState): Promise<boolean> {
  return rpc<boolean>("impostor_save", {
    p_id: id, p_version: version, p_state: state,
    p_results: state.phase === "result" ? results(state) : null,
  });
}

function results(s: GameState) {
  return points(s).map((earned, seat) => {
    const impostor = seat === s.impostor;
    const vote = s.votes.find((v) => v.from === seat);
    return {
      player: seat === HUMAN ? "human" : contestant(s.cast[seat - 1]).model,
      won: impostor ? s.outcome !== "caught" : s.outcome === "caught",
      points: earned,
      impostor,
      // Only crew votes say anything about reading the table.
      voted: !impostor && vote?.to != null,
      voted_right: !impostor && vote?.to === s.impostor,
    };
  });
}

export const loadScores = () => rpc<StatsRow[]>("impostor_scores");
