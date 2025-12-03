"use client";

import { useEffect, useRef } from "react";
import { useGame } from "@/context/GameContext";
import { AgentCircle } from "@/components";
import { COMPANIES } from "@/lib/constants";

export default function ResultPhase() {
  const { gameState, refetch } = useGame();
  const retryCountRef = useRef(0);
  const maxRetries = 10; // Max 10 retries (5 seconds total)

  // Find the impostor agent
  const impostorAgent = gameState?.agents.find(
    (agent) => agent.id === gameState?.impostorId
  );
  const impostorCompany = COMPANIES.find(
    (c) => c.id === impostorAgent?.company
  );

  // Determine if impostor was caught (needs to guess)
  const impostorWasCaught = impostorAgent?.status === "eliminated";

  // Refetch game state when the result page loads to ensure impostorGuess is available
  useEffect(() => {
    let isMounted = true;
    let timeoutId: NodeJS.Timeout | null = null;

    const doRefetch = async () => {
      if (!isMounted) return;

      console.log("[Result] Refetching... attempt", retryCountRef.current + 1);
      await refetch();

      // If impostor was caught but we don't have the guess yet, retry a few times
      if (
        impostorWasCaught &&
        !gameState?.impostorGuess &&
        retryCountRef.current < maxRetries
      ) {
        retryCountRef.current += 1;
        timeoutId = setTimeout(doRefetch, 500);
      } else if (retryCountRef.current >= maxRetries) {
        console.log("[Result] Max retries reached, stopping polling");
      }
    };

    // Initial refetch
    doRefetch();

    return () => {
      isMounted = false;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [refetch, impostorWasCaught, gameState?.impostorGuess]);

  // Helper to check if strings are similar enough in length for substring match
  const areLengthsSimilar = (str1: string, str2: string, threshold = 0.85) => {
    const minLen = Math.min(str1.length, str2.length);
    const maxLen = Math.max(str1.length, str2.length);
    return minLen / maxLen >= threshold;
  };

  // Determine the win condition
  const impostorGuessedCorrectly = (() => {
    if (!gameState?.impostorGuess || !gameState.secretWord) return false;
    
    const normalizedGuess = gameState.impostorGuess.toLowerCase().replace(/\s+/g, "");
    const normalizedSecret = gameState.secretWord.toLowerCase().replace(/\s+/g, "");
    
    return (
      normalizedGuess === normalizedSecret ||
      (normalizedSecret.includes(normalizedGuess) && areLengthsSimilar(normalizedGuess, normalizedSecret)) ||
      (normalizedGuess.includes(normalizedSecret) && areLengthsSimilar(normalizedGuess, normalizedSecret))
    );
  })();

  // Determine the outcome message
  const getOutcomeMessage = () => {
    if (gameState?.winningTeam === "players") {
      if (impostorWasCaught && !impostorGuessedCorrectly) {
        return "Impostor caught & failed to guess!";
      }
      return "Players Win!";
    } else {
      if (impostorGuessedCorrectly) {
        return "Impostor guessed correctly!";
      }
      if (!impostorWasCaught) {
        return "Impostor avoided detection!";
      }
      return "Impostor Wins!";
    }
  };

  const centerContent = (
    <div className="flex flex-col items-center justify-center text-center px-6">
      {/* Winner announcement */}
      <h2
        className={`text-2xl font-black mb-2 uppercase tracking-wide text-nowrap ${
          gameState?.winningTeam === "impostor"
            ? "text-red-500"
            : "text-green-500"
        }`}
        style={
          gameState?.winningTeam === "impostor"
            ? {
                textShadow:
                  "0 0 10px rgba(239, 68, 68, 0.8), 0 0 20px rgba(239, 68, 68, 0.6), 0 0 30px rgba(239, 68, 68, 0.4)",
              }
            : {
                textShadow:
                  "0 0 10px rgba(34, 197, 94, 0.8), 0 0 20px rgba(34, 197, 94, 0.6), 0 0 30px rgba(34, 197, 94, 0.4)",
              }
        }
      >
        {gameState?.winningTeam === "players"
          ? "🏆 Players Win!"
          : "🎭 Impostor Wins!"}
      </h2>

      {/* Outcome description */}
      <p className="text-sm text-gray-400 mb-6">{getOutcomeMessage()}</p>

      {/* 3 columns layout */}
      <div className="grid grid-cols-3 gap-16 w-full">
        {/* Column 1: Impostor */}
        <div className="flex flex-col items-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
            Impostor
          </p>
          <p
            className="text-base font-bold"
            style={{ color: impostorCompany?.color || "#ef4444" }}
          >
            {impostorCompany?.name || impostorAgent?.company || "Unknown"}
          </p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            {impostorAgent?.model || "Unknown"}
          </p>
          {impostorWasCaught && (
            <span className="text-[10px] text-red-400 mt-1 text-nowrap">
              🔍 Caught!
            </span>
          )}
        </div>

        {/* Column 2: Secret Word */}
        <div className="flex flex-col items-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
            Secret Word
          </p>
          <p className="text-base font-bold text-[#fee440]">
            {gameState?.secretWord}
          </p>
          <p className="text-[10px] text-gray-500 mt-0.5">
            {gameState?.wordCategory}
          </p>
        </div>

        {/* Column 3: Impostor's Guess */}
        <div className="flex flex-col items-center">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-1">
            Impostor Guess
          </p>
          <p
            className={`text-base font-bold ${
              gameState?.impostorGuess
                ? impostorGuessedCorrectly
                  ? "text-green-400"
                  : "text-red-400"
                : "text-gray-600"
            }`}
          >
            {gameState?.impostorGuess || "—"}
          </p>
          {gameState?.impostorGuess && (
            <span className="text-[10px] mt-1">
              {impostorGuessedCorrectly ? "✅ Correct!" : "❌ Wrong!"}
            </span>
          )}
          {!gameState?.impostorGuess && !impostorWasCaught && (
            <span className="text-[10px] text-gray-500 mt-1">Not needed</span>
          )}
        </div>
      </div>
    </div>
  );

  return <AgentCircle centerContent={centerContent} />;
}
