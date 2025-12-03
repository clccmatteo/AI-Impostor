"use client";

import { useEffect, useRef, useCallback } from "react";
import { useGame } from "@/context/GameContext";
import { AgentCircle, ProgressBar } from "@/components";
import { performSingleVote } from "@/lib/actions";
import { GAME_CONFIG, COMPANIES } from "@/lib/constants";

export default function VotingPhase() {
  const {
    gameId,
    gameState,
    isProcessing,
    votingStarted,
    revealedVotes,
    showVoteResults,
    currentVotingAgentId,
    setIsProcessing,
    setVotingStarted,
    setRevealedVotes,
    setShowVoteResults,
    setCurrentVotingAgentId,
    addLog,
    refetch,
  } = useGame();

  const hasStartedVoting = useRef(false);
  const votingInProgress = useRef(false);

  // Sequential voting - one agent at a time with logging
  const performSequentialVoting = useCallback(async () => {
    if (!gameId || !gameState) return;

    const aliveAgents = gameState.agents.filter((a) => a.status === "alive");

    // Get existing votes for this round
    const currentRoundVotes = gameState.votes.filter(
      (v) => v.roundNumber === gameState.roundNumber
    );
    const votedAgentIds = new Set(currentRoundVotes.map((v) => v.voterId));

    // Check if all agents have already voted
    if (aliveAgents.every((a) => votedAgentIds.has(a.id))) {
      addLog({
        type: "system",
        title: "🗳️ Votes Retrieved",
        content: "All votes were already recorded. Displaying existing results...",
      });
      setCurrentVotingAgentId(null);
      return;
    }

    for (const agent of aliveAgents) {
      try {
        // Set the current voting agent
        setCurrentVotingAgentId(agent.id);

        const voteLog = await performSingleVote(gameId, agent.id);

        if (voteLog) {
          // Check if this was a cached/existing vote
          const isExistingVote = voteLog.systemPrompt.includes("already recorded");
          
          // Log the vote with full prompt details
          addLog({
            type: "vote",
            title: `${voteLog.voterCompany} voted${isExistingVote ? " (cached)" : ""}`,
            content: `Voted for ${voteLog.votedCompany}`,
            agentCompany: voteLog.voterCompany,
            agentColor: voteLog.voterColor,
            systemPrompt: voteLog.systemPrompt,
            userPrompt: voteLog.userPrompt,
            response: voteLog.rawResponse,
          });

          // Refetch to update the UI with the new vote
          await refetch();

          // Shorter delay for cached votes
          await new Promise((resolve) => setTimeout(resolve, isExistingVote ? 100 : 300));
        }
      } catch (e) {
        addLog({
          type: "error",
          title: "Vote Error",
          content: `Failed to process vote for agent: ${(e as Error).message}`,
        });
      }
    }

    // Clear the voting agent when done
    setCurrentVotingAgentId(null);
  }, [gameId, gameState, addLog, refetch, setCurrentVotingAgentId]);

  // Auto-start voting (only once)
  useEffect(() => {
    if (
      gameState?.phase === "voting" &&
      !votingStarted &&
      !isProcessing &&
      !hasStartedVoting.current &&
      !votingInProgress.current &&
      gameId
    ) {
      hasStartedVoting.current = true;
      votingInProgress.current = true;
      setVotingStarted(true);
      setIsProcessing(true);

      addLog({
        type: "system",
        title: "🗳️ Voting Started",
        content:
          "AI agents are analyzing clues and casting votes one by one...",
      });

      performSequentialVoting()
        .catch((e) => {
          addLog({
            type: "error",
            title: "Voting Error",
            content: (e as Error).message,
          });
          hasStartedVoting.current = false; // Allow retry on error
        })
        .finally(() => {
          setIsProcessing(false);
          votingInProgress.current = false;
        });
    }
  }, [
    gameState?.phase,
    votingStarted,
    isProcessing,
    gameId,
    setVotingStarted,
    setIsProcessing,
    addLog,
    performSequentialVoting,
  ]);

  // Vote results processing is now manual via ControlBar "Continue to Results" button

  // Vote reveal animation
  useEffect(() => {
    if (gameState?.votes.length && revealedVotes < gameState.votes.length) {
      const timer = setTimeout(
        () => setRevealedVotes((prev) => prev + 1),
        GAME_CONFIG.VOTE_REVEAL_DELAY_MS
      );
      return () => clearTimeout(timer);
    } else if (
      gameState?.votes.length &&
      revealedVotes >= gameState.votes.length &&
      !showVoteResults
    ) {
      setTimeout(() => setShowVoteResults(true), 800);
    }
  }, [
    gameState?.votes.length,
    revealedVotes,
    showVoteResults,
    setRevealedVotes,
    setShowVoteResults,
  ]);

  // Find the current voting agent info
  const currentVotingAgent = gameState?.agents.find(
    (a) => a.id === currentVotingAgentId
  );
  const currentVotingCompany = currentVotingAgent
    ? COMPANIES.find((c) => c.id === currentVotingAgent.company)
    : null;

  const centerContent = (
    <>
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
        Voting
      </p>
      {currentVotingAgent && currentVotingCompany ? (
        <div className="flex flex-col items-center gap-2 animate-pulse">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg"
            style={{ backgroundColor: currentVotingCompany.color }}
          >
            {currentVotingCompany.name.charAt(0)}
          </div>
          <p
            className="text-sm font-semibold"
            style={{ color: currentVotingCompany.color }}
          >
            {currentVotingCompany.name}
          </p>
          <p className="text-xs text-gray-400">is voting...</p>
        </div>
      ) : (
        <p className="text-xl">Finished</p>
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
