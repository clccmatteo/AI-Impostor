import { useEffect, useState } from "react";
import type { ModelKey } from "@/game/roster";
import { LANGS, type Lang } from "@/game/lang";
import type { StatsRow } from "@/game/api";
import { ask } from "./ask";
import { useCopy, type Copy } from "./copy";
import { useLang } from "./lang";
import { Lineup, PlayerIcon } from "./Lineup";
import { categories, standings, type Category } from "@/game/leaderboard";
import "./landing.css";

function Mask() {
  return (
    <svg viewBox="0 0 64 42" width="48" aria-hidden fill="currentColor">
      <path d="M1 8Q1 1 11 4Q32 10 53 4Q63 1 63 8C64 37 46 43 33 32Q32 31 31 32C18 43 0 37 1 8Z" />
      <path fill="var(--cream)" d="M10 15Q22 15 27 24Q14 29 10 15M54 15Q42 15 37 24Q50 29 54 15" />
    </svg>
  );
}

const symbols = {
  average: <path d="M3 19V12H7V19ZM10 19V5H14V19ZM17 19V9H21V19Z" fill="currentColor" />,
  points: <path d="M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z" />,
  bluff: <path d="M2 5Q12 9 22 5C22 18 17 20 12 15C7 20 2 18 2 5ZM6 10L9 12M18 10L15 12" />,
  vote: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12L11 15L16 9" />
    </>
  ),
};

function Crown() {
  return (
    <svg
      className="crown"
      viewBox="0 0 90 60"
      aria-hidden
      fill="#ffda45"
      stroke="#191b19"
      strokeWidth="4"
      strokeLinejoin="round"
    >
      <path d="M17 53L8 16L32 31L45 7L58 31L82 16L73 53Z" />
      <path d="M16 45H74" />
      {[8, 45, 82].map((x) => (
        <circle key={x} cx={x} cy={x === 45 ? 7 : 16} r="5" />
      ))}
    </svg>
  );
}

type Player = ReturnType<typeof standings>[number];
const nameOf = (player: Player, t: Copy) => (player.key ? player.name : t.humans);

function Podium({ winners, sort }: { winners: Player[]; sort: Category }) {
  const t = useCopy();
  return (
    <ol className="podium" aria-label={t.podium}>
      {winners.map((player) => (
        <li key={player.model} data-rank={player.rank}>
          <div className="champ">
            {player.rank === 1 && (
              <>
                <svg
                  className="rays"
                  viewBox="0 0 200 100"
                  fill="none"
                  strokeLinecap="round"
                  strokeWidth="6"
                  aria-hidden
                >
                  <path stroke="#ffda4f" d="M30 33l-13-9M24 55l-16 2M170 33l13-9M176 55l16 2" />
                  <path stroke="#ff9376" d="M42 14l-5-10M158 14l5-10M34 75l-8 9M166 75l8 9" />
                </svg>
                <Crown />
              </>
            )}
            <PlayerIcon model={player.key} />
          </div>
          <div className="step">
            <span className="place">
              <span className="unseen">{player.tied ? t.tied : t.rank}</span>
              {player.rank}
            </span>
            <strong>{nameOf(player, t)}</strong>
            <b>{t.decimal(player.display)}</b>
            <small>{player.result && t.ranks[sort].sample(player.result.part, player.result.whole)}</small>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Standings() {
  const t = useCopy();
  const [sort, setSort] = useState<Category>("average");
  const [rows, setRows] = useState<StatsRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (failed) return;
    let live = true;
    ask<StatsRow[]>({ do: "scores" }).then((r) => {
      if (!live) return;
      if (r.ok) setRows(r.data);
      else setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [failed]);

  const category = t.ranks[sort];
  const list = standings(rows ?? [], sort);
  const winners = list.slice(0, 3).filter((player) => player.rank !== null);
  const games = rows?.find((row) => row.player === "human")?.games ?? 0;
  return (
    <section id="leaderboard" className="standings" aria-labelledby="board-title">
      <div className="wrap">
        <h2 id="board-title">{t.leaderboard}</h2>
        <fieldset className="disciplines">
          <legend className="unseen">{t.rankBy}</legend>
          {categories.map((id) => (
            <label key={id}>
              <input type="radio" name="ranking" value={id} checked={sort === id} onChange={() => setSort(id)} />
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden
              >
                {symbols[id]}
              </svg>
              {t.ranks[id].label}
            </label>
          ))}
        </fieldset>
        <p className="explain" aria-live="polite">
          {category.hint}
        </p>
        {failed ? (
          <p role="alert">
            {t.scoresDown}{" "}
            <button className="plain" onClick={() => setFailed(false)}>
              {t.tryAgain}
            </button>
          </p>
        ) : !rows ? (
          <p role="status">{t.scoresLoading}</p>
        ) : !winners.length ? (
          <p className="no-results">
            {games ? t.noResults : t.noGames}
          </p>
        ) : (
          <>
            <Podium key={sort} winners={winners} sort={sort} />
            <ol className="runners" aria-label={t.others(category.label)}>
              {list.slice(winners.length).map((player) => (
                <li key={player.model}>
                  <span className="position">
                    <span className="unseen">{player.tied ? t.tied : t.rank}</span>
                    {player.rank ?? "—"}
                  </span>
                  <PlayerIcon model={player.key} />
                  <strong>{nameOf(player, t)}</strong>
                  <small className="version">
                    {player.key ? player.model.split("/")[1] : t.allHumans}
                  </small>
                  <span className="sample">{player.result ? t.ranks[sort].sample(player.result.part, player.result.whole) : t.unranked}</span>
                  <b>{t.decimal(player.display)}</b>
                </li>
              ))}
            </ol>
            <p className="board-note">
              {t.boardNote(games)}
            </p>
          </>
        )}
      </div>
    </section>
  );
}

type Props = {
  cast: ModelKey[] | null;
  busy: boolean;
  error: string | null;
  start: () => void;
  quiet: boolean;
  toggle: () => void;
  onLang: (lang: Lang) => void;
};
export function Landing({ cast, busy, error, start, quiet, toggle, onLang }: Props) {
  const t = useCopy();
  const lang = useLang();
  return (
    <div className="landing" id="top">
      <header>
        <a href="#top" className="brand">
          <Mask />
          AI Impostor
        </a>
        <nav>
          <a href="#rules">{t.howTo}</a>
          <a href="#leaderboard">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M6 3H18V9C18 19 6 19 6 9ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 16V21M7 21H17" />
            </svg>
            {t.leaderboard}
          </a>
          <fieldset className="langs">
            <legend className="unseen">{t.language}</legend>
            {LANGS.map((l) => (
              <label key={l}>
                <input type="radio" name="lang" checked={lang === l} onChange={() => onLang(l)} />
                <span aria-hidden>{l.toUpperCase()}</span>
                <span className="unseen" lang={l}>{l === "it" ? "Italiano" : "English"}</span>
              </label>
            ))}
          </fieldset>
          <button aria-label={t.mute} aria-pressed={quiet} onClick={toggle}>
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor" />
              <path d={quiet ? "M16 10L21 15M21 10L16 15" : "M16 9Q19 12 16 15M19 6Q25 12 19 18"} />
            </svg>
          </button>
        </nav>
      </header>
      <section className="cover">
        <h1 aria-label="Impostor">
          Imp
          <span className="spy">
            o<i />
            <i />
          </span>
          stor
        </h1>
        <p>
          {t.tagline[0]}
          <br />
          {t.tagline[1]}
        </p>
        <button className="deal" onClick={start} disabled={busy || !cast}>
          <svg width="20" height="22" viewBox="0 0 20 22" fill="currentColor" aria-hidden>
            <path d="M2 3Q2 0 5 2L18 10Q20 11 18 13L5 21Q2 22 2 19Z" />
          </svg>
          {busy ? t.dealing : t.play}
        </button>
        {error && (
          <p className="problem" role="alert">
            {error}
          </p>
        )}
        <Lineup cast={cast ?? ["deepseek", "claude", "gpt", "qwen", "mistral"]} />
      </section>
      <Standings />
      <section id="rules" className="wrap">
        <h2>{t.howTo}</h2>
        <ol>
          {t.rules.map(([title, text]) => (
            <li key={title}>
              <strong>{title}</strong> {text}
            </li>
          ))}
        </ol>
        <a href="#top">{t.backToTable}</a>
      </section>
      <footer>
        <span>
          {t.madeBy} <a href="https://matteocolucci.com/">Matteo Colucci</a> {t.madeFor}
        </span>
        <a href="https://github.com/clccmatteo/AI-Impostor">GitHub ↗</a>
      </footer>
    </div>
  );
}
