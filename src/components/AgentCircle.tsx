"use client";

import { clsx } from "clsx";
import { useGame } from "@/context/GameContext";
import { COMPANIES } from "@/lib/constants";
import { Vote } from "@/types";
import { useState } from "react";

interface AgentCircleProps {
  centerContent?: React.ReactNode;
  selectedModels?: Record<string, string>;
  onModelChange?: (companyId: string, model: string) => void;
}

// Character skin tones for diversity
const SKIN_TONES = [
  "#F5D0C5",
  "#D4A574",
  "#8D5524",
  "#C68642",
  "#E0AC69",
  "#6B4423",
];

export function AgentCircle({
  centerContent,
  selectedModels,
  onModelChange,
}: AgentCircleProps) {
  const { gameState, isProcessing, revealedVotes, showReveal } = useGame();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Get vote counts
  const voteCounts: Record<string, number> = {};
  gameState?.agents.forEach((a) => (voteCounts[a.id] = 0));
  gameState?.votes.slice(0, revealedVotes).forEach((v: Vote) => {
    if (voteCounts[v.votedId] !== undefined) voteCounts[v.votedId]++;
  });
  const maxVotes = Math.max(...Object.values(voteCounts), 0);

  // Use placeholder agents when no game state
  const agents =
    gameState?.agents ||
    COMPANIES.map((c, i) => ({
      id: c.id,
      company: c.id,
      role: "player" as const,
      status: "alive" as const,
      descriptionCount: 0,
      votesReceived: 0,
      model: selectedModels?.[c.id] || c.model,
      displayOrder: i,
    }));

  const descriptions = gameState?.descriptions || [];
  const lastDescription = descriptions[descriptions.length - 1];

  // Elliptical semi-arc configuration - characters in a flattened ellipse
  const numAgents = agents.length;
  const arcSpread = Math.PI; // full 180° semi-ellipse so extremes go further left/right
  const arcStart = Math.PI + (Math.PI - arcSpread) / 2; // Center the arc

  return (
    <div className="flex-1 flex flex-col items-center justify-center overflow-visible">
      {/* Semi-circle of character agents */}
      <div className="relative w-[620px] h-[350px]">
        {agents.map((agent, index) => {
          // Base linear position along the semi-ellipse (0 = far left, 1 = far right)
          const tBase = numAgents > 1 ? index / (numAgents - 1) : 0.5;

          // Slightly compress positions around the center so the 4 central agents are closer
          let t = tBase;
          const mid = 0.5;
          const dist = Math.abs(tBase - mid);
          if (dist < 0.3) {
            const factor = 0.8; // < 1 => pull towards center
            t = mid + (tBase - mid) * factor;
          } else if (dist < 0.5) {
            const factor = 0.85; // < 1 => pull towards center
            t = mid + (tBase - mid) * factor;
          }

          const angle = arcStart + t * arcSpread;

          // Elliptical radius: much wider on X, flatter on Y so outer agents shift more left/right
          // while staying roughly aligned vertically.
          const radiusX = 380; // Horizontal radius (stronger spread left/right)
          const radiusY = 180; // Vertical radius (flatter, less vertical movement)
          const centerX = 330;
          const centerY = 320; // Position center near bottom so arc goes up

          const x = centerX + radiusX * Math.cos(angle);
          const y = centerY + radiusY * Math.sin(angle);

          const company = COMPANIES.find((c) => c.id === agent.company);
          const skinTone = SKIN_TONES[index % SKIN_TONES.length];
          const agentDescs = descriptions.filter((d) => d.agentId === agent.id);
          const lastWord = agentDescs[agentDescs.length - 1]?.word;
          const selectedModelId = gameState
            ? agent.model
            : selectedModels?.[company?.id || ""] || company?.model;
          const modelName =
            company?.availableModels.find((m) => m.id === selectedModelId)
              ?.name || selectedModelId;
          const isLatestWord =
            lastDescription &&
            lastDescription.agentId === agent.id &&
            lastDescription.word === lastWord;
          const isActive =
            isProcessing &&
            gameState &&
            agent.descriptionCount ===
              Math.min(...gameState.agents.map((a) => a.descriptionCount));
          const voteCount = voteCounts[agent.id] || 0;
          const isLeading = voteCount === maxVotes && maxVotes > 0;

          return (
            <div
              key={agent.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500 z-10"
              style={{ left: x, top: y }}
            >
              <div
                className={clsx(
                  "relative flex flex-col items-center",
                  agent.status === "eliminated" && "opacity-40 grayscale",
                  !gameState && "opacity-90"
                )}
              >
                {/* Speech Bubble */}
                {lastWord && gameState?.phase === "describing" && (
                  <div
                    className={clsx(
                      "absolute bottom-full mb-3 speech-bubble text-sm font-semibold whitespace-nowrap z-30",
                      isLatestWord && "animate-bounce"
                    )}
                  >
                    "{lastWord}"
                  </div>
                )}

                {/* Vote Count Badge - left side for first 3 agents, right side for last 3 */}
                {gameState?.phase === "voting" && voteCount > 0 && (
                  <div
                    className={clsx(
                      "absolute -top-2 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold z-20 text-white",
                      isLeading ? "bg-red-500 animate-pulse" : "bg-[#9b5de5]",
                      index < 3 ? "-left-2" : "-right-2"
                    )}
                  >
                    {voteCount}
                  </div>
                )}

                {/* Character Avatar */}
                <div className="relative group">
                  {/* Glow ring when active */}
                  {isActive && (
                    <div
                      className="absolute -inset-3 rounded-full animate-pulse opacity-60"
                      style={{
                        background: `radial-gradient(circle, ${company?.color}60 0%, transparent 70%)`,
                      }}
                    />
                  )}

                  {/* Check if this agent is the impostor and should show glow */}
                  {(() => {
                    const isImpostor =
                      agent.id === gameState?.impostorId ||
                      agent.role === "impostor";
                    const shouldShowImpostorGlow =
                      (showReveal || gameState?.phase === "result") &&
                      isImpostor;

                    return (
                      <div className="relative">
                        {/* Head */}
                        <div
                          className="w-16 h-16 rounded-full mx-auto relative z-10 transition-transform duration-300 group-hover:-translate-y-1"
                          style={{
                            backgroundColor: skinTone,
                            boxShadow: shouldShowImpostorGlow
                              ? "0 0 15px rgba(239, 68, 68, 0.8), 0 0 30px rgba(239, 68, 68, 0.6), 0 0 45px rgba(239, 68, 68, 0.4)"
                              : undefined,
                          }}
                        >
                          {/* Eyes */}
                          <div className="absolute top-6 left-3.5 w-2.5 h-2.5 bg-gray-800 rounded-full" />
                          <div className="absolute top-6 right-3.5 w-2.5 h-2.5 bg-gray-800 rounded-full" />
                          {/* Smile */}
                          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-5 h-2.5 border-b-2 border-gray-700 rounded-b-full" />
                          {/* Hair */}
                          <div
                            className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-14 h-7 rounded-t-full"
                            style={{
                              backgroundColor:
                                index % 2 === 0 ? "#4a3728" : "#2d1f14",
                              borderRadius: "50% 50% 0 0",
                            }}
                          />
                        </div>

                        {/* T-shirt body with company branding */}
                        <div
                          className="w-24 h-14 -mt-2 rounded-b-3xl rounded-t-xl flex items-center justify-center transition-all duration-300 group-hover:scale-105"
                          style={{
                            backgroundColor: company?.color,
                            boxShadow: shouldShowImpostorGlow
                              ? `0 0 15px rgba(239, 68, 68, 0.8), 0 0 30px rgba(239, 68, 68, 0.6), 0 0 45px rgba(239, 68, 68, 0.4)`
                              : `0 6px 24px ${company?.color}50`,
                          }}
                        >
                          <span className="text-white text-sm font-bold tracking-tight drop-shadow-md">
                            {company?.name}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Model + clue counter - only show once a game is active */}
                {gameState && (
                  <div className="mt-2 text-[10px] text-gray-300 font-mono bg-black/30 px-2 py-0.5 rounded-full flex items-center gap-1 max-w-[140px]">
                    <span className="truncate">{modelName}</span>
                    <span className="text-gray-500">•</span>
                    <span className="text-[9px] text-gray-400">
                      {agent.descriptionCount}/2
                    </span>
                  </div>
                )}

                {/* Model Selection Dropdown - Only show when no game is active */}
                {!gameState && onModelChange && (
                  <div className="mt-2 relative">
                    <button
                      onClick={() =>
                        setOpenDropdown(
                          openDropdown === agent.id ? null : agent.id
                        )
                      }
                      className="text-[10px] text-gray-300 font-mono bg-black/50 hover:bg-black/70 px-2 py-1 rounded-full flex items-center gap-1 transition-all border border-white/10 hover:border-white/20"
                      style={{ minWidth: "90px" }}
                    >
                      <span className="truncate max-w-[70px]">
                        {company?.availableModels.find(
                          (m) =>
                            m.id ===
                            (selectedModels?.[company.id] || company.model)
                        )?.name || "Select"}
                      </span>
                      <svg
                        className={clsx(
                          "w-3 h-3 transition-transform",
                          openDropdown === agent.id && "rotate-180"
                        )}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </button>

                    {/* Dropdown Menu */}
                    {openDropdown === agent.id && company && (
                      <div
                        className="absolute top-full mt-1 left-1/2 -translate-x-1/2 z-50 bg-gray-900/95 backdrop-blur-sm border border-white/20 rounded-lg shadow-xl overflow-hidden"
                        style={{ minWidth: "140px" }}
                      >
                        {company.availableModels.map((model) => (
                          <button
                            key={model.id}
                            onClick={() => {
                              onModelChange(company.id, model.id);
                              setOpenDropdown(null);
                            }}
                            className={clsx(
                              "w-full px-3 py-1.5 text-[11px] text-left hover:bg-white/10 transition-colors flex items-center gap-2",
                              (selectedModels?.[company.id] ||
                                company.model) === model.id
                                ? "text-white bg-white/5"
                                : "text-gray-400"
                            )}
                          >
                            {(selectedModels?.[company.id] || company.model) ===
                              model.id && (
                              <span className="text-green-400">✓</span>
                            )}
                            <span
                              className={clsx(
                                (selectedModels?.[company.id] ||
                                  company.model) !== model.id && "ml-4"
                              )}
                            >
                              {model.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Eliminated Overlay */}
                {agent.status === "eliminated" && (
                  <div className="absolute inset-0 flex items-center justify-center z-20">
                    <span className="text-5xl drop-shadow-lg">❌</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Center Content */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
          <div className="game-card p-6 text-center">
            {centerContent || (
              <>
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                  Waiting
                </p>
                <p className="text-gray-500 italic">Start a game</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
