"use client";

import { clsx } from "clsx";
import { useGame } from "@/context/GameContext";
import { GamePhase } from "@/types";

const PHASE_CONFIG: Record<GamePhase, { label: string; icon: string; class: string }> = {
  setup: { label: "Setup", icon: "⚙️", class: "phase-setup" },
  describing: { label: "Clue Phase", icon: "💬", class: "phase-describing" },
  voting: { label: "Voting", icon: "🗳️", class: "phase-voting" },
  guessing: { label: "Final Guess", icon: "🎯", class: "phase-guessing" },
  result: { label: "Results", icon: "🏆", class: "phase-result" },
};

export function Header() {
  const {
    gameState,
    showLeaderboard,
    setShowLeaderboard,
    showActivityLog,
    setShowActivityLog,
  } = useGame();

  return (
    <header className="shrink-0 flex items-center justify-between px-6 py-3 glass border-b border-white/10">
      <div className="flex items-center gap-4">
        {/* Leaderboard Toggle - moved to left side */}
        <button
          onClick={() => setShowLeaderboard(!showLeaderboard)}
          className={clsx(
            "btn-secondary text-sm transition-all duration-200",
            showLeaderboard && "border-[#fee440] text-[#fee440] bg-[#fee440]/10"
          )}
          title={showLeaderboard ? "Hide Leaderboard" : "Show Leaderboard"}
        >
          {showLeaderboard ? "◀" : "🏆"} Leaderboard
        </button>

        <div className="h-6 w-px bg-white/10" />

        <h1 className="text-xl font-black tracking-tight">
          <span className="bg-linear-to-r from-[#00f5d4] via-[#00bbf9] to-[#9b5de5] bg-clip-text text-transparent">
            AI IMPOSTOR
          </span>
        </h1>
      </div>

      <div className="flex items-center gap-3">
        {gameState ? (
          <div className={clsx("phase-badge", PHASE_CONFIG[gameState.phase].class)}>
            <span>{PHASE_CONFIG[gameState.phase].icon}</span>
            <span>{PHASE_CONFIG[gameState.phase].label}</span>
          </div>
        ) : (
          <div className="phase-badge phase-setup">
            <span>⏳</span>
            <span>Waiting</span>
          </div>
        )}

        <div className="h-6 w-px bg-white/10" />

        {/* Activity Log Toggle */}
        <button
          onClick={() => setShowActivityLog(!showActivityLog)}
          className={clsx(
            "btn-secondary text-sm transition-all duration-200",
            showActivityLog && "border-[#00f5d4] text-[#00f5d4] bg-[#00f5d4]/10"
          )}
          title={showActivityLog ? "Hide Activity Log" : "Show Activity Log"}
        >
          Activity Log {showActivityLog ? "▶" : "📋"}
        </button>
      </div>
    </header>
  );
}
