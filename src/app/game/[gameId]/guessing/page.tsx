"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useGame } from "@/context/GameContext";
import { AgentCircle, ProgressBar } from "@/components";
import { processImpostorGuess, updatePlayerStats } from "@/lib/actions";
import { COMPANIES } from "@/lib/constants";

export default function GuessingPhase() {
  const router = useRouter();
  const {
    gameId,
    gameState,
    setGameState,
    setIsProcessing,
    addLog,
    refetch,
  } = useGame();

  // Use refs only - no state updates that would cause re-render and cleanup
  const hasTriggeredRef = useRef(false);
  const timeoutIdRef = useRef<NodeJS.Timeout | null>(null);
  
  const impostor = gameState?.agents.find((a) => a.role === "impostor");
  const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);

  // Auto-trigger guessing - use refs to avoid cleanup clearing the timeout
  useEffect(() => {
    console.log("[Guessing] Effect running:", {
      phase: gameState?.phase,
      hasTriggered: hasTriggeredRef.current,
      gameId,
      impostorCompany: impostorCompany?.name,
      agentsCount: gameState?.agents?.length,
      impostor: impostor?.id,
    });

    // Check all conditions - only use refs for tracking
    const conditions = {
      phaseIsGuessing: gameState?.phase === "guessing",
      notTriggered: !hasTriggeredRef.current,
      hasGameId: !!gameId,
      hasImpostorCompany: !!impostorCompany,
      noGuessYet: !gameState?.impostorGuess,
    };
    console.log("[Guessing] Conditions:", conditions);

    // Skip if guess was already processed AND we're on result phase
    if (gameState?.impostorGuess && gameState?.phase === "result") {
      console.log("[Guessing] Guess exists and game completed, skipping...");
      return;
    }

    if (
      gameState?.phase === "guessing" &&
      !hasTriggeredRef.current &&
      gameId &&
      impostorCompany
    ) {
      // Mark as triggered immediately with ref (no re-render)
      hasTriggeredRef.current = true;
      console.log("[Guessing] Conditions met, setting up guess...");
      
      const handleGuess = async () => {
        console.log("[Guessing] handleGuess executing...");
        setIsProcessing(true);

        // Check if guess already exists (page refresh scenario)
        const isExistingGuess = !!gameState?.impostorGuess;

        addLog({
          type: "system",
          title: "🎯 Final Guess",
          content: isExistingGuess 
            ? `${impostorCompany.name}'s guess was already recorded. Retrieving results...`
            : `${impostorCompany.name} is analyzing all clues to guess the secret word...`,
        });

        try {
          console.log("[Guessing] Calling processImpostorGuess...");
          // This will return cached data if guess already exists
          const result = await processImpostorGuess(gameId);
          console.log("[Guessing] Got result:", result);
          
          const isCached = result.systemPrompt.includes("already recorded");

          // Immediately update local state with the impostor guess to ensure it's available
          setGameState((prev) => prev ? {
            ...prev,
            impostorGuess: result.guess,
            winningTeam: result.correct ? "impostor" : "players",
          } : null);

          // Log the guess with full prompts
          addLog({
            type: "guess",
            title: `${result.impostorCompany} guessed${isCached ? " (cached)" : ""}`,
            content: `Guessed: "${result.guess}"`,
            agentCompany: result.impostorCompany,
            agentColor: result.impostorColor,
            systemPrompt: result.systemPrompt,
            userPrompt: result.userPrompt,
            response: result.rawResponse,
          });

          if (result.correct) {
            addLog({
              type: "result",
              title: "🎯 Correct Guess!",
              content: `The impostor guessed "${result.guess}" correctly! The secret word was "${result.secretWord}". Impostor wins!`,
              agentCompany: result.impostorCompany,
              agentColor: result.impostorColor,
            });
          } else {
            addLog({
              type: "result",
              title: "❌ Wrong Guess!",
              content: `The impostor guessed "${result.guess}" but the secret word was "${result.secretWord}". Players win!`,
              agentCompany: result.impostorCompany,
              agentColor: result.impostorColor,
            });
          }

          await updatePlayerStats(gameId);
          await refetch();
          
          console.log("[Guessing] Navigating to result...");
          setTimeout(() => {
            router.push(`/game/${gameId}/result`);
          }, 2000);
        } catch (e) {
          console.error("[Guessing] Error:", e);
          addLog({
            type: "error",
            title: "Guess Error",
            content: (e as Error).message,
          });
          // Allow retry on error
          hasTriggeredRef.current = false;
        } finally {
          setIsProcessing(false);
        }
      };
      
      // Execute immediately (no timeout to avoid cleanup issues)
      console.log("[Guessing] Executing handleGuess immediately...");
      handleGuess();
    }
    
    // No cleanup needed since we're not using setTimeout anymore
  }, [gameState?.phase, gameState?.agents, gameId, setGameState, setIsProcessing, addLog, refetch, impostorCompany, router]);

  const centerContent = (
    <>
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
        Final Guess
      </p>
      <p className="text-2xl">🎯</p>
    </>
  );

  return (
    <>
      <ProgressBar />
      <AgentCircle centerContent={centerContent} />
    </>
  );
}
