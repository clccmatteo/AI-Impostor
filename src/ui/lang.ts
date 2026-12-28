import { useSyncExternalStore } from "react";
import { isLang, type Lang } from "@/game/lang";

const SAVED = "impostor-lang";
const listeners = new Set<() => void>();
let current: Lang | null = null;

/** The player's choice, or the browser's language the first time. */
export function getLang(): Lang {
  if (current) return current;
  let saved: string | null = null;
  try { saved = localStorage.getItem(SAVED); } catch { /* storage can be blocked */ }
  return (current = isLang(saved) ? saved : navigator.language.toLowerCase().startsWith("it") ? "it" : "en");
}

export function setLang(lang: Lang) {
  current = lang;
  try { localStorage.setItem(SAVED, lang); } catch { /* the choice still holds until reload */ }
  listeners.forEach((tell) => tell());
}

const subscribe = (tell: () => void) => { listeners.add(tell); return () => { listeners.delete(tell); }; };
export const useLang = () => useSyncExternalStore(subscribe, getLang, () => "en" as const);
