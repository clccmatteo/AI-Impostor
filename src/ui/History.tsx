"use client";

import { useEffect, useRef } from "react";
import { HUMAN, ROUNDS, seatCount, type GameView } from "@/game/rules";
import { nameAt } from "./names";
import { useCopy } from "./copy";
import { PlayerIcon } from "./Lineup";

/** Everything said so far. `revealed` and `verdict` keep it from running ahead of the table. */
export function History({ view, revealed, verdict, onClose }: {
  view: GameView; revealed: number; verdict: boolean; onClose: () => void;
}) {
  const t = useCopy();
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const seats = seatCount(view);
  const votes = view.votes.slice(0, revealed);
  const guess = verdict ? view.guess : null;
  const icon = (seat: number) => <PlayerIcon model={seat === HUMAN ? null : view.cast[seat - 1]} />;

  useEffect(() => { dialog.current?.showModal(); }, []);
  // The latest move is the one worth seeing first.
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [view.turns.length, votes.length, guess]);

  return (
    <dialog
      ref={dialog} className="history" aria-labelledby="history-title" onClose={onClose}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
    >
      <div className="history-sheet">
        <header>
          <h2 id="history-title">{t.historyTitle}</h2>
          <button className="plain" onClick={() => dialog.current?.close()}>{t.close}</button>
        </header>
        <div className="history-body" tabIndex={0} role="group" aria-labelledby="history-title">
          {!view.turns.length && <p>{t.historyEmpty}</p>}
          {Array.from({ length: ROUNDS }, (_, round) => {
            const turns = view.turns.slice(round * seats, (round + 1) * seats);
            return turns.length > 0 && (
              <section key={round}>
                <h3>{t.round(round + 1)}</h3>
                <ol>
                  {turns.map(({ seat, clue }) => (
                    <li key={seat} data-you={seat === HUMAN}>
                      {icon(seat)}
                      <span>{nameAt(view, seat, t)}</span>
                      <b data-passed={!clue}>{clue ?? t.passed}</b>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
          {votes.length > 0 && (
            <section>
              <h3>{t.votes}</h3>
              <ol className="history-votes">
                {votes.map(({ from, to, reason }) => (
                  <li key={from} data-you={from === HUMAN}>
                    {icon(from)}
                    <span>{nameAt(view, from, t)}</span>
                    {to === null ? <b data-passed>{t.abstained}</b> : (
                      <span className="target">
                        <span className="unseen">{t.votedFor}</span>
                        <svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M2 7H19M14 2L19 7L14 12" /></svg>
                        {icon(to)}<strong>{nameAt(view, to, t)}</strong>
                      </span>
                    )}
                    {reason && <q>{reason}</q>}
                  </li>
                ))}
              </ol>
            </section>
          )}
          {guess && (
            <section>
              <h3>{t.finalGuess}</h3>
              <ol><li>{icon(view.impostor!)}<span>{nameAt(view, view.impostor!, t)}</span><b>{guess}</b></li></ol>
            </section>
          )}
          <div ref={end} />
        </div>
      </div>
    </dialog>
  );
}
