"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { drawCast, type ModelKey } from "@/game/roster";
import { HUMAN, impostorWon, type GameView } from "@/game/rules";
import type { Move, Result } from "@/game/api";
import { ask } from "./ask";
import { COPY } from "./copy";
import { getLang, setLang } from "./lang";
import { openSound, sound } from "./sound";

const SAVED = "impostor-game";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Runs the game on the client: asks the server for each move and paces how it is shown. */
export function useGame() {
  const [cast, setCast] = useState<ModelKey[] | null>(null);
  const [view, setView] = useState<GameView | null>(null);
  const [talking, setTalking] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The table stopped answering; the player has to press Try again. */
  const [stalled, setStalled] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [verdict, setVerdict] = useState(false);
  /** Goes up when the player leaves, so late replies are dropped. */
  const visit = useRef(0);
  const flight = useRef<{ key: string; result: Promise<Result> } | null>(null);

  useEffect(() => {
    let live = true;
    const id = sessionStorage.getItem(SAVED);
    const fresh = () => { if (live) setCast(drawCast()); };
    if (!id) { fresh(); return () => { live = false; }; }
    ask({ do: "resume", id }).then((r) => {
      if (!live) return;
      if (!r.ok) {
        if (r.gone) sessionStorage.removeItem(SAVED);
        else setError(COPY[getLang()].cantResume);
        fresh();
        return;
      }
      setLang(r.data.lang);
      setCast(r.data.cast);
      setRevealed(r.data.votes.length);
      setVerdict(r.data.votes.length > 0);
      setView(r.data);
    });
    return () => { live = false; };
  }, []);

  /** One request per move, even if React runs the effect twice. */
  const once = useCallback((key: string, call: () => Promise<Result>) => {
    if (flight.current?.key !== key) {
      flight.current = { key, result: call() };
    }
    return flight.current.result;
  }, []);

  const modelMove =
    !view || stalled || talking !== null ? null
    : view.phase === "clues" && view.turnSeat !== HUMAN ? "clue"
    : view.phase === "guess" && verdict && !view.youAreImpostor ? "guess"
    : null;

  useEffect(() => {
    if (!modelMove || !view) return;
    let live = true;
    const { id } = view;
    const seat = modelMove === "clue" ? view.turnSeat! : view.impostor!;
    (async () => {
      const pause = wait(modelMove === "clue" ? 1000 : 2200);
      const r = await once(`${id}:${modelMove}:${view.turns.length}`, () => ask({ do: "model", id }));
      await pause;
      if (!live) return;
      if (!r.ok) { flight.current = null; setError(r.error); setStalled(true); return; }
      const said = modelMove === "clue" ? r.data.turns[view.turns.length]?.clue : r.data.guess;
      if (said) sound.voice(seat);
      sound.card();
      setTalking(seat);
      setView(r.data);
    })();
    return () => { live = false; };
  }, [modelMove, view, once]);

  // Let a clue land before the next player starts.
  useEffect(() => {
    if (talking === null) return;
    const t = setTimeout(() => {
      setTalking(null);
      if (view?.phase === "clues" && view.turnSeat === HUMAN) sound.yourTurn();
    }, view?.phase === "result" ? 1900 : 1200);
    return () => clearTimeout(t);
  }, [talking, view]);

  // Turn the votes over one at a time, then name the impostor.
  const ballots = view?.votes.length ?? 0;
  useEffect(() => {
    if (!ballots || verdict) return;
    if (revealed < ballots) {
      const t = setTimeout(() => { setRevealed((n) => n + 1); sound.token(); }, revealed === 0 ? 500 : 2300);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setVerdict(true), 2300);
    return () => clearTimeout(t);
  }, [ballots, revealed, verdict]);

  // A blurted word ends the game with no votes to turn over.
  const known = verdict || view?.outcome === "blurted";
  const over = view?.phase === "result" && known && talking === null;
  useEffect(() => {
    if (!over || !view) return;
    sessionStorage.removeItem(SAVED);
    const won = view.youAreImpostor === impostorWon(view.outcome);
    if (won) sound.win(); else sound.lose();
  }, [over, view]);

  /** A move by the player. Rejected input keeps the form open with the reason. */
  const act = useCallback(async (call: () => Promise<Result>, done?: (v: GameView) => void) => {
    const now = visit.current;
    openSound();
    setBusy(true);
    setError(null);
    const r = await call();
    if (now !== visit.current) return true;
    setBusy(false);
    if (!r.ok) { setError(r.error); return false; }
    setView(r.data);
    done?.(r.data);
    return true;
  }, []);

  const start = useCallback((next?: ModelKey[]) => {
    const seats = next ?? cast ?? drawCast();
    return act(() => ask({ do: "start", cast: seats }), (v) => {
      sessionStorage.setItem(SAVED, v.id);
      setCast(v.cast);
      setRevealed(0);
      setVerdict(false);
      setTalking(null);
      setStalled(false);
      sound.card();
      if (v.turnSeat === HUMAN) sound.yourTurn();
    });
  }, [act, cast]);

  const move = (m: Move, done?: () => void) => act(() => ask({ ...m, id: view!.id }), done);

  return {
    cast, view, talking, busy, error, stalled, revealed, verdict: known, over,
    start,
    newTable: () => start(drawCast()),
    clearError: () => setError(null),
    retry: () => { setError(null); setStalled(false); },
    leave: () => { visit.current++; setBusy(false); sessionStorage.removeItem(SAVED); setView(null); setError(null); setStalled(false); setTalking(null); },
    clue: (text: string) => move({ do: "clue", text }, () => sound.card()),
    vote: (seat: number) => move({ do: "vote", seat }),
    guess: (text: string) => move({ do: "guess", text }),
    skipVotes: () => { setRevealed(ballots); setVerdict(true); },
  };
}
