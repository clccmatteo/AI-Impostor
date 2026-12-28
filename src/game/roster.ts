// Who can sit at the table: the cheapest current model of each lab, checked on
// 28 Dec 2026 against OpenRouter prices and the Artificial Analysis Intelligence
// Index v5.1.1. Every model costs $0.30 or less per million input tokens and is
// listed as current by Artificial Analysis. xAI is out: its only current model
// costs $2 in and $6 out.
export type ModelKey = "claude" | "gpt" | "gemini" | "muse" | "mistral" | "deepseek" | "qwen" | "glm";

export interface Contestant {
  key: ModelKey;
  name: string;
  maker: string;
  model: string;
  /** Lowest reasoning effort the model accepts; clues don't need more. */
  effort: "none" | "minimal" | "low";
  /** Artificial Analysis Intelligence Index, null when none is published. */
  index: number | null;
  /** USD per million tokens. */
  price: { in: number; out: number };
  paint: string;
}

export const ROSTER: readonly Contestant[] = [
  { key: "claude", name: "Claude", maker: "Anthropic", model: "anthropic/claude-haiku-5.5", effort: "none", index: 34, price: { in: 0.1, out: 0.5 }, paint: "#d97757" },
  { key: "gpt", name: "GPT", maker: "OpenAI", model: "openai/gpt-6-luna", effort: "none", index: 24, price: { in: 0.1, out: 0.5 }, paint: "#f3f1ea" },
  { key: "gemini", name: "Gemini", maker: "Google", model: "google/gemini-3.5-flash-lite", effort: "minimal", index: null, price: { in: 0.3, out: 2.5 }, paint: "#3f8f5b" },
  { key: "muse", name: "Muse", maker: "Meta", model: "meta/muse-ember-1.1", effort: "minimal", index: 37, price: { in: 0.07, out: 0.35 }, paint: "#1f6fe0" },
  { key: "mistral", name: "Mistral", maker: "Mistral", model: "mistralai/mistral-5-nano", effort: "low", index: 34, price: { in: 0.042, out: 0.12 }, paint: "#f5a11a" },
  { key: "deepseek", name: "DeepSeek", maker: "DeepSeek", model: "deepseek/deepseek-v4.1-flash-1214", effort: "none", index: 40, price: { in: 0.02, out: 0.1 }, paint: "#35478f" },
  { key: "qwen", name: "Qwen", maker: "Alibaba", model: "qwen/qwen4-35b-a3b", effort: "none", index: 24, price: { in: 0.02, out: 0.15 }, paint: "#8a63c9" },
  { key: "glm", name: "GLM", maker: "Z.ai", model: "z-ai/glm-5.3-flash", effort: "low", index: 26, price: { in: 0.075, out: 0.25 }, paint: "#3a4046" },
];

export const AI_SEATS = 5;

export function contestant(key: ModelKey): Contestant {
  const found = ROSTER.find((c) => c.key === key);
  if (!found) throw new Error(`Unknown contestant ${key}`);
  return found;
}

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const drawCast = (random = Math.random): ModelKey[] =>
  shuffle(ROSTER, random).slice(0, AI_SEATS).map((c) => c.key);

/** Accepts a client's cast only if it is a real, duplicate-free one. */
export function isCast(value: unknown): value is ModelKey[] {
  return (
    Array.isArray(value) &&
    value.length === AI_SEATS &&
    new Set(value).size === AI_SEATS &&
    value.every((k) => ROSTER.some((c) => c.key === k))
  );
}
