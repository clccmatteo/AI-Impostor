"use client";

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
      <p className="text-[10px] sm:text-xs text-gray-500 uppercase tracking-wider mb-1 sm:mb-2">
        Ready to Play
      </p>
      <p className="text-gray-400 text-xs sm:text-sm mb-3 sm:mb-4 px-2">
        Select AI models and start
      </p>
      <button
        onClick={onStartGame}
        disabled={isStarting}
        className="btn-primary text-sm sm:text-lg px-5 sm:px-8 py-2 sm:py-3 relative overflow-hidden group"
      >
        <span className="relative z-10 flex items-center justify-center gap-2">
          {isStarting ? (
            <>
              <div className="w-4 h-4 sm:w-5 sm:h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span className="text-xs sm:text-base">Starting...</span>
            </>
          ) : (
            <span className="text-xs sm:text-base">🎮 Start Game</span>
          )}
        </span>
      </button>
    </div>
  );

  return (
    <section className="min-h-screen flex flex-col items-center justify-center relative py-16 sm:py-20 pt-20 sm:pt-24">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f] via-[#0d0d1a] to-[#0a0a0f]" />

      {/* Animated background circles - smaller on mobile */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-16 sm:-left-32 w-48 sm:w-96 h-48 sm:h-96 bg-[#00f5d4]/5 rounded-full blur-3xl animate-pulse" />
        <div
          className="absolute bottom-1/4 -right-16 sm:-right-32 w-48 sm:w-96 h-48 sm:h-96 bg-[#9b5de5]/5 rounded-full blur-3xl animate-pulse"
          style={{ animationDelay: "1s" }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] bg-[#00bbf9]/3 rounded-full blur-3xl animate-pulse hidden sm:block"
          style={{ animationDelay: "2s" }}
        />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6">
        {/* Hero Title */}
        <div className="text-center mb-4 sm:mb-8">
          <h1 className="text-3xl sm:text-5xl md:text-7xl font-black mb-2 sm:mb-4">
            <span className="bg-gradient-to-r from-[#00f5d4] via-[#00bbf9] to-[#9b5de5] bg-clip-text text-transparent animate-gradient bg-[length:200%_200%]">
              AI IMPOSTOR
            </span>
          </h1>
          <p className="text-sm sm:text-xl text-gray-400 max-w-2xl mx-auto px-4">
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
