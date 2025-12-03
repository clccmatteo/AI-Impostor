"use client";

import React from "react";
import { GameState, AgentState } from "@/types";
import { COMPANIES } from "@/lib/constants";
import { clsx } from "clsx";

interface ResultsPhaseProps {
  gameState: GameState;
  onPlayAgain: () => void;
}

export const ResultsPhase: React.FC<ResultsPhaseProps> = ({
  gameState,
  onPlayAgain,
}) => {
  const impostor = gameState.agents.find((a) => a.role === "impostor");
  const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);
  const playersWon = gameState.winningTeam === "players";

  // Calculate scores based on new logic (v2.0)
  const scores = gameState.agents.map((agent) => {
    const company = COMPANIES.find((c) => c.id === agent.company);
    const isImpostor = agent.role === "impostor";

    let points = 0;
    let reason = "";

    // Get voted_impostor status from agent (if available in gameState)
    const votedImpostor = (agent as any).votedImpostor || false;

    if (gameState.winningTeam === "impostor") {
      if (isImpostor) {
        // Impostor wins
        if (gameState.impostorGuess) {
          points = 2;
          reason = "🎯 Guessed the word! (+2)";
        } else {
          points = 3;
          reason = "🎭 Avoided detection! (+3)";
        }
      } else {
        // Player loses when impostor wins
        points = 0;
        reason = "😵 Fooled by impostor";
        if (votedImpostor) {
          points += 2;
          reason = "🗳️ Voted correctly (+2)";
        }
      }
    } else if (gameState.winningTeam === "players") {
      if (isImpostor) {
        // Impostor loses
        points = 0;
        reason = "🔍 Caught and failed";
      } else {
        // Player wins
        points = 1;
        reason = "🏆 Impostor caught (+1)";
        if (votedImpostor) {
          points += 2;
          reason = "🏆 Caught & voted! (+3)";
        }
      }
    }

    return {
      agent,
      company,
      points,
      reason,
      isImpostor,
      won:
        (gameState.winningTeam === "impostor" && isImpostor) ||
        (gameState.winningTeam === "players" && !isImpostor),
    };
  });

  // Sort by points descending
  scores.sort((a, b) => b.points - a.points);

  return (
    <div className="flex-1 flex flex-col items-center justify-start bg-linear-to-br from-slate-900 via-indigo-900 to-slate-900 p-8 overflow-auto">
      {/* Winner Banner */}
      <div
        className={clsx(
          "text-center mb-8 p-6 rounded-2xl",
          playersWon
            ? "bg-linear-to-r from-emerald-600 to-teal-600"
            : "bg-linear-to-r from-red-600 to-orange-600"
        )}
      >
        <h1 className="text-5xl font-bold text-white mb-2">
          {playersWon ? "🎉 PLAYERS WIN!" : "🎭 IMPOSTOR WINS!"}
        </h1>
        <p className="text-white/90 text-xl">
          {playersWon
            ? "The impostor has been caught!"
            : "The impostor fooled everyone!"}
        </p>
      </div>

      {/* Game Info Cards */}
      <div className="flex flex-wrap gap-4 justify-center mb-8">
        {/* Secret Word */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 min-w-[200px]">
          <p className="text-indigo-300 text-sm uppercase font-semibold mb-1">
            Secret Word
          </p>
          <p className="text-3xl font-bold text-white">
            {gameState.secretWord}
          </p>
          <p className="text-indigo-400 text-sm">
            Category: {gameState.wordCategory}
          </p>
        </div>

        {/* Impostor */}
        <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 min-w-[200px]">
          <p className="text-indigo-300 text-sm uppercase font-semibold mb-1">
            The Impostor Was
          </p>
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full"
              style={{ backgroundColor: impostorCompany?.color }}
            />
            <p className="text-2xl font-bold text-white">
              {impostorCompany?.name}
            </p>
          </div>
        </div>

        {/* Impostor Guess (if applicable) */}
        {gameState.impostorGuess && (
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 min-w-[200px]">
            <p className="text-indigo-300 text-sm uppercase font-semibold mb-1">
              Impostor's Guess
            </p>
            <p className="text-2xl font-bold text-white">
              "{gameState.impostorGuess}"
            </p>
            {(() => {
              // Use same normalization logic as actions.ts
              const normalizedGuess = gameState.impostorGuess
                ?.toLowerCase()
                .replace(/\s+/g, "");
              const normalizedSecret = gameState.secretWord
                .toLowerCase()
                .replace(/\s+/g, "");

              // Helper to check if strings are similar enough in length for substring match
              const areLengthsSimilar = (
                str1: string,
                str2: string,
                threshold = 0.85
              ) => {
                const minLen = Math.min(str1.length, str2.length);
                const maxLen = Math.max(str1.length, str2.length);
                return minLen / maxLen >= threshold;
              };

              const isCorrect =
                normalizedGuess === normalizedSecret ||
                (normalizedSecret.includes(normalizedGuess || "") &&
                  areLengthsSimilar(normalizedGuess || "", normalizedSecret)) ||
                ((normalizedGuess?.includes(normalizedSecret) ?? false) &&
                  areLengthsSimilar(normalizedGuess || "", normalizedSecret));

              return (
                <p
                  className={clsx(
                    "text-sm font-semibold",
                    isCorrect ? "text-green-400" : "text-red-400"
                  )}
                >
                  {isCorrect ? "✓ Correct!" : "✗ Wrong!"}
                </p>
              );
            })()}
          </div>
        )}
      </div>

      {/* Scoreboard */}
      <div className="w-full max-w-2xl bg-black/30 rounded-2xl p-6 mb-8">
        <h2 className="text-2xl font-bold text-white mb-4 text-center">
          📊 Final Scores
        </h2>
        <div className="space-y-3">
          {scores.map(
            ({ agent, company, points, reason, isImpostor, won }, index) => (
              <div
                key={agent.id}
                className={clsx(
                  "flex items-center justify-between p-3 rounded-xl transition-all",
                  won ? "bg-emerald-900/30" : "bg-red-900/20",
                  index === 0 && "ring-2 ring-yellow-500"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold text-white/50 w-8">
                    #{index + 1}
                  </span>
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: company?.color }}
                  >
                    {company?.name?.charAt(0)}
                  </div>
                  <div>
                    <p className="text-white font-semibold flex items-center gap-2">
                      {company?.name}
                      {isImpostor && (
                        <span className="text-xs bg-red-500 px-2 py-0.5 rounded-full">
                          IMPOSTOR
                        </span>
                      )}
                    </p>
                    <p className="text-indigo-300 text-sm">{reason}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-white">+{points}</p>
                  <p className="text-indigo-400 text-xs">points</p>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Clue History */}
      <div className="w-full max-w-2xl bg-black/20 rounded-xl p-4 mb-8">
        <h3 className="text-white font-semibold mb-3">📝 Clue History</h3>
        <div className="flex flex-wrap gap-2">
          {gameState.descriptions.map((desc, i) => {
            const agent = gameState.agents.find((a) => a.id === desc.agentId);
            const company = COMPANIES.find((c) => c.id === agent?.company);
            const isImpostorClue = agent?.role === "impostor";
            return (
              <span
                key={i}
                className={clsx(
                  "px-3 py-1 rounded-full text-sm border",
                  isImpostorClue
                    ? "bg-red-900/30 border-red-500/50 text-red-300"
                    : "bg-white/10 border-white/20 text-white"
                )}
              >
                <span style={{ color: company?.color }}>{company?.name}:</span>{" "}
                {desc.word}
              </span>
            );
          })}
        </div>
      </div>

      {/* Play Again Button */}
      <button
        onClick={onPlayAgain}
        className="px-8 py-4 bg-linear-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 rounded-full text-xl font-bold text-white shadow-lg transition-all hover:scale-105"
      >
        🎮 Play Again
      </button>
    </div>
  );
};
