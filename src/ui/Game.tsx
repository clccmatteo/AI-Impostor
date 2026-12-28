"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { contestant } from "@/game/roster";
import { HUMAN, type GameView } from "@/game/rules";
import type { SceneState } from "@/scene/TableScene";
import { Hud } from "./Hud";
import { Scores } from "./Scores";
import { setMuted } from "./sound";
import { useGame } from "./useGame";

const TableScene = dynamic(() => import("@/scene/TableScene"), { ssr: false });

/** If WebGL is missing or breaks, the game carries on as text. */
class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const motionQuery = "(prefers-reduced-motion: reduce)";
const useStill = () => useSyncExternalStore(
  (cb) => { const m = matchMedia(motionQuery); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
  () => matchMedia(motionQuery).matches,
  () => false,
);

export const nameAt = (view: Pick<GameView, "cast">, seat: number) => (seat === HUMAN ? "You" : contestant(view.cast[seat - 1]).name);

export function Game() {
  const game = useGame();
  const { view, cast, talking, revealed, verdict, busy, over } = game;
  const [picked, setPicked] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [scores, setScores] = useState(false);
  const still = useStill();

  useEffect(() => { setMuted(quiet); }, [quiet]);

  const voting = view?.phase === "vote" && talking === null;
  const pick = useCallback((seat: number) => setPicked(seat), []);

  const scene = useMemo<SceneState | null>(() => {
    if (!cast) return null;
    const tokens = Array(cast.length + 1).fill(0);
    view?.votes.slice(0, revealed).forEach((v) => { if (v.to !== null) tokens[v.to]++; });
    const speaker = view && !verdict && view.votes.length ? view.votes[revealed - 1]?.from ?? null : null;
    const active = talking ?? speaker ?? (view?.phase === "guess" ? view.impostor : view?.turnSeat) ?? null;
    return {
      cast, seated: !!view, turns: view?.turns ?? [], active,
      activity: active === null ? null : talking !== null || speaker !== null ? "talking" : "thinking",
      picking: !!voting && !busy, picked: voting ? picked : null, tokens,
      impostor: verdict ? view?.impostor ?? null : null,
      escaped: view?.outcome === "escaped" || view?.outcome === "guessed",
      aside: !!over, still,
    };
  }, [cast, view, revealed, verdict, talking, voting, busy, picked, over, still]);

  const begin = (fresh = false) => { setPicked(null); void (fresh ? game.newTable() : game.start()); };

  return (
    <main className="stage" data-ready={ready || flat} data-seated={!!view}>
      <div className="scene">
        {scene && (
          <SceneBoundary onFail={() => setFlat(true)}>
            <TableScene state={scene} onPick={pick} onReady={() => setReady(true)} />
          </SceneBoundary>
        )}
      </div>

      {!view && (
        <section className="intro">
          <h1>Impostor</h1>
          <p>A word game against five AIs. Everyone gets the same secret word except one player, who has to fake it. Give one-word clues, then vote. The faker might be you.</p>
          <div className="row">
            <button className="primary" onClick={() => begin()} disabled={busy || !cast}>{busy ? "Dealing the word…" : "Sit down and play"}</button>
            <button className="plain" onClick={() => setScores(true)}>Players and scores</button>
          </div>
          {game.error && <p className="problem" role="alert">{game.error}</p>}
        </section>
      )}

      {view && <Hud game={game} view={view} picked={picked} onPick={pick} flat={flat} onAgain={begin} onScores={() => setScores(true)} />}

      {view && (
        <div className="corner">
          <button className="plain" aria-pressed={quiet} onClick={() => setQuiet((q) => !q)}>{quiet ? "Sound off" : "Sound on"}</button>
          <button className="plain" onClick={game.leave}>Leave</button>
        </div>
      )}
      {scores && <Scores onClose={() => setScores(false)} />}
    </main>
  );
}
