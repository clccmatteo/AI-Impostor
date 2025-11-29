"use client";

import React from "react";
import { AgentState, Description } from "@/types";
import { COMPANIES } from "@/lib/constants";

interface GuessingPhaseProps {
  impostor: AgentState | undefined;
  descriptions: Description[];
  agents: AgentState[];
  category: string;
  isProcessing: boolean;
}

export const GuessingPhase: React.FC<GuessingPhaseProps> = ({
  impostor,
  descriptions,
  agents,
  category,
  isProcessing,
}) => {
  const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-linear-to-br from-slate-900 via-amber-900 to-slate-900 p-8 overflow-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h2 className="text-4xl font-bold text-white mb-2">
          🎯 Final Chance!
        </h2>
        <p className="text-amber-300 text-lg">
          The impostor was caught! But they get one chance to guess the word...
        </p>
      </div>

      {/* Impostor Card */}
      <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-8 text-center">
        <div
          className="w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center text-4xl font-bold text-white"
          style={{ backgroundColor: impostorCompany?.color }}
        >
          {impostorCompany?.name?.charAt(0)}
        </div>
        <p className="text-2xl font-bold text-white mb-1">
          {impostorCompany?.name}
        </p>
        <p className="text-amber-400 text-sm uppercase tracking-wider">
          The Impostor
        </p>
      </div>

      {/* Processing Animation */}
      <div className="mb-8 flex flex-col items-center gap-4">
        <div className="w-20 h-20 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-white text-xl">
          {impostorCompany?.name} is analyzing all the clues...
        </p>
        <p className="text-amber-300 text-sm">
          Trying to deduce the secret word
        </p>
      </div>

      {/* Clue Reminder */}
      <div className="w-full max-w-2xl bg-black/30 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-white font-semibold">📝 All Clues</h3>
          <span className="text-amber-400 text-sm">
            Category: <strong>{category}</strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {descriptions.map((desc, i) => {
            const agent = agents.find((a) => a.id === desc.agentId);
            const company = COMPANIES.find((c) => c.id === agent?.company);
            return (
              <span
                key={i}
                className="px-3 py-1 bg-white/10 rounded-full text-sm text-white"
              >
                <span style={{ color: company?.color }}>{company?.name}:</span>{" "}
                {desc.word}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};

