"use client";

import React from "react";
import { GameState, AgentState } from "@/types";
import { COMPANIES } from "@/lib/constants";
import { clsx } from "clsx";

interface RoundInfoSidebarProps {
  gameState: GameState | null;
}

const PHASE_INFO = {
  setup: { label: "Setup", icon: "⚙️", color: "bg-slate-500" },
  describing: { label: "Describing", icon: "💬", color: "bg-blue-500" },
  voting: { label: "Voting", icon: "🗳️", color: "bg-purple-500" },
  guessing: { label: "Final Guess", icon: "🎯", color: "bg-amber-500" },
  result: { label: "Results", icon: "🏆", color: "bg-emerald-500" },
};

export const RoundInfoSidebar: React.FC<RoundInfoSidebarProps> = ({
  gameState,
}) => {
  const phase = gameState?.phase || "setup";
  const phaseInfo = PHASE_INFO[phase];

  // Get next agent to speak (in describing phase)
  const getNextSpeaker = (): AgentState | null => {
    if (!gameState || phase !== "describing") return null;
    const aliveAgents = gameState.agents.filter((a) => a.status === "alive");
    const sorted = [...aliveAgents].sort((a, b) => {
      if (a.descriptionCount !== b.descriptionCount) {
        return a.descriptionCount - b.descriptionCount;
      }
      return a.company.localeCompare(b.company);
    });
    return sorted[0] || null;
  };

  const nextSpeaker = getNextSpeaker();
  const nextSpeakerCompany = nextSpeaker
    ? COMPANIES.find((c) => c.id === nextSpeaker.company)
    : null;

  // Calculate progress
  const totalDescriptions = gameState?.descriptions.length || 0;
  const targetDescriptions = (gameState?.agents.length || 6) * 2; // 2 rounds
  const progress = Math.min((totalDescriptions / targetDescriptions) * 100, 100);

  return (
    <aside className="w-72 border-l border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 hidden md:flex flex-col overflow-y-auto">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">📋</span>
        <h2 className="font-bold text-lg text-slate-800">Game Info</h2>
      </div>

      {/* Phase Card */}
      <div
        className={clsx(
          "p-4 rounded-xl text-white mb-4",
          phaseInfo.color
        )}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="text-2xl">{phaseInfo.icon}</span>
          <span className="font-bold text-lg">{phaseInfo.label}</span>
        </div>
        <p className="text-white/80 text-sm">
          {phase === "setup" && "Initializing game..."}
          {phase === "describing" && "Agents are giving clues"}
          {phase === "voting" && "Agents are voting"}
          {phase === "guessing" && "Impostor is guessing the word"}
          {phase === "result" && "Game complete!"}
        </p>
      </div>

      {/* Round Info */}
      {gameState && (
        <div className="space-y-3">
          {/* Round Number */}
          <div className="bg-white rounded-lg p-3 border border-slate-100 shadow-sm">
            <p className="text-xs text-slate-500 uppercase font-semibold mb-1">
              Round
            </p>
            <p className="text-2xl font-bold text-slate-800">
              {gameState.round}
            </p>
          </div>

          {/* Category (hidden word hint) */}
          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg p-3 border border-indigo-100">
            <p className="text-xs text-indigo-600 uppercase font-semibold mb-1">
              Category
            </p>
            <p className="text-lg font-bold text-indigo-800">
              {gameState.wordCategory || "???"}
            </p>
          </div>

          {/* Progress (describing phase) */}
          {phase === "describing" && (
            <div className="bg-white rounded-lg p-3 border border-slate-100 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs text-slate-500 uppercase font-semibold">
                  Progress
                </p>
                <span className="text-xs text-slate-600">
                  {totalDescriptions}/{targetDescriptions} clues
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Next Speaker */}
          {phase === "describing" && nextSpeaker && (
            <div className="bg-white rounded-lg p-3 border border-slate-100 shadow-sm">
              <p className="text-xs text-slate-500 uppercase font-semibold mb-2">
                Next Speaker
              </p>
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                  style={{ backgroundColor: nextSpeakerCompany?.color }}
                >
                  {nextSpeakerCompany?.name?.charAt(0)}
                </div>
                <span className="font-medium text-slate-700">
                  {nextSpeakerCompany?.name}
                </span>
              </div>
            </div>
          )}

          {/* Players Alive */}
          <div className="bg-white rounded-lg p-3 border border-slate-100 shadow-sm">
            <p className="text-xs text-slate-500 uppercase font-semibold mb-2">
              Agents
            </p>
            <div className="flex flex-wrap gap-1">
              {gameState.agents.map((agent) => {
                const company = COMPANIES.find((c) => c.id === agent.company);
                return (
                  <div
                    key={agent.id}
                    className={clsx(
                      "w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold transition-all",
                      agent.status === "eliminated" && "opacity-30 grayscale"
                    )}
                    style={{ backgroundColor: company?.color }}
                    title={`${company?.name} - ${agent.status}`}
                  >
                    {agent.status === "eliminated" ? "×" : company?.name?.charAt(0)}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Clue Count per Agent */}
          {phase === "describing" && (
            <div className="bg-white rounded-lg p-3 border border-slate-100 shadow-sm">
              <p className="text-xs text-slate-500 uppercase font-semibold mb-2">
                Clues Given
              </p>
              <div className="space-y-1">
                {gameState.agents
                  .filter((a) => a.status === "alive")
                  .map((agent) => {
                    const company = COMPANIES.find((c) => c.id === agent.company);
                    return (
                      <div key={agent.id} className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: company?.color }}
                        />
                        <span className="text-xs text-slate-600 flex-1">
                          {company?.name}
                        </span>
                        <span className="text-xs font-mono text-slate-800">
                          {agent.descriptionCount}/2
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tips */}
      <div className="mt-auto pt-4 border-t border-slate-100">
        <p className="text-xs text-slate-400 text-center italic">
          {phase === "describing" &&
            "Watch for vague or generic clues - that might be the impostor!"}
          {phase === "voting" && "Who gave the most suspicious clues?"}
          {phase === "guessing" && "Can the impostor deduce the word from the clues?"}
          {phase === "result" && "Check the clue history to see who fooled who!"}
          {phase === "setup" && "A new game is about to begin..."}
        </p>
      </div>
    </aside>
  );
};

