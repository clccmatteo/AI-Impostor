"use client";

import { useState } from "react";
import { COMPANIES } from "@/lib/constants";
import { AgentCircle } from "../AgentCircle";

interface HeroSectionProps {
  selectedModels: Record<string, string>;
  onModelChange: (companyId: string, model: string) => void;
  onStartGame: () => void;
  isStarting: boolean;
}

export function HeroSection({
  selectedModels,
  onModelChange,
  onStartGame,
  isStarting,
}: HeroSectionProps) {
  const centerContent = (
    <div className="text-center">
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
        Ready to Play
      </p>
      <p className="text-gray-400 text-sm mb-4">
        Select AI models and start the game
      </p>
      <button
        onClick={onStartGame}
        disabled={isStarting}
        className="btn-primary text-lg px-8 py-3 relative overflow-hidden group"
      >
        <span className="relative z-10 flex items-center gap-2">
          {isStarting ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Starting...
            </>
          ) : (
            <>🎮 Start Game</>
          )}
        </span>
      </button>
    </div>
  );

  return (
    <section className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden py-20">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f] via-[#0d0d1a] to-[#0a0a0f]" />

      {/* Animated background circles */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-[#00f5d4]/5 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-1/4 -right-32 w-96 h-96 bg-[#9b5de5]/5 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#00bbf9]/3 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "2s" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6">
        {/* Hero Title */}
        <div className="text-center mb-8">
          <h1 className="text-5xl md:text-7xl font-black mb-4">
            <span className="bg-gradient-to-r from-[#00f5d4] via-[#00bbf9] to-[#9b5de5] bg-clip-text text-transparent animate-gradient bg-[length:200%_200%]">
              AI IMPOSTOR
            </span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Watch 6 AI models compete in a battle of wits. Can they catch the
            impostor among them?
          </p>
        </div>

        {/* Game Board Preview */}
        <div className="relative">
          <AgentCircle
            centerContent={centerContent}
            selectedModels={selectedModels}
            onModelChange={onModelChange}
          />
        </div>
      </div>
    </section>
  );
}
