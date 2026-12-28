"use client";

import { useEffect, useRef, useState } from "react";
import { ROSTER } from "@/game/roster";
import type { StatsRow } from "@/game/api";
import { ask } from "./ask";
import { COPY, useCopy } from "./copy";
import { getLang } from "./lang";

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");
const usd = (n: number) => `$${n < 0.1 ? n.toFixed(3).replace(/0$/, "") : n.toFixed(2)}`;

export function Scores({ onClose }: { onClose: () => void }) {
  const t = useCopy();
  const dialog = useRef<HTMLDialogElement>(null);
  const [rows, setRows] = useState<StatsRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
    let live = true;
    ask<StatsRow[]>({ do: "scores" }).then((r) => {
      if (!live) return;
      if (r.ok) setRows(r.data);
      else setError(COPY[getLang()].scoresFailed);
    });
    return () => { live = false; };
  }, []);

  const table = [{ id: "human", name: t.humans, about: "" }, ...ROSTER.map((c) => ({
    id: c.model, name: c.name,
    about: t.price(c.model.split("/")[1], t.decimal(usd(c.price.in)), t.decimal(usd(c.price.out))),
  }))]
    .map((p) => ({ ...p, s: rows?.find((r) => r.player === p.id) }))
    .sort((a, b) => (b.s ? b.s.points / b.s.games : -1) - (a.s ? a.s.points / a.s.games : -1));

  return (
    <dialog ref={dialog} className="scores" onClose={onClose} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
      <div className="sheet">
        <header>
          <h2>{t.scoresTitle}</h2>
          <button className="plain" onClick={() => dialog.current?.close()}>{t.close}</button>
        </header>
        <p>{t.scoresAbout}</p>
        {error && <p className="problem" role="alert">{error}</p>}
        <div className="scroll">
          <table>
            <thead><tr>{t.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
            <tbody>
              {table.map(({ id, name, about, s }) => (
                <tr key={id}>
                  <th scope="row">{name}{about && <small>{about}</small>}</th>
                  <td>{s?.games ?? (rows ? 0 : "")}</td>
                  <td>{s ? t.decimal((s.points / s.games).toFixed(1)) : rows ? "–" : ""}</td>
                  <td>{s ? percent(s.impostor_wins, s.impostor_games) : rows ? "–" : ""}</td>
                  <td>{s ? percent(s.correct_votes, s.votes) : rows ? "–" : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </dialog>
  );
}
