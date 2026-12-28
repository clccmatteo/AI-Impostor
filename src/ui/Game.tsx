"use client";

import dynamic from "next/dynamic";
import { impostorWon } from "@/game/rules";
import { Component, useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { SceneState } from "@/scene/TableScene";
import { Landing } from "./Landing";
import { COPY } from "./copy";
import { History } from "./History";
import { Hud } from "./Hud";
import { setLang, useLang } from "./lang";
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

const icon = {
  width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true,
} as const;

export function Game() {
  const game = useGame();
  const { view, cast, talking, revealed, verdict, busy, over } = game;
  const [picked, setPicked] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [scores, setScores] = useState(false);
  const [history, setHistory] = useState(false);
  const still = useStill();
  const lang = useLang();
  const t = COPY[lang];

  useEffect(() => { setMuted(quiet); }, [quiet]);
  // The page is served in English; the 3D cards read the language from here too.
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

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
      escaped: impostorWon(view?.outcome ?? null),
      aside: !!over, still,
    };
  }, [cast, view, revealed, verdict, talking, voting, busy, picked, over, still]);

  const begin = (fresh = false) => { setPicked(null); void (fresh ? game.newTable() : game.start()); };

  return (
    <main className="stage" data-ready={ready || flat} data-seated={!!view}>
      <title>{t.title}</title>
      <div className="scene">
        {scene && (view || busy) && (
          <SceneBoundary onFail={() => setFlat(true)}>
            <TableScene state={scene} onPick={pick} onReady={() => setReady(true)} />
          </SceneBoundary>
        )}
      </div>

      {!view && <Landing cast={cast} busy={busy} error={game.error} start={() => begin()} quiet={quiet} toggle={() => setQuiet(q => !q)} onLang={(l) => { game.clearError(); setLang(l); }} />}

      {view && <Hud game={game} view={view} picked={picked} onPick={pick} flat={flat} onAgain={begin} onScores={() => setScores(true)} />}

      {view && (
        <div className="corner">
          <button className="plain" onClick={() => setHistory(true)}>
            <svg {...icon}><path d="M4 5H20M4 12H20M4 19H13" /></svg>
            {t.history}
          </button>
          <button className="plain square" aria-label={quiet ? t.soundOn : t.soundOff} onClick={() => setQuiet((q) => !q)}>
            <svg {...icon}>
              <path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor" />
              <path d={quiet ? "M16 9L22 15M22 9L16 15" : "M16 9Q19 12 16 15M19 6Q25 12 19 18"} />
            </svg>
          </button>
          <button className="plain" onClick={() => { setReady(false); game.leave(); }}>
            <svg {...icon}><path d="M10 4H4V20H10M9 12H21M16 7L21 12L16 17" /></svg>
            {t.leave}
          </button>
        </div>
      )}
      {view && history && (
        <History
          view={view} revealed={revealed} verdict={verdict}
          onClose={() => { setHistory(false); document.getElementById("say")?.focus({ preventScroll: true }); }}
        />
      )}
      {scores && <Scores onClose={() => setScores(false)} />}
    </main>
  );
}
