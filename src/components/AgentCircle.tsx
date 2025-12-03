"use client";

import { clsx } from "clsx";
import { useGame } from "@/context/GameContext";
import { COMPANIES } from "@/lib/constants";
import { Vote } from "@/types";
import { useState, useEffect } from "react";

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

// Base dimensions for the agent circle (desktop)
const BASE_WIDTH = 620;
const BASE_HEIGHT = 350;

export function AgentCircle({
  centerContent,
  selectedModels,
  onModelChange,
}: AgentCircleProps) {
  const { gameState, isProcessing, revealedVotes, showReveal } = useGame();
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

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

  // Shared Agent Card Component
  const renderAgentCard = (agent: (typeof agents)[0], index: number) => {
    const company = COMPANIES.find((c) => c.id === agent.company);
    const skinTone = SKIN_TONES[index % SKIN_TONES.length];
    const agentDescs = descriptions.filter((d) => d.agentId === agent.id);
    const lastWord = agentDescs[agentDescs.length - 1]?.word;
    const selectedModelId = gameState
      ? agent.model
      : selectedModels?.[company?.id || ""] || company?.model;
    const modelName =
      company?.availableModels.find((m) => m.id === selectedModelId)?.name ||
      selectedModelId;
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
    const isImpostor =
      agent.id === gameState?.impostorId || agent.role === "impostor";
    const shouldShowImpostorGlow =
      (showReveal || gameState?.phase === "result") && isImpostor;

    return (
      <div
        key={agent.id}
        className={clsx(
          "relative flex flex-col items-center",
          agent.status === "eliminated" && "opacity-40 grayscale",
          !gameState && "opacity-90"
        )}
      >
        {/* Speech Bubble - Mobile version */}
        {isMobile && lastWord && gameState?.phase === "describing" && (
          <div
            className={clsx(
              "absolute -top-6 left-1/2 -translate-x-1/2 speech-bubble text-[10px] font-semibold whitespace-nowrap z-50 px-2 py-1",
              isLatestWord && "animate-bounce"
            )}
          >
            "{lastWord}"
          </div>
        )}

        {/* Speech Bubble - Desktop version */}
        {!isMobile && lastWord && gameState?.phase === "describing" && (
          <div
            className={clsx(
              "absolute bottom-full mb-3 speech-bubble text-sm font-semibold whitespace-nowrap z-50",
              isLatestWord && "animate-bounce"
            )}
          >
            "{lastWord}"
          </div>
        )}

        {/* Vote Count Badge */}
        {gameState?.phase === "voting" && voteCount > 0 && (
          <div
            className={clsx(
              "absolute -top-1 -right-1 w-5 h-5 md:w-7 md:h-7 rounded-full flex items-center justify-center text-xs md:text-sm font-bold z-20 text-white",
              isLeading ? "bg-red-500 animate-pulse" : "bg-[#9b5de5]"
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
              className="absolute -inset-2 md:-inset-3 rounded-full animate-pulse opacity-60"
              style={{
                background: `radial-gradient(circle, ${company?.color}60 0%, transparent 70%)`,
              }}
            />
          )}

          <div className="relative">
            {/* Head */}
            <div
              className={clsx(
                "rounded-full mx-auto relative z-10 transition-transform duration-300 group-hover:-translate-y-1",
                isMobile ? "w-10 h-10" : "w-16 h-16"
              )}
              style={{
                backgroundColor: skinTone,
                boxShadow: shouldShowImpostorGlow
                  ? "0 0 15px rgba(239, 68, 68, 0.8), 0 0 30px rgba(239, 68, 68, 0.6), 0 0 45px rgba(239, 68, 68, 0.4)"
                  : undefined,
              }}
            >
              {/* Eyes */}
              <div
                className={clsx(
                  "absolute bg-gray-800 rounded-full",
                  isMobile
                    ? "top-4 left-2 w-1.5 h-1.5"
                    : "top-6 left-3.5 w-2.5 h-2.5"
                )}
              />
              <div
                className={clsx(
                  "absolute bg-gray-800 rounded-full",
                  isMobile
                    ? "top-4 right-2 w-1.5 h-1.5"
                    : "top-6 right-3.5 w-2.5 h-2.5"
                )}
              />
              {/* Smile */}
              <div
                className={clsx(
                  "absolute left-1/2 -translate-x-1/2 border-b-2 border-gray-700 rounded-b-full",
                  isMobile ? "bottom-2 w-3 h-1.5" : "bottom-3 w-5 h-2.5"
                )}
              />
              {/* Hair */}
              <div
                className={clsx(
                  "absolute left-1/2 -translate-x-1/2 rounded-t-full",
                  isMobile ? "-top-1 w-9 h-4" : "-top-1.5 w-14 h-7"
                )}
                style={{
                  backgroundColor: index % 2 === 0 ? "#4a3728" : "#2d1f14",
                  borderRadius: "50% 50% 0 0",
                }}
              />
            </div>

            {/* T-shirt body with company branding */}
            <div
              className={clsx(
                "rounded-b-3xl rounded-t-xl flex items-center justify-center transition-all duration-300 group-hover:scale-105",
                isMobile ? "w-14 h-8 -mt-1" : "w-24 h-14 -mt-2"
              )}
              style={{
                backgroundColor: company?.color,
                boxShadow: shouldShowImpostorGlow
                  ? `0 0 15px rgba(239, 68, 68, 0.8), 0 0 30px rgba(239, 68, 68, 0.6), 0 0 45px rgba(239, 68, 68, 0.4)`
                  : `0 4px 16px ${company?.color}50`,
              }}
            >
              <span
                className={clsx(
                  "text-white font-bold tracking-tight drop-shadow-md",
                  isMobile ? "text-[8px]" : "text-sm"
                )}
              >
                {company?.name}
              </span>
            </div>
          </div>
        </div>

        {/* Model + clue counter - only show once a game is active */}
        {gameState && (
          <div
            className={clsx(
              "text-gray-300 font-mono bg-black/30 rounded-full flex items-center gap-1",
              isMobile
                ? "mt-1 text-[8px] px-1.5 py-0.5 max-w-[80px]"
                : "mt-2 text-[10px] px-2 py-0.5 max-w-[140px]"
            )}
          >
            <span className="truncate">{modelName}</span>
            <span className="text-gray-500">•</span>
            <span
              className={clsx(
                isMobile ? "text-[7px]" : "text-[9px]",
                "text-gray-400"
              )}
            >
              {agent.descriptionCount}/2
            </span>
          </div>
        )}

        {/* Model Selection Dropdown - Only show when no game is active */}
        {!gameState && onModelChange && (
          <div className={clsx("relative", isMobile ? "mt-1" : "mt-2")}>
            <button
              onClick={() =>
                setOpenDropdown(openDropdown === agent.id ? null : agent.id)
              }
              className={clsx(
                "text-gray-300 font-mono bg-black/50 hover:bg-black/70 rounded-full flex items-center gap-1 transition-all border border-white/10 hover:border-white/20",
                isMobile ? "text-[8px] px-1.5 py-0.5" : "text-[10px] px-2 py-1"
              )}
              style={{ minWidth: isMobile ? "70px" : "90px" }}
            >
              <span
                className={clsx(
                  "truncate",
                  isMobile ? "max-w-[50px]" : "max-w-[70px]"
                )}
              >
                {company?.availableModels.find(
                  (m) =>
                    m.id === (selectedModels?.[company.id] || company.model)
                )?.name || "Select"}
              </span>
              <svg
                className={clsx(
                  "transition-transform",
                  isMobile ? "w-2 h-2" : "w-3 h-3",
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

            {/* Dropdown Menu - Opens ABOVE on mobile, below on desktop */}
            {openDropdown === agent.id && company && (
              <div
                className={`absolute left-1/2 -translate-x-1/2 z-[100] bg-gray-900/95 backdrop-blur-sm border border-white/20 rounded-lg shadow-xl overflow-hidden ${
                  isMobile ? "bottom-full mb-1" : "top-full mt-1"
                }`}
                style={{ minWidth: isMobile ? "120px" : "140px" }}
              >
                {company.availableModels.map((model) => (
                  <button
                    key={model.id}
                    onClick={() => {
                      onModelChange(company.id, model.id);
                      setOpenDropdown(null);
                    }}
                    className={clsx(
                      "w-full px-2 py-1 text-left hover:bg-white/10 transition-colors flex items-center gap-1",
                      isMobile ? "text-[9px]" : "text-[11px]",
                      (selectedModels?.[company.id] || company.model) ===
                        model.id
                        ? "text-white bg-white/5"
                        : "text-gray-400"
                    )}
                  >
                    {(selectedModels?.[company.id] || company.model) ===
                      model.id && <span className="text-green-400">✓</span>}
                    <span
                      className={clsx(
                        (selectedModels?.[company.id] || company.model) !==
                          model.id && "ml-3"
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
            <span
              className={clsx(
                isMobile ? "text-3xl" : "text-5xl",
                "drop-shadow-lg"
              )}
            >
              ❌
            </span>
          </div>
        )}
      </div>
    );
  };

  // =====================
  // MOBILE LAYOUT - Grid
  // =====================
  if (isMobile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-start overflow-visible px-3 py-4">
        {/* Center Content - At the top on mobile */}
        <div className="w-full mb-4">
          <div className="game-card p-3 text-center">
            {centerContent || (
              <>
                <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
                  Waiting
                </p>
                <p className="text-gray-500 italic text-xs">Start a game</p>
              </>
            )}
          </div>
        </div>

        {/* Agents Grid - 2 columns x 3 rows */}
        <div className="w-full grid grid-cols-2 gap-3">
          {agents.map((agent, index) => (
            <div
              key={agent.id}
              className="game-card p-3 flex flex-col items-center justify-center min-h-[120px]"
            >
              {renderAgentCard(agent, index)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =====================
  // DESKTOP LAYOUT - Semi-circle
  // =====================
  const numAgents = agents.length;
  const arcSpread = Math.PI;
  const arcStart = Math.PI + (Math.PI - arcSpread) / 2;

  return (
    <div className="flex-1 flex flex-col items-center justify-center overflow-visible px-4">
      {/* Semi-circle of character agents */}
      <div
        className="relative"
        style={{
          width: BASE_WIDTH,
          height: BASE_HEIGHT,
        }}
      >
        {agents.map((agent, index) => {
          // Base linear position along the semi-ellipse
          const tBase = numAgents > 1 ? index / (numAgents - 1) : 0.5;

          // Compress positions around center
          let t = tBase;
          const mid = 0.5;
          const dist = Math.abs(tBase - mid);
          if (dist < 0.3) {
            const factor = 0.8;
            t = mid + (tBase - mid) * factor;
          } else if (dist < 0.5) {
            const factor = 0.85;
            t = mid + (tBase - mid) * factor;
          }

          const angle = arcStart + t * arcSpread;
          const radiusX = 380;
          const radiusY = 180;
          const centerX = 310;
          const centerY = 320;

          const x = centerX + radiusX * Math.cos(angle);
          const y = centerY + radiusY * Math.sin(angle);

          return (
            <div
              key={agent.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500 z-10"
              style={{ left: x, top: y }}
            >
              {renderAgentCard(agent, index)}
            </div>
          );
        })}

        {/* Center Content */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2">
          <div className="game-card p-6 text-center min-w-[250px]">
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
