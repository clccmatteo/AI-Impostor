"use client";

import { useGame } from "@/context/GameContext";
import { COMPANIES, GAME_CONFIG } from "@/lib/constants";

// Eye Icon SVG component
function EyeIcon({ isOpen }: { isOpen: boolean }) {
  if (isOpen) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

export function ProgressBar() {
  const { gameState, revealedVotes, showReveal, setShowReveal } = useGame();

  if (!gameState || gameState.phase === "result") {
    return null;
  }

  const showClueProgress = gameState.phase === "describing";
  const showVoteProgress = gameState.phase === "voting";
  
  const clueProgress = showClueProgress
    ? (gameState.descriptions.length / GAME_CONFIG.MAX_CLUES) * 100
    : 100;
  
  const totalAgents = gameState.agents.filter(a => a.status === "alive").length;
  const voteProgress = showVoteProgress
    ? (revealedVotes / totalAgents) * 100
    : 0;

  const impostor = gameState.agents.find((a) => a.role === "impostor");
  const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);

  return (
    <div className="shrink-0 mb-4">
      <div className="flex items-center gap-4">
        {/* Clue Progress Section */}
        {showClueProgress && (
          <div className="flex-1 min-w-[180px]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-gray-400">Clue Progress</span>
              <span className="text-xs font-mono text-[#00f5d4]">
                {gameState.descriptions.length}/{GAME_CONFIG.MAX_CLUES}
              </span>
            </div>
            <div className="progress-bar h-1.5">
              <div className="progress-fill" style={{ width: `${clueProgress}%` }} />
            </div>
          </div>
        )}

        {/* Vote Progress Section */}
        {showVoteProgress && (
          <div className="flex-1 min-w-[180px]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-gray-400">Voting Progress</span>
              <span className="text-xs font-mono text-[#f15bb5]">
                {revealedVotes}/{totalAgents} votes
              </span>
            </div>
            <div className="progress-bar h-1.5">
              <div 
                className="progress-fill" 
                style={{ 
                  width: `${voteProgress}%`,
                  background: 'linear-gradient(90deg, #f15bb5, #9b5de5)'
                }} 
              />
            </div>
          </div>
        )}

        {/* Secret Word Banner */}
        <div
          className="shrink-0 glass rounded-lg px-3 py-2 flex items-center gap-3"
          style={{
            background:
              "linear-gradient(135deg, rgba(241, 91, 181, 0.1), rgba(155, 93, 229, 0.1))",
            border: "1px solid rgba(241, 91, 181, 0.25)",
          }}
        >
          {/* Category - Always visible */}
          <div className="text-center">
            <p className="text-[9px] text-gray-400 uppercase tracking-wider leading-tight">
              Category
            </p>
            <p className="text-xs font-semibold text-[#00bbf9] whitespace-nowrap">
              {gameState.wordCategory}
            </p>
          </div>

          <div className="w-px h-6 bg-white/20" />

          {/* Secret Word */}
          <div className="text-center min-w-[70px]">
            <p className="text-[9px] text-gray-400 uppercase tracking-wider leading-tight">
              Secret Word
            </p>
            {showReveal ? (
              <p className="text-xs font-black text-[#fee440] whitespace-nowrap">
                {gameState.secretWord}
              </p>
            ) : (
              <p className="text-xs font-mono text-gray-500 tracking-wider">
                ••••••
              </p>
            )}
          </div>

          <div className="w-px h-6 bg-white/20" />

          {/* Impostor */}
          <div className="text-center min-w-[70px]">
            <p className="text-[9px] text-gray-400 uppercase tracking-wider leading-tight">
              Impostor
            </p>
            {showReveal ? (
              <div className="flex items-center justify-center gap-1">
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: impostorCompany?.color }}
                />
                <p
                  className="text-xs font-bold whitespace-nowrap"
                  style={{ color: impostorCompany?.color }}
                >
                  {impostorCompany?.name}
                </p>
              </div>
            ) : (
              <p className="text-xs font-mono text-gray-500 tracking-wider">
                ••••••
              </p>
            )}
          </div>

          <div className="w-px h-6 bg-white/20" />

          {/* Eye Toggle Button */}
          <button
            onClick={() => setShowReveal(!showReveal)}
            className="p-1.5 rounded-md transition-all duration-200 hover:scale-110"
            style={{
              background: showReveal
                ? "rgba(254, 228, 64, 0.2)"
                : "rgba(255, 255, 255, 0.1)",
              border: showReveal
                ? "1px solid rgba(254, 228, 64, 0.4)"
                : "1px solid rgba(255, 255, 255, 0.2)",
              color: showReveal ? "#fee440" : "#9ca3af",
            }}
            title={showReveal ? "Hide secret info" : "Reveal secret info"}
          >
            <EyeIcon isOpen={showReveal} />
          </button>
        </div>
      </div>
    </div>
  );
}
