"use client";

import { useEffect, useRef, useState } from "react";
import { HUMAN, MAX_CLUE_LENGTH, ROUNDS, type GameView } from "@/game/rules";
import { nameAt } from "./Game";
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
  const box = useRef<HTMLFieldSetElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  if (busy) return <p className="line">Everyone is deciding.</p>;
  return (
    <form className="vote" onSubmit={(e) => { e.preventDefault(); if (picked) onVote(picked); }}>
      <fieldset ref={box} tabIndex={-1}>
        <legend>{view.youAreImpostor ? "Who do you want to blame?" : "Who doesn’t know the word?"}</legend>
        <div className="ballot">
          {view.cast.map((_, i) => {
            const seat = i + 1;
            return (
              <label key={seat} data-picked={picked === seat}>
                <input type="radio" name="vote" checked={picked === seat} onChange={() => onPick(seat)} />
                <strong>{nameAt(view, seat)}</strong>
                <span>{view.turns.filter((t) => t.seat === seat).map((t) => t.clue ?? "passed").join(", ")}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <button className="primary" disabled={!picked}>{picked ? `Vote for ${nameAt(view, picked)}` : "Pick a player"}</button>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </form>
  );
}

function headline(view: GameView): string {
  const who = nameAt(view, view.impostor!);
  if (view.youAreImpostor) {
    return { escaped: "You got away with it.", guessed: "They caught you, but you named the word.", caught: "They caught you." }[view.outcome!];
  }
  return { escaped: `${who} got away with it.`, guessed: `You caught ${who}, but it named the word.`, caught: `You caught ${who}.` }[view.outcome!];
}

function Result({ view, busy, problem, onAgain, onScores }: { view: GameView; busy: boolean; problem: string | null; onAgain: (fresh?: boolean) => void; onScores: () => void }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); }, []);
  const order = view.points!.map((p, seat) => ({ p, seat })).sort((a, b) => b.p - a.p);
  return (
    <section className="result" ref={box} tabIndex={-1} aria-labelledby="verdict">
      <h2 id="verdict">{headline(view)}</h2>
      <p>
        The word was <strong>{view.word}</strong>.
        {view.guess && <> {view.youAreImpostor ? "You" : nameAt(view, view.impostor!)} guessed <strong>{view.guess}</strong>.</>}
      </p>
      <ol>
        {order.map(({ p, seat }) => (
          <li key={seat}>
            <span>{nameAt(view, seat)}{seat === view.impostor && <em> impostor</em>}</span>
            <span>{p} {p === 1 ? "point" : "points"}</span>
          </li>
        ))}
      </ol>
      <div className="row">
        <button className="primary" disabled={busy} onClick={() => onAgain()}>{busy ? "Dealing the word…" : "Play again"}</button>
        <button className="plain" disabled={busy} onClick={() => onAgain(true)}>New opponents</button>
        <button className="plain" onClick={onScores}>Scores</button>
      </div>
      {problem && <p className="problem" role="alert">{problem}</p>}
    </section>
  );
}

/** The sentence at the bottom of the screen: whose move it is, or what was just said. */
function narration(game: GameHandle, view: GameView): string {
  const { talking, revealed, verdict } = game;
  if (talking !== null) {
    const name = nameAt(view, talking);
    if (view.phase === "result") return view.guess ? `${name} guesses “${view.guess}”.` : `${name} has no guess.`;
    const clue = view.turns.findLast((t) => t.seat === talking)?.clue;
    return clue ? `${name} says “${clue}”.` : `${name} didn’t answer and passes.`;
  }
  if (view.phase === "clues") return `${nameAt(view, view.turnSeat!)} is thinking.`;
  if (view.votes.length && !verdict) {
    const v = view.votes[revealed - 1];
    if (!v) return "The votes are in.";
    const target = v.to === null ? null : v.to === HUMAN ? "you" : nameAt(view, v.to);
    if (v.from === HUMAN) return `You vote for ${target}.`;
    if (!target) return `${nameAt(view, v.from)} abstains.`;
    return `${nameAt(view, v.from)} votes for ${target}.${v.reason ? ` “${v.reason}”` : ""}`;
  }
  if (view.phase === "guess") return `It’s ${nameAt(view, view.impostor!)}. One guess at the word can still win it.`;
  return "";
}

export function Hud({ game, view, picked, flat, onPick, onAgain, onScores }: {
  game: GameHandle; view: GameView; picked: number | null; flat: boolean;
  onPick: (seat: number) => void; onAgain: (fresh?: boolean) => void; onScores: () => void;
}) {
  const { talking, busy, error, stalled, verdict } = game;
  if (game.over) return <Result view={view} busy={busy} problem={error} onAgain={onAgain} onScores={onScores} />;

  const quietTable = talking === null && !stalled;
  const yourClue = quietTable && view.phase === "clues" && view.turnSeat === HUMAN;
  const yourVote = quietTable && view.phase === "vote";
  const yourGuess = quietTable && view.phase === "guess" && verdict && view.youAreImpostor;

  const spoken = stalled ? "" : yourVote ? (busy ? "Everyone is deciding." : "Time to vote.") : yourClue || yourGuess ? "Your turn." : narration(game, view);

  return (
    <>
      <p className="unseen" aria-live="polite">{spoken}</p>
      <ol className={flat ? "log" : "log unseen"} aria-label="Clues so far">
        {view.turns.map((t, i) => <li key={i}><strong>{nameAt(view, t.seat)}</strong> {t.clue ?? "passed"}</li>)}
      </ol>
      <div className="hud">
        <aside className="secret" data-impostor={view.youAreImpostor}>
          {view.youAreImpostor
            ? <><span>You’re the</span><strong>Impostor</strong><span>Category: {view.category}</span></>
            : <><span>The word is</span><strong>{view.word}</strong><span>Category: {view.category}</span></>}
        </aside>
        <div className="move">
          {stalled ? (
            <div className="line"><p role="alert">{error}</p><button className="primary" onClick={game.retry}>Try again</button></div>
          ) : yourClue ? (
            <WordForm
              key={view.turns.length} label={`Your clue, round ${view.round} of ${ROUNDS}`} button="Say it"
              hint={view.youAreImpostor ? "Blend in: match what the others said." : "Show you know the word without giving it away."}
              busy={busy} problem={error} maxLength={MAX_CLUE_LENGTH} onSend={game.clue}
            />
          ) : yourGuess ? (
            <WordForm label="They caught you. Name the word and you still win." button="Guess" hint={`Category: ${view.category}`} busy={busy} problem={error} maxLength={60} onSend={game.guess} />
          ) : yourVote ? (
            <VoteForm view={view} picked={picked} busy={busy} problem={error} onPick={onPick} onVote={game.vote} />
          ) : (
            <div className="line">
              <p>{narration(game, view)}</p>
              {view.votes.length > 0 && !verdict && <button className="plain" onClick={game.skipVotes}>Show all votes</button>}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
