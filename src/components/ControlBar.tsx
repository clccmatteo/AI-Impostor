"use client";

import { useRouter, usePathname } from "next/navigation";
import { useGame } from "@/context/GameContext";
import {
  processTurn,
  transitionToVoting,
  processVoteResult,
  processImpostorGuess,
  updatePlayerStats,
} from "@/lib/actions";
import { COMPANIES, GAME_CONFIG } from "@/lib/constants";
import { useRef, useEffect } from "react";
import {
  SkipForward,
  Play,
  Square,
  Vote,
  RefreshCw,
  ChevronRight,
} from "lucide-react";

export function ControlBar() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    gameId,
    gameState,
    isAutoPlaying,
    isProcessing,
    showVoteResults,
    setIsAutoPlaying,
    setIsProcessing,
    addLog,
    refetch,
    resetGameState,
  } = useGame();

  const hasStartedVoting = useRef(false);
  const hasTriggeredGuess = useRef(false);

  // Reset refs when phase changes
  useEffect(() => {
    if (gameState?.phase === "describing") {
      hasStartedVoting.current = false;
      hasTriggeredGuess.current = false;
    }
  }, [gameState?.phase]);

  const impostor = gameState?.agents.find((a) => a.role === "impostor");
  const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);

  // === DESCRIBING PHASE HANDLERS ===
  const handleNextStep = async () => {
    if (!gameId || isProcessing || isAutoPlaying) return;

    if (
      gameState?.phase === "describing" &&
      gameState.descriptions.length < GAME_CONFIG.MAX_CLUES
    ) {
      setIsProcessing(true);
      try {
        const turnResult = await processTurn(gameId, false); // autoTransition = false for manual step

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
        addLog({
          type: "error",
          title: "Error",
          content: `Step failed: ${(e as Error).message}`,
        });
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleGoToVoting = async () => {
    if (!gameId || isProcessing) return;
    setIsProcessing(true);
    try {
      await transitionToVoting(gameId);
      await refetch();
    } catch (e) {
      addLog({
        type: "error",
        title: "Error",
        content: `Failed to go to voting: ${(e as Error).message}`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAutoPlay = () => {
    setIsAutoPlaying(!isAutoPlaying);
  };

  // === VOTING PHASE HANDLERS ===
  const handleProcessVoteResults = async () => {
    if (!gameId || isProcessing) return;
    setIsProcessing(true);

    try {
      const result = await processVoteResult(gameId);

      if (result.eliminatedAgent) {
        const wasImpostor = result.eliminatedAgent.isImpostor;
        addLog({
          type: "result",
          title: `${result.eliminatedAgent.company} Eliminated!`,
          content: wasImpostor
            ? "🎭 They were THE IMPOSTOR!"
            : "😱 They were innocent...",
        });
      }

      // If impostor was caught, process the guess immediately here
      // This avoids race conditions with the guessing page
      if (result.impostorCaught) {
        addLog({
          type: "system",
          title: "🎯 Final Guess",
          content: `${
            impostorCompany?.name || "Impostor"
          } is analyzing all clues to guess the secret word...`,
        });

        try {
          console.log("[ControlBar] Processing impostor guess...");
          const guessResult = await processImpostorGuess(gameId);
          console.log("[ControlBar] Guess result:", guessResult);

          // Log the guess with full prompts
          addLog({
            type: "guess",
            title: `${guessResult.impostorCompany} guessed`,
            content: `Guessed: "${guessResult.guess}"`,
            agentCompany: guessResult.impostorCompany,
            agentColor: guessResult.impostorColor,
            systemPrompt: guessResult.systemPrompt,
            userPrompt: guessResult.userPrompt,
            response: guessResult.rawResponse,
          });

          if (guessResult.correct) {
            addLog({
              type: "result",
              title: "🎯 Correct Guess!",
              content: `The impostor guessed "${guessResult.guess}" correctly! The secret word was "${guessResult.secretWord}". Impostor wins!`,
              agentCompany: guessResult.impostorCompany,
              agentColor: guessResult.impostorColor,
            });
          } else {
            addLog({
              type: "result",
              title: "❌ Wrong Guess!",
              content: `The impostor guessed "${guessResult.guess}" but the secret word was "${guessResult.secretWord}". Players win!`,
              agentCompany: guessResult.impostorCompany,
              agentColor: guessResult.impostorColor,
            });
          }
        } catch (guessError) {
          console.error("[ControlBar] Guess error:", guessError);
          addLog({
            type: "error",
            title: "Guess Error",
            content: (guessError as Error).message,
          });
        }
      }

      // Update player stats after all processing is done
      await updatePlayerStats(gameId);
      await refetch();
    } catch (e) {
      addLog({ type: "error", title: "Error", content: (e as Error).message });
    } finally {
      setIsProcessing(false);
    }
  };

  // === RESULT PHASE HANDLERS ===
  const handlePlayAgain = () => {
    resetGameState();
    router.push("/");
  };

  // Render buttons (centered)
  const renderButtons = () => {
    if (!gameState) return null;

    switch (gameState.phase) {
      case "describing":
        const allCluesDone =
          (gameState?.descriptions.length || 0) >= GAME_CONFIG.MAX_CLUES;
        return (
          <>
            {!allCluesDone && (
              <>
                <button
                  onClick={handleNextStep}
                  disabled={isProcessing || isAutoPlaying}
                  className="btn-glass disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
                >
                  <SkipForward className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden xs:inline">Next</span>
                  <span className="hidden sm:inline"> Step</span>
                </button>
                <button
                  onClick={handleAutoPlay}
                  className={`btn-glass flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2 ${
                    isAutoPlaying
                      ? "border-[#f15bb5] text-[#f15bb5]"
                      : "border-[#00f5d4] text-[#00f5d4]"
                  }`}
                >
                  {isAutoPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span className="hidden xs:inline">Stop</span>
                      <span className="hidden sm:inline"> Auto</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span className="hidden xs:inline">Auto</span>
                      <span className="hidden sm:inline"> Play</span>
                    </>
                  )}
                </button>
              </>
            )}
            {allCluesDone && !isAutoPlaying && (
              <button
                onClick={handleGoToVoting}
                disabled={isProcessing}
                className="btn-glass disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
              >
                <Vote className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>Vote</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </>
        );

      case "voting":
        return showVoteResults ? (
          <button
            onClick={handleProcessVoteResults}
            disabled={isProcessing}
            className="btn-glass disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
          >
            <span className="hidden sm:inline">Continue to </span>Results
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        ) : null;

      case "result":
        return (
          <button
            onClick={handlePlayAgain}
            className="btn-glass flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm px-2.5 sm:px-4 py-1.5 sm:py-2"
          >
            <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="hidden xs:inline">Play</span>
            <span className="hidden sm:inline"> Again</span>
          </button>
        );

      default:
        return null;
    }
  };

  // Render status messages (below buttons on mobile, right side on desktop)
  const renderStatusMessage = () => {
    if (!gameState) return null;

    switch (gameState.phase) {
      case "setup":
        return (
          <div className="status-message status-message-visible text-xs sm:text-sm">
            <span className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>Initializing...</span>
          </div>
        );

      case "describing":
        return (
          <div
            className={`status-message text-xs sm:text-sm ${
              isProcessing ? "status-message-visible" : ""
            }`}
          >
            <span className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span className="hidden sm:inline">Generating clue...</span>
            <span className="sm:hidden">Loading...</span>
          </div>
        );

      case "voting":
        if (!showVoteResults) {
          return (
            <div className="status-message status-message-visible text-[#9b5de5] text-xs sm:text-sm">
              <span className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span className="hidden sm:inline">Revealing votes...</span>
              <span className="sm:hidden">Voting...</span>
            </div>
          );
        }
        if (isProcessing) {
          return (
            <div className="status-message status-message-visible text-xs sm:text-sm">
              <span className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>Processing...</span>
            </div>
          );
        }
        return null;

      case "guessing":
        // Only show this message while we're actually on the guessing route.
        // This prevents the message from lingering if navigation reaches the
        // result page before phase/state fully syncs.
        if (pathname?.endsWith("/guessing")) {
          return (
            <div className="status-message status-message-visible text-[#fee440] text-xs sm:text-sm">
              <span className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span className="hidden sm:inline">
                {impostorCompany?.name || "Impostor"} is making their final
                guess...
              </span>
              <span className="sm:hidden">Guessing...</span>
            </div>
          );
        }
        return null;

      default:
        return null;
    }
  };

  const hasButtons =
    gameState?.phase === "describing" ||
    (gameState?.phase === "voting" && showVoteResults) ||
    gameState?.phase === "result";

  return (
    <div className="shrink-0 p-2 sm:p-4">
      <div className="relative flex flex-col sm:flex-row items-center justify-center min-h-[40px] sm:min-h-[48px] gap-2 sm:gap-0">
        {/* Centered buttons */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 flex-wrap">
          {renderButtons()}
        </div>

        {/* Status messages - below on mobile, right side on desktop */}
        <div className="sm:absolute sm:right-0 sm:top-1/2 sm:-translate-y-1/2">
          {renderStatusMessage()}
        </div>
      </div>
    </div>
  );
}
