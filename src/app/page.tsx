"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  createGame,
  processTurn,
  performAiVoting,
  processVoteResult,
  processImpostorGuess,
  updatePlayerStats,
} from "@/lib/actions";
import { useGameSubscription } from "@/hooks/useGameSubscription";
import { COMPANIES } from "@/lib/constants";
import { LogEntry, GamePhase, Vote } from "@/types";
import { clsx } from "clsx";

const PHASE_CONFIG: Record<
  GamePhase,
  { label: string; icon: string; class: string }
> = {
  setup: { label: "Setup", icon: "⚙️", class: "phase-setup" },
  describing: { label: "Clue Phase", icon: "💬", class: "phase-describing" },
  voting: { label: "Voting", icon: "🗳️", class: "phase-voting" },
  guessing: { label: "Final Guess", icon: "🎯", class: "phase-guessing" },
  result: { label: "Results", icon: "🏆", class: "phase-result" },
};

const MAX_CLUES = 12; // 6 agents × 2 clues each

export default function Home() {
  const [gameId, setGameId] = useState<string | null>(null);
  const { gameState, loading, refetch } = useGameSubscription(gameId);

  // Game control state
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // UI state
  const [showReveal, setShowReveal] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [activityLog, setActivityLog] = useState<LogEntry[]>([]);
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());

  // Voting state
  const [votingStarted, setVotingStarted] = useState(false);
  const [revealedVotes, setRevealedVotes] = useState(0);
  const [showVoteResults, setShowVoteResults] = useState(false);

  // Add log entry helper
  const addLog = useCallback((entry: Omit<LogEntry, "id" | "timestamp">) => {
    setActivityLog((prev) => [
      {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);

  // Toggle log expansion
  const toggleLogExpand = (id: string) => {
    setExpandedLogs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Game Loop Effect - Describing Phase
  // Only triggers next step when state changes via real-time subscriptions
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

      // Check if we've reached max clues
      if (gameState.descriptions.length >= MAX_CLUES) {
        addLog({
          type: "system",
          title: "Clue Phase Complete",
          content: `All ${MAX_CLUES} clues have been given. Moving to voting phase.`,
        });
        setIsAutoPlaying(false);
        return;
      }

      try {
        setIsProcessing(true);
        abortControllerRef.current = new AbortController();

          await processTurn(gameId);
        // Don't call refetch() here - rely on real-time subscriptions
        // The subscription will update state and trigger next step via useEffect dependency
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

    // Schedule next step after a delay when conditions are met
    if (isAutoPlaying && !isPaused && !isProcessing && gameState?.phase === "describing") {
      timeout = setTimeout(step, 1500);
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
  ]);

  // Auto-trigger voting when phase changes
  useEffect(() => {
    if (gameState?.phase === "voting" && !votingStarted && !isProcessing) {
      handleStartVoting();
    }
  }, [gameState?.phase, votingStarted, isProcessing]);

  // Auto-trigger guessing
  useEffect(() => {
    if (gameState?.phase === "guessing" && !isProcessing) {
      const timer = setTimeout(handleImpostorGuess, 2000);
      return () => clearTimeout(timer);
    }
  }, [gameState?.phase, isProcessing]);

  // Reset states on new game
  useEffect(() => {
    if (gameState?.phase === "describing") {
      setVotingStarted(false);
      setRevealedVotes(0);
      setShowVoteResults(false);
    }
  }, [gameState?.phase]);

  // Log new descriptions
  useEffect(() => {
    if (!gameState?.descriptions.length) return;
    const lastDesc = gameState.descriptions[gameState.descriptions.length - 1];
    const agent = gameState.agents.find((a) => a.id === lastDesc.agentId);
    const company = COMPANIES.find((c) => c.id === agent?.company);

    // Check if we already logged this
    const alreadyLogged = activityLog.some(
      (log) =>
        log.type === "agent" &&
        log.response === lastDesc.word &&
        log.agentCompany === company?.name
    );

    if (!alreadyLogged && company) {
      addLog({
        type: "agent",
        agentCompany: company.name,
        agentColor: company.color,
        title: `${company.name} gave a clue`,
        content: `Word: "${lastDesc.word}"`,
        systemPrompt:
          agent?.role === "impostor"
            ? `You are the IMPOSTOR. You don't know the word, only the category: ${gameState.wordCategory}`
            : `You are a player. The secret word is hidden. Give a clue about it.`,
        userPrompt: `Give a one-word clue for the category "${gameState.wordCategory}"`,
        response: lastDesc.word,
      });
    }
  }, [gameState?.descriptions.length]);

  // Vote reveal animation
  useEffect(() => {
    if (gameState?.votes.length && revealedVotes < gameState.votes.length) {
      const timer = setTimeout(() => setRevealedVotes((prev) => prev + 1), 500);
      return () => clearTimeout(timer);
    } else if (
      gameState?.votes.length &&
      revealedVotes >= gameState.votes.length &&
      !showVoteResults
    ) {
      setTimeout(() => setShowVoteResults(true), 800);
    }
  }, [gameState?.votes.length, revealedVotes, showVoteResults]);

  const handleStartGame = async () => {
    try {
      setActivityLog([]);
      setVotingStarted(false);
      setRevealedVotes(0);
      setShowVoteResults(false);
      setShowReveal(false);
      setIsPaused(false);

      addLog({
        type: "system",
        title: "New Game Started",
        content: "Initializing agents and selecting secret word...",
      });

      const newGameId = await createGame();
      setGameId(newGameId);
      setIsAutoPlaying(true);

      addLog({
        type: "system",
        title: "Game Ready",
        content: "6 AI agents are ready. Let the clue phase begin!",
      });
    } catch (err) {
      console.error(err);
      addLog({
        type: "error",
        title: "Error",
        content: "Failed to create game",
      });
    }
  };

  const handlePause = () => {
    setIsPaused(!isPaused);
    setIsAutoPlaying(false);
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    addLog({
      type: "system",
      title: isPaused ? "Resumed" : "Paused",
      content: isPaused ? "Game resumed" : "Game paused by user",
    });
  };

  const handleNextStep = async () => {
    if (!gameId || isProcessing) return;

    if (
      gameState?.phase === "describing" &&
      gameState.descriptions.length < MAX_CLUES
    ) {
      setIsProcessing(true);
      try {
      await processTurn(gameId);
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

  const handleAutoPlay = () => {
    setIsPaused(false);
    setIsAutoPlaying(!isAutoPlaying);
  };

  const handleStartVoting = async () => {
    if (!gameId || isProcessing || votingStarted) return;
    setVotingStarted(true);
    setIsProcessing(true);

    addLog({
      type: "system",
      title: "Voting Started",
      content: "AI agents are analyzing clues and casting votes...",
    });

    try {
      await performAiVoting(gameId);
      await refetch();
    } catch (e) {
      addLog({
        type: "error",
        title: "Voting Error",
        content: (e as Error).message,
      });
    } finally {
      setIsProcessing(false);
    }
  };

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

      if (result.nextPhase === "result" && !result.impostorCaught) {
        await updatePlayerStats(gameId);
      }

      await refetch();
    } catch (e) {
      addLog({ type: "error", title: "Error", content: (e as Error).message });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImpostorGuess = async () => {
    if (!gameId || isProcessing) return;
    setIsProcessing(true);

    const impostor = gameState?.agents.find((a) => a.role === "impostor");
    const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);

    addLog({
      type: "system",
      title: "Final Guess",
      content: `${
        impostorCompany?.name || "The Impostor"
      } is analyzing all clues to guess the secret word...`,
    });

    try {
      const result = await processImpostorGuess(gameId);

      addLog({
        type: "result",
        title: result.correct ? "🎯 Correct Guess!" : "❌ Wrong Guess!",
        content: `Guessed: "${result.guess}" | Secret word was: "${result.secretWord}"`,
      });

      await updatePlayerStats(gameId);
      await refetch();
    } catch (e) {
      addLog({
        type: "error",
        title: "Guess Error",
        content: (e as Error).message,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePlayAgain = () => {
    setGameId(null);
    setIsAutoPlaying(false);
    setIsProcessing(false);
    setVotingStarted(false);
    setRevealedVotes(0);
    setShowVoteResults(false);
    setShowReveal(false);
    setIsPaused(false);
    setActivityLog([]);
  };

  // Calculate progress
  const progress = gameState
    ? (gameState.descriptions.length / MAX_CLUES) * 100
    : 0;

  // Get vote counts
  const voteCounts: Record<string, number> = {};
  gameState?.agents.forEach((a) => (voteCounts[a.id] = 0));
  gameState?.votes.slice(0, revealedVotes).forEach((v: Vote) => {
    if (voteCounts[v.votedId] !== undefined) voteCounts[v.votedId]++;
  });
  const maxVotes = Math.max(...Object.values(voteCounts), 0);

  const impostor = gameState?.agents.find((a) => a.role === "impostor");
  const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);

    return (
    <main className="h-screen flex flex-col bg-[#0a0a0f] text-white overflow-hidden hex-bg">
      {/* Top Bar */}
      <header className="shrink-0 flex items-center justify-between px-6 py-3 glass border-b border-white/10">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-black tracking-tight">
            <span className="bg-linear-to-r from-[#00f5d4] via-[#00bbf9] to-[#9b5de5] bg-clip-text text-transparent">
              AI IMPOSTOR
              </span>
            </h1>

          {gameState && (
            <div
              className={clsx(
                "phase-badge",
                PHASE_CONFIG[gameState.phase].class
              )}
            >
              <span>{PHASE_CONFIG[gameState.phase].icon}</span>
              <span>{PHASE_CONFIG[gameState.phase].label}</span>
            </div>
          )}
          </div>

        <div className="flex items-center gap-3">
          {/* Reveal Toggle */}
          {gameId && gameState?.phase !== "result" && (
            <button
              onClick={() => setShowReveal(!showReveal)}
              className={clsx(
                "btn-secondary text-sm",
                showReveal && "border-[#f15bb5] text-[#f15bb5]"
              )}
            >
              {showReveal ? "👁️ Hide" : "👁️‍🗨️ Reveal"}
            </button>
          )}

          {/* Leaderboard Toggle */}
          <button
            onClick={() => setShowLeaderboard(!showLeaderboard)}
            className={clsx(
              "btn-secondary text-sm",
              showLeaderboard && "border-[#00f5d4] text-[#00f5d4]"
            )}
          >
            🏆 Leaderboard
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Leaderboard Sidebar (Collapsible) */}
        {showLeaderboard && (
          <LeaderboardPanel onClose={() => setShowLeaderboard(false)} />
        )}

        {/* Game Arena */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* No Game State - Start Screen */}
          {!gameId && (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="text-center max-w-xl">
                <div className="mb-8">
                  <div className="text-8xl mb-4 animate-float">🎭</div>
                  <h2 className="text-5xl font-black mb-4 bg-linear-to-r from-[#00f5d4] via-[#f15bb5] to-[#fee440] bg-clip-text text-transparent">
                    AI Impostor
                  </h2>
                  <p className="text-lg text-gray-400">
                    Watch 6 AI agents compete in a battle of wits. Can they
                    catch the impostor among them?
            </p>
          </div>

                <button
                  onClick={handleStartGame}
                  className="btn-primary text-lg px-10 py-4"
                >
                  🎮 Start New Game
                </button>

                <div className="mt-8 grid grid-cols-3 gap-4">
                  <div className="game-card p-4 text-center">
                    <div className="text-2xl mb-2">💬</div>
                    <h3 className="font-semibold text-[#00f5d4] mb-1">
                      Clue Phase
                    </h3>
                    <p className="text-xs text-gray-500">
                      12 clues from 6 agents
                    </p>
                  </div>
                  <div className="game-card p-4 text-center">
                    <div className="text-2xl mb-2">🗳️</div>
                    <h3 className="font-semibold text-[#9b5de5] mb-1">Vote</h3>
                    <p className="text-xs text-gray-500">Find the impostor</p>
                  </div>
                  <div className="game-card p-4 text-center">
                    <div className="text-2xl mb-2">🏆</div>
                    <h3 className="font-semibold text-[#f15bb5] mb-1">Win</h3>
                    <p className="text-xs text-gray-500">Catch or guess</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {COMPANIES.map((c) => (
                    <span
                      key={c.id}
                      className="px-3 py-1 rounded-full text-xs"
                      style={{
                        backgroundColor: c.color + "30",
                        color: c.color,
                      }}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Loading State */}
          {gameId && !gameState && (
            <div className="flex-1 flex items-center justify-center">
              <div className="w-16 h-16 border-4 border-[#00f5d4] border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* Game Active */}
          {gameState && (
            <>
              {/* Reveal Panel */}
              {showReveal && gameState.phase !== "result" && (
                <div className="shrink-0 p-4 bg-linear-to-r from-[#f15bb5]/20 to-[#9b5de5]/20 border-b border-[#f15bb5]/30">
                  <div className="flex items-center justify-center gap-8">
                    <div className="text-center">
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                        Secret Word
                      </p>
                      <p className="text-2xl font-black text-[#fee440]">
                        {gameState.secretWord}
                      </p>
                    </div>
                    <div className="w-px h-12 bg-white/20" />
                    <div className="text-center">
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                        Impostor
                      </p>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-6 h-6 rounded-full"
                          style={{ backgroundColor: impostorCompany?.color }}
                        />
                        <p
                          className="text-lg font-bold"
                          style={{ color: impostorCompany?.color }}
                        >
                          {impostorCompany?.name}
                        </p>
                      </div>
                    </div>
                    <div className="w-px h-12 bg-white/20" />
                    <div className="text-center">
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-1">
                        Category
                      </p>
                      <p className="text-lg font-semibold text-[#00bbf9]">
                        {gameState.wordCategory}
              </p>
            </div>
          </div>
        </div>
              )}

              {/* Game Content */}
              <div className="flex-1 flex overflow-hidden">
                {/* Center Arena */}
                <div className="flex-1 flex flex-col p-6 overflow-hidden">
                  {/* Progress Bar */}
                  {gameState.phase === "describing" && (
                    <div className="shrink-0 mb-6">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-400">
                          Clue Progress
                        </span>
                        <span className="text-sm font-mono text-[#00f5d4]">
                          {gameState.descriptions.length}/{MAX_CLUES}
                        </span>
                      </div>
                      <div className="progress-bar h-2">
                        <div
                          className="progress-fill"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Agent Circle */}
                  <div className="flex-1 flex items-center justify-center overflow-hidden">
                    <div className="relative w-[500px] h-[500px]">
                      {/* Center Info */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="game-card p-6 text-center max-w-[180px]">
                          {gameState.phase === "describing" && (
                            <>
                              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                                Latest Clue
                              </p>
                              {gameState.descriptions.length > 0 ? (
                                <p className="text-2xl font-black text-[#00f5d4]">
                                  "
                                  {
                                    gameState.descriptions[
                                      gameState.descriptions.length - 1
                                    ].word
                                  }
                                  "
                                </p>
                              ) : (
                                <p className="text-gray-500 italic">
                                  Waiting...
                                </p>
                              )}
                            </>
                          )}
                          {gameState.phase === "voting" && (
                            <>
                              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                                Voting
                              </p>
                              <p className="text-2xl">🗳️</p>
                            </>
                          )}
                          {gameState.phase === "guessing" && (
                            <>
                              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                                Final Guess
                              </p>
                              <p className="text-2xl">🎯</p>
                            </>
                          )}
                          {gameState.phase === "result" && (
                            <>
                              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                                {gameState.winningTeam === "players"
                                  ? "Players Win!"
                                  : "Impostor Wins!"}
                              </p>
                              <p className="text-2xl">
                                {gameState.winningTeam === "players"
                                  ? "🎉"
                                  : "🎭"}
                              </p>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Agents */}
                      {gameState.agents.map((agent, index) => {
                        const angle =
                          index *
                            (360 / gameState.agents.length) *
                            (Math.PI / 180) -
                          Math.PI / 2;
                        const radius = 200;
                        const x = 250 + radius * Math.cos(angle);
                        const y = 250 + radius * Math.sin(angle);
                        const company = COMPANIES.find(
                          (c) => c.id === agent.company
                        );
                        const agentDescs = gameState.descriptions.filter(
                          (d) => d.agentId === agent.id
                        );
                        const lastWord =
                          agentDescs[agentDescs.length - 1]?.word;
                        const isActive =
                          isProcessing &&
                          agent.descriptionCount ===
                            Math.min(
                              ...gameState.agents.map((a) => a.descriptionCount)
                            );
                        const voteCount = voteCounts[agent.id] || 0;
                        const isLeading =
                          voteCount === maxVotes && maxVotes > 0;

      return (
                          <div
                            key={agent.id}
                            className="absolute transform -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
                            style={{ left: x, top: y }}
                          >
                            <div
                              className={clsx(
                                "relative flex flex-col items-center",
                                agent.status === "eliminated" &&
                                  "opacity-40 grayscale"
                              )}
                            >
                              {/* Speech Bubble */}
                              {lastWord && gameState.phase === "describing" && (
                                <div className="absolute bottom-full mb-3 speech-bubble text-sm font-semibold whitespace-nowrap animate-bounce">
                                  "{lastWord}"
                                </div>
                              )}

                              {/* Vote Count Badge */}
                              {gameState.phase === "voting" &&
                                voteCount > 0 && (
                                  <div
                                    className={clsx(
                                      "absolute -top-2 -right-2 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold z-20",
                                      isLeading
                                        ? "bg-red-500 animate-pulse"
                                        : "bg-[#9b5de5]"
                                    )}
                                  >
                                    {voteCount}
                                  </div>
                                )}

                              {/* Avatar */}
                              <div
                                className={clsx(
                                  "agent-ring w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg transition-transform hover:scale-110",
                                  isActive && "active"
                                )}
                                style={{ backgroundColor: company?.color }}
                              >
                                {company?.name?.charAt(0)}
                              </div>

                              <p
                                className="mt-2 text-xs font-semibold text-center"
                                style={{ color: company?.color }}
                              >
                                {company?.name}
                              </p>

                              {/* Clue Count */}
                              {gameState.phase === "describing" && (
                                <p className="text-[10px] text-gray-500 font-mono">
                                  {agent.descriptionCount}/2
                                </p>
                              )}

                              {/* Eliminated Overlay */}
                              {agent.status === "eliminated" && (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <span className="text-3xl">❌</span>
                                </div>
                              )}
                            </div>
        </div>
      );
                      })}
                    </div>
                  </div>

                  {/* Clue History */}
                  {gameState.descriptions.length > 0 && (
                    <div className="shrink-0 mt-4 game-card p-4 max-h-32 overflow-y-auto">
                      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
                        Clue History
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {gameState.descriptions.map((desc, i) => {
                          const agent = gameState.agents.find(
                            (a) => a.id === desc.agentId
                          );
                          const company = COMPANIES.find(
                            (c) => c.id === agent?.company
                          );
                          const isImpostorClue =
                            agent?.role === "impostor" && showReveal;
        return (
                            <span
                              key={i}
                              className={clsx(
                                "px-3 py-1 rounded-full text-sm border",
                                isImpostorClue
                                  ? "bg-red-500/20 border-red-500/50 text-red-300"
                                  : "bg-white/5 border-white/10"
                              )}
                            >
                              <span style={{ color: company?.color }}>
                                {company?.name}:
                              </span>{" "}
                              {desc.word}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Vote Results */}
                  {gameState.phase === "voting" && showVoteResults && (
                    <div className="shrink-0 mt-4 text-center">
                      <button
                        onClick={handleProcessVoteResults}
                        disabled={isProcessing}
                        className="btn-primary"
                      >
                        {isProcessing ? (
                          <span className="flex items-center gap-2">
                            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            Processing...
                          </span>
                        ) : (
                          "Continue to Results →"
                        )}
                      </button>
                    </div>
                  )}

                  {/* Result Screen */}
                  {gameState.phase === "result" && (
                    <div className="shrink-0 mt-6 text-center space-y-4">
                      <div
                        className={clsx(
                          "inline-block px-8 py-4 rounded-2xl",
                          gameState.winningTeam === "players"
                            ? "bg-linear-to-r from-emerald-600/30 to-teal-600/30 border border-emerald-500/50"
                            : "bg-linear-to-r from-red-600/30 to-orange-600/30 border border-red-500/50"
                        )}
                      >
                        <h2 className="text-3xl font-black mb-2">
                          {gameState.winningTeam === "players"
                            ? "🎉 PLAYERS WIN!"
                            : "🎭 IMPOSTOR WINS!"}
                        </h2>
                        <p className="text-gray-400">
                          Secret Word:{" "}
                          <span className="text-[#fee440] font-bold">
                            {gameState.secretWord}
                          </span>
                          {gameState.impostorGuess && (
                            <span className="ml-4">
                              Impostor Guessed:{" "}
                              <span
                                className={
                                  gameState.impostorGuess.toLowerCase() ===
                                  gameState.secretWord.toLowerCase()
                                    ? "text-green-400"
                                    : "text-red-400"
                                }
                              >
                                "{gameState.impostorGuess}"
                              </span>
                            </span>
                          )}
                        </p>
                      </div>

                      <button onClick={handlePlayAgain} className="btn-primary">
                        🎮 Play Again
                      </button>
                    </div>
                  )}
                </div>

                {/* Activity Log Sidebar */}
                <aside className="w-80 border-l border-white/10 glass flex flex-col overflow-hidden">
                  <div className="shrink-0 p-4 border-b border-white/10">
                    <h3 className="font-bold text-[#00f5d4]">
                      📋 Activity Log
                    </h3>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {activityLog.map((log) => (
                      <div
                        key={log.id}
                        className={clsx(
                          "log-entry game-card p-3 cursor-pointer",
                          log.type === "error" && "border-red-500/50",
                          log.type === "result" && "border-[#f15bb5]/50"
                        )}
                        onClick={() =>
                          log.systemPrompt && toggleLogExpand(log.id)
                        }
                      >
                        <div className="flex items-start gap-2">
                          {log.agentColor && (
                            <div
                              className="w-3 h-3 rounded-full shrink-0 mt-1"
                              style={{ backgroundColor: log.agentColor }}
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <p
                              className="text-sm font-semibold"
                              style={{ color: log.agentColor || "#fff" }}
                            >
                              {log.title}
                            </p>
                            <p className="text-xs text-gray-400">
                              {log.content}
                            </p>

                            {/* Expandable Details */}
                            {expandedLogs.has(log.id) && log.systemPrompt && (
                              <div className="mt-2 space-y-2 text-xs">
                                <div className="p-2 bg-black/30 rounded">
                                  <p className="text-[#9b5de5] font-semibold mb-1">
                                    System Prompt:
                                  </p>
                                  <p className="text-gray-400">
                                    {log.systemPrompt}
                                  </p>
                                </div>
                                {log.userPrompt && (
                                  <div className="p-2 bg-black/30 rounded">
                                    <p className="text-[#00bbf9] font-semibold mb-1">
                                      User Prompt:
                                    </p>
                                    <p className="text-gray-400">
                                      {log.userPrompt}
                                    </p>
                                  </div>
                                )}
                                {log.response && (
                                  <div className="p-2 bg-black/30 rounded">
                                    <p className="text-[#00f5d4] font-semibold mb-1">
                                      Response:
                                    </p>
                                    <p className="text-white font-mono">
                                      {log.response}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          {log.systemPrompt && (
                            <span className="text-xs text-gray-500">
                              {expandedLogs.has(log.id) ? "▼" : "▶"}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-gray-600 mt-1">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    ))}

                    {activityLog.length === 0 && (
                      <p className="text-center text-gray-500 text-sm py-8">
                        Start a game to see activity
                      </p>
                    )}
                  </div>
                </aside>
              </div>

            {/* Control Bar */}
              <div className="shrink-0 p-4 border-t border-white/10 glass">
                <div className="flex items-center justify-center gap-4">
            {gameState.phase === "describing" && (
                    <>
                      <button
                        onClick={handleNextStep}
                        disabled={
                          isProcessing ||
                          gameState.descriptions.length >= MAX_CLUES
                        }
                        className="btn-secondary disabled:opacity-50"
                      >
                        ⏭️ Next Step
                      </button>

                <button
                        onClick={handlePause}
                        className={clsx(
                          "btn-secondary",
                          isPaused && "border-[#fee440] text-[#fee440]"
                        )}
                      >
                        {isPaused ? "⏸️ Paused" : "⏸️ Pause"}
                </button>

                <button
                        onClick={handleAutoPlay}
                        className={clsx(
                          isAutoPlaying && !isPaused
                            ? "btn-danger"
                            : "btn-primary"
                        )}
                      >
                        {isAutoPlaying && !isPaused
                          ? "⏹️ Stop"
                          : "▶️ Auto Play"}
                </button>
                    </>
                  )}

                  {gameState.phase === "voting" && !showVoteResults && (
                    <div className="flex items-center gap-2 text-[#9b5de5]">
                      <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Revealing votes...</span>
                    </div>
                  )}

                  {gameState.phase === "guessing" && (
                    <div className="flex items-center gap-2 text-[#fee440]">
                      <span className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>
                        {impostorCompany?.name} is making their final guess...
                      </span>
                    </div>
                  )}

                  {isProcessing && gameState.phase === "describing" && (
                    <div className="flex items-center gap-2 text-[#00f5d4]">
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Generating clue...</span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

// Leaderboard Panel Component
function LeaderboardPanel({ onClose }: { onClose: () => void }) {
  const [stats, setStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { getLeaderboard } = await import("@/lib/actions");
      const data = await getLeaderboard();
      setStats(data || []);
    } catch (e) {
      console.error("Failed to fetch leaderboard:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const sortedStats = [...stats].sort((a, b) => b.wins - a.wins);

  return (
    <aside className="w-72 border-r border-white/10 glass flex flex-col overflow-hidden">
      <div className="shrink-0 p-4 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-bold text-[#fee440]">🏆 Leaderboard</h3>
          <button 
            onClick={fetchStats} 
            disabled={loading}
            className="text-gray-400 hover:text-[#fee440] transition-colors disabled:opacity-50"
            title="Refresh leaderboard"
          >
            <span className={loading ? "animate-spin inline-block" : ""}>🔄</span>
          </button>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-white">
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-8 h-8 border-2 border-[#fee440] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : sortedStats.length === 0 ? (
          <p className="text-center text-gray-500 text-sm py-8">
            No games played yet
          </p>
        ) : (
          sortedStats.map((stat, index) => {
            const company = COMPANIES.find((c) => c.id === stat.company);
            const winRate =
              stat.total_games > 0
                ? Math.round((stat.wins / stat.total_games) * 100)
                : 0;

            return (
              <div key={stat.company} className="game-card p-3">
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-gray-500 w-6">
                    #{index + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold"
                    style={{ backgroundColor: company?.color }}
                  >
                    {company?.name?.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">
                      {company?.name || stat.company}
                    </p>
                    <p className="text-xs text-gray-500">
                      {stat.wins}W / {stat.total_games}G • {winRate}%
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
