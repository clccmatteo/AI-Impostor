"use client";

import { useGame } from "@/context/GameContext";
import { COMPANIES } from "@/lib/constants";

export function RevealPanel() {
  const { gameState, showReveal } = useGame();

  if (!gameState || !showReveal || gameState.phase === "result") {
    return null;
  }

  const impostor = gameState.agents.find((a) => a.role === "impostor");
  const impostorCompany = COMPANIES.find((c) => c.id === impostor?.company);

  return (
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
  );
}

