"use client";

import { useEffect, useRef } from "react";
import { useGame } from "@/context/GameContext";
import { AgentCircle, ProgressBar } from "@/components";
import { processTurn, TurnResult } from "@/lib/actions";
import { GAME_CONFIG } from "@/lib/constants";

export default function DescribingPhase() {
  const {
    gameId,
    gameState,
    isAutoPlaying,
    isProcessing,
    isPaused,
    setIsAutoPlaying,
    setIsProcessing,
    abortControllerRef,
    addLog,
    refetch,
  } = useGame();

  const hasInitialized = useRef(false);
  const loggedDescriptions = useRef<Set<string>>(new Set());

  // Auto-start on first load if game is fresh
  useEffect(() => {
    // Mark as initialized once we have valid game state (before checking isAutoPlaying)
    // This prevents the effect from re-running when isAutoPlaying toggles
    if (gameState?.phase === "describing" && !hasInitialized.current) {
      hasInitialized.current = true;
      
      // Only auto-start if not already auto-playing and it's a fresh game (few or no clues)
      if (
        !isAutoPlaying &&
        gameState.descriptions.length < GAME_CONFIG.MAX_CLUES &&
        gameState.descriptions.length < 2
      ) {
        addLog({
          type: "system",
          title: "Auto-Play Started",
          content: "Generating clues automatically...",
        });
        setIsAutoPlaying(true);
      }
    }
  }, [gameState?.phase, gameState?.descriptions.length, isAutoPlaying, setIsAutoPlaying, addLog]);

  // Auto-play loop
  useEffect(() => {
    let timeout: NodeJS.Timeout;

    const step = async () => {
      if (
        !gameId ||
        !gameState ||
        gameState.phase !== "describing" ||
        !isAutoPlaying ||
        isPaused ||
        isProcessing
      )
        return;

      if (gameState.descriptions.length >= GAME_CONFIG.MAX_CLUES) {
        addLog({
          type: "system",
          title: "Clue Phase Complete",
          content: `All ${GAME_CONFIG.MAX_CLUES} clues have been given. Moving to voting phase.`,
        });
        setIsAutoPlaying(false);
        return;
      }

      try {
        setIsProcessing(true);
        abortControllerRef.current = new AbortController();
        const turnResult = await processTurn(gameId, true); // autoTransition = true for auto-play
        
        // Log the turn with real prompts from the server
        if (turnResult) {
          addLog({
            type: "agent",
            agentCompany: turnResult.agentCompany,
            agentColor: turnResult.agentColor,
            title: `${turnResult.agentCompany} gave a clue`,
            content: `Word: "${turnResult.word}"`,
            systemPrompt: turnResult.systemPrompt,
            userPrompt: turnResult.userPrompt,
            response: turnResult.rawResponse,
          });
        }
        
        await refetch();
      } catch (e) {
        if ((e as Error).name !== "AbortError") {
          console.error("Turn error:", e);
          addLog({
            type: "error",
            title: "Error",
            content: `Turn processing failed: ${(e as Error).message}`,
          });
        }
        setIsAutoPlaying(false);
      } finally {
        setIsProcessing(false);
      }
    };

    if (
      isAutoPlaying &&
      !isPaused &&
      !isProcessing &&
      gameState?.phase === "describing"
    ) {
      timeout = setTimeout(step, GAME_CONFIG.TURN_DELAY_MS);
    }

    return () => {
      clearTimeout(timeout);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [
    isAutoPlaying,
    isPaused,
    isProcessing,
    gameId,
    gameState?.phase,
    gameState?.descriptions.length,
    addLog,
    setIsAutoPlaying,
    setIsProcessing,
    abortControllerRef,
    refetch,
  ]);

  // Track logged descriptions to avoid duplicates (used for page refresh scenarios)
  useEffect(() => {
    if (!gameState?.descriptions.length) return;
    // Just track IDs to prevent duplicate logging on page refresh
    gameState.descriptions.forEach((desc) => {
      loggedDescriptions.current.add(desc.id);
    });
  }, [gameState?.descriptions]);

  const centerContent = (
    <>
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
        Latest Clue
      </p>
      {gameState && gameState.descriptions.length > 0 ? (
        <p className="text-2xl font-black text-[#00f5d4]">
          "{gameState.descriptions[gameState.descriptions.length - 1].word}"
        </p>
      ) : (
        <p className="text-gray-500 italic">Waiting...</p>
      )}
    </>
  );

  return (
    <>
      <ProgressBar />
      <AgentCircle centerContent={centerContent} />
    </>
  );
}
