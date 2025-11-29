"use client";

import React, { useState, useEffect } from "react";
import { AgentState, Vote } from "@/types";
import { COMPANIES } from "@/lib/constants";
import { clsx } from "clsx";

interface VotingPhaseProps {
  agents: AgentState[];
  votes: Vote[];
  onVoteResultsReady: () => void;
  isProcessing: boolean;
}

export const VotingPhase: React.FC<VotingPhaseProps> = ({
  agents,
  votes,
  onVoteResultsReady,
  isProcessing,
}) => {
  const [showResults, setShowResults] = useState(false);
  const [revealedVotes, setRevealedVotes] = useState<number>(0);
  const [canContinue, setCanContinue] = useState(false);

  // Reveal votes one by one
  useEffect(() => {
    if (votes.length > 0 && revealedVotes < votes.length) {
      const timer = setTimeout(() => {
        setRevealedVotes((prev) => prev + 1);
      }, 600);
      return () => clearTimeout(timer);
    } else if (votes.length > 0 && revealedVotes >= votes.length && !showResults) {
      setShowResults(true);
    }
  }, [votes.length, revealedVotes, showResults]);

  // Enable continue button after results are shown
  useEffect(() => {
    if (showResults && !canContinue) {
      const timer = setTimeout(() => {
        setCanContinue(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [showResults, canContinue]);

  const handleContinue = () => {
    console.log("Continue button clicked, canContinue:", canContinue, "isProcessing:", isProcessing);
    if (canContinue && !isProcessing) {
      console.log("Calling onVoteResultsReady callback directly...");
      onVoteResultsReady();
    }
  };

  // Calculate vote counts
  const voteCounts: Record<string, number> = {};
  agents.forEach((a) => (voteCounts[a.id] = 0));
  votes.slice(0, revealedVotes).forEach((v) => {
    if (voteCounts[v.votedId] !== undefined) {
      voteCounts[v.votedId]++;
    }
  });

  const maxVotes = Math.max(...Object.values(voteCounts), 0);
  
  // Find the eliminated agent
  const eliminatedAgent = showResults
    ? agents.find((a) => voteCounts[a.id] === maxVotes && maxVotes > 0)
    : null;
  const eliminatedCompany = eliminatedAgent
    ? COMPANIES.find((c) => c.id === eliminatedAgent.company)
    : null;

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-linear-to-br from-slate-900 via-purple-900 to-slate-900 p-8 overflow-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-white mb-2">🗳️ Voting Phase</h2>
        <p className="text-purple-300">
          {votes.length === 0
            ? "AI agents are analyzing the clues..."
            : showResults
            ? "The votes are in!"
            : "Votes are being revealed..."}
        </p>
      </div>

      {/* Processing State */}
      {votes.length === 0 && isProcessing && (
        <div className="mb-8 flex flex-col items-center gap-4">
          <div className="w-20 h-20 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-white text-xl">AI agents are voting...</p>
          <p className="text-purple-300 text-sm">Each agent analyzes the clues</p>
        </div>
      )}

      {/* Vote Results Grid */}
      {votes.length > 0 && (
        <div className="w-full max-w-4xl">
          {/* Elimination Announcement */}
          {showResults && eliminatedAgent && (
            <div className="mb-6 p-4 bg-red-900/50 border-2 border-red-500 rounded-xl text-center animate-pulse">
              <p className="text-red-300 text-sm uppercase font-semibold mb-1">
                Eliminated
              </p>
              <p className="text-3xl font-bold text-white flex items-center justify-center gap-3">
                <span
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: eliminatedCompany?.color }}
                >
                  {eliminatedCompany?.name?.charAt(0)}
                </span>
                {eliminatedCompany?.name}
              </p>
              <p className="text-red-300 text-sm mt-2">
                {eliminatedAgent.role === "impostor"
                  ? "🎭 They were THE IMPOSTOR!"
                  : "😱 They were innocent..."}
              </p>
            </div>
          )}

          {/* Agent Cards with Vote Counts */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            {agents
              .filter((a) => a.status === "alive")
              .map((agent) => {
                const company = COMPANIES.find((c) => c.id === agent.company);
                const voteCount = voteCounts[agent.id];
                const isLeading = voteCount === maxVotes && maxVotes > 0;

                return (
                  <div
                    key={agent.id}
                    className={clsx(
                      "relative p-4 rounded-xl border-2 transition-all duration-500",
                      isLeading && showResults
                        ? "bg-red-900/50 border-red-500 scale-105"
                        : "bg-white/10 border-white/20"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                        style={{ backgroundColor: company?.color || "#666" }}
                      >
                        {company?.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-white font-semibold">
                          {company?.name}
                        </p>
                        <p className="text-purple-300 text-sm">
                          {voteCount} vote{voteCount !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    {/* Vote bar */}
                    <div className="mt-3 h-2 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className={clsx(
                          "h-full rounded-full transition-all duration-500",
                          isLeading ? "bg-red-500" : "bg-purple-500"
                        )}
                        style={{
                          width: `${(voteCount / Math.max(agents.length, 1)) * 100}%`,
                        }}
                      />
                    </div>

                    {isLeading && showResults && (
                      <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-bold animate-bounce">
                        OUT
                      </div>
                    )}
                  </div>
                );
              })}
          </div>

          {/* Vote Trail */}
          <div className="bg-black/30 rounded-xl p-4">
            <h3 className="text-white font-semibold mb-3">Vote Trail</h3>
            <div className="flex flex-wrap gap-2">
              {votes.slice(0, revealedVotes).map((vote, index) => {
                const voter = COMPANIES.find((c) => c.id === vote.voterCompany);
                const voted = COMPANIES.find((c) => c.id === vote.votedCompany);
                return (
                  <div
                    key={index}
                    className="bg-white/10 px-3 py-1 rounded-full text-sm text-white"
                  >
                    <span style={{ color: voter?.color }}>
                      {voter?.name || vote.voterCompany}
                    </span>
                    <span className="text-gray-400 mx-1">→</span>
                    <span style={{ color: voted?.color }}>
                      {voted?.name || vote.votedCompany}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Continue Button */}
          {showResults && (
            <div className="mt-6 text-center">
              {canContinue ? (
                <button
                  onClick={handleContinue}
                  disabled={isProcessing}
                  className="px-8 py-3 bg-linear-to-r from-purple-500 to-pink-500 hover:from-purple-400 hover:to-pink-400 rounded-full text-lg font-bold text-white shadow-lg transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
                >
                  {isProcessing ? (
                    <span className="flex items-center gap-2">
                      <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Processing...
                    </span>
                  ) : eliminatedAgent?.role === "impostor" ? (
                    "🎯 Let Impostor Guess"
                  ) : (
                    "🏆 See Results"
                  )}
                </button>
              ) : (
                <p className="text-purple-300 animate-pulse">
                  {eliminatedAgent?.role === "impostor"
                    ? "🎭 The impostor was caught!"
                    : "😱 An innocent player was eliminated..."}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

