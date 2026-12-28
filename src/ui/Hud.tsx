"use client";

import { useEffect, useRef, useState } from "react";
import { HUMAN, MAX_CLUE_LENGTH, ROUNDS, type GameView } from "@/game/rules";
import { useCopy, type Copy } from "./copy";
import { PlayerIcon } from "./Lineup";
import { nameAt } from "./names";
import type { useGame } from "./useGame";

type GameHandle = ReturnType<typeof useGame>;

function WordForm({ label, button, hint, busy, problem, maxLength, onSend }: {
  label: string; button: string; hint?: string; busy: boolean; problem: string | null; maxLength: number;
  onSend: (text: string) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);
  return (
    <form className="say" onSubmit={async (e) => {
      e.preventDefault();
      if (!text.trim() || busy) return;
      if (!(await onSend(text))) input.current?.select();
    }}>
      <label htmlFor="say">{label}</label>
      <div className="row">
        <input
          id="say" ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={maxLength}
          autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="send"
          aria-invalid={!!problem} aria-describedby="say-note"
        />
        <button className="primary" disabled={busy || !text.trim()}>{button}</button>
      </div>
      <p id="say-note" className={problem ? "problem" : "hint"} role={problem ? "alert" : undefined}>{problem ?? hint}</p>
    </form>
  );
}

function VoteForm({ view, picked, busy, problem, onPick, onVote }: {
  view: GameView; picked: number | null; busy: boolean; problem: string | null; onPick: (s: number) => void; onVote: (s: number) => void;
}) {
  const t = useCopy();
  const box = useRef<HTMLFieldSetElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  if (busy) return <p className="line">{t.deciding}</p>;
  return (
    <form className="vote" onSubmit={(e) => { e.preventDefault(); if (picked) onVote(picked); }}>
      <fieldset ref={box} tabIndex={-1}>
        <legend>{view.youAreImpostor ? t.blameWho : t.accuseWho}</legend>
        <div className="ballot">
          {view.cast.map((_, i) => {
            const seat = i + 1;
            return (
              <label key={seat} data-picked={picked === seat}>
                <input type="radio" name="vote" checked={picked === seat} onChange={() => onPick(seat)} />
                <PlayerIcon model={view.cast[i]} />
                <strong>{nameAt(view, seat, t)}</strong>
                <span>{view.turns.filter((turn) => turn.seat === seat).map((turn) => turn.clue ?? t.passed).join(", ")}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <button className="primary" disabled={!picked}>{picked ? t.voteFor(nameAt(view, picked, t)) : t.pickPlayer}</button>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </form>
  );
}

const headline = (view: GameView, t: Copy) =>
  (view.youAreImpostor ? t.youEnded : t.theyEnded(nameAt(view, view.impostor!, t)))[view.outcome!];

function Result({ view, busy, problem, onAgain, onScores }: { view: GameView; busy: boolean; problem: string | null; onAgain: (fresh?: boolean) => void; onScores: () => void }) {
  const t = useCopy();
  const box = useRef<HTMLElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  const order = view.points!.map((p, seat) => ({ p, seat })).sort((a, b) => b.p - a.p);
  return (
    <section className="result" ref={box} tabIndex={-1} aria-labelledby="verdict">
      <h2 id="verdict">{headline(view, t)}</h2>
      <p>
        {t.wordWas} <strong>{view.word}</strong>.
        {view.guess && <> {view.youAreImpostor ? t.youGuessed : t.theyGuessed(nameAt(view, view.impostor!, t))} <strong>{view.guess}</strong>.</>}
      </p>
      <ol>
        {order.map(({ p, seat }) => (
          <li key={seat}>
            <span>{nameAt(view, seat, t)}{seat === view.impostor && <em> {t.impostor.toLowerCase()}</em>}</span>
            <span>{t.points(p)}</span>
          </li>
        ))}
      </ol>
      <div className="row">
        <button className="primary" disabled={busy} onClick={() => onAgain()}>{busy ? t.dealingWord : t.playAgain}</button>
        <button className="plain" disabled={busy} onClick={() => onAgain(true)}>{t.newOpponents}</button>
        <button className="plain" onClick={onScores}>{t.scores}</button>
      </div>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </section>
  );
}

/** The sentence at the bottom of the screen: whose move it is, or what was just said. */
function narration(game: GameHandle, view: GameView, t: Copy): string {
  const { talking, revealed, verdict } = game;
  if (talking !== null) {
    const name = nameAt(view, talking, t);
    if (view.phase === "result" && view.outcome !== "blurted") return view.guess ? t.guesses(name, view.guess) : t.noGuess(name);
    const clue = view.turns.findLast((turn) => turn.seat === talking)?.clue;
    return clue ? t.says(name, clue) : t.passes(name);
  }
  if (view.phase === "clues") return t.thinking(nameAt(view, view.turnSeat!, t));
  if (view.votes.length && !verdict) {
    const v = view.votes[revealed - 1];
    if (!v) return t.votesIn;
    const name = nameAt(view, v.from, t);
    if (v.to === null) return t.abstains(name);
    if (v.from === HUMAN) return t.youVote(nameAt(view, v.to, t));
    return t.votesFor(name, v.to === HUMAN ? null : nameAt(view, v.to, t), v.reason);
  }
  if (view.phase === "guess") return t.itsThem(nameAt(view, view.impostor!, t));
  return "";
}

export function Hud({ game, view, picked, flat, onPick, onAgain, onScores }: {
  game: GameHandle; view: GameView; picked: number | null; flat: boolean;
  onPick: (seat: number) => void; onAgain: (fresh?: boolean) => void; onScores: () => void;
}) {
  const t = useCopy();
  const { talking, busy, error, stalled, verdict } = game;
  if (game.over) return <Result view={view} busy={busy} problem={error} onAgain={onAgain} onScores={onScores} />;

  const quietTable = talking === null && !stalled;
  const yourClue = quietTable && view.phase === "clues" && view.turnSeat === HUMAN;
  const yourVote = quietTable && view.phase === "vote";
  const yourGuess = quietTable && view.phase === "guess" && verdict && view.youAreImpostor;

  const spoken = stalled ? "" : yourVote ? (busy ? t.deciding : t.timeToVote) : yourClue || yourGuess ? t.yourTurn : narration(game, view, t);

  return (
    <>
      <p className="unseen" aria-live="polite">{spoken}</p>
      <ol className={flat ? "log" : "log unseen"} aria-label={t.cluesSoFar}>
        {view.turns.map((turn, i) => <li key={i}><strong>{nameAt(view, turn.seat, t)}</strong> {turn.clue ?? t.passed}</li>)}
      </ol>
      <div className="hud">
        <aside className="secret" data-impostor={view.youAreImpostor}>
          {view.youAreImpostor
            ? <><span>{t.youreThe}</span><strong>{t.impostor}</strong><span>{t.category(view.category)}</span></>
            : <><span>{t.theWordIs}</span><strong>{view.word}</strong><span>{t.category(view.category)}</span></>}
        </aside>
        <div className="move">
          {stalled ? (
            <div className="line"><p role="alert">{error}</p><button className="primary" onClick={game.retry}>{t.tryAgain}</button></div>
          ) : yourClue ? (
            <WordForm
              key={view.turns.length} label={t.yourClue(view.round, ROUNDS)} button={t.sayIt}
              hint={view.youAreImpostor ? t.bluffHint : t.clueHint}
              busy={busy} problem={error} maxLength={MAX_CLUE_LENGTH} onSend={game.clue}
            />
          ) : yourGuess ? (
            <WordForm label={t.caughtGuess} button={t.guess} hint={t.category(view.category)} busy={busy} problem={error} maxLength={60} onSend={game.guess} />
          ) : yourVote ? (
            <VoteForm view={view} picked={picked} busy={busy} problem={error} onPick={onPick} onVote={game.vote} />
          ) : (
            <div className="line">
              <p>{narration(game, view, t)}</p>
              {view.votes.length > 0 && !verdict && <button className="plain" onClick={game.skipVotes}>{t.showVotes}</button>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
