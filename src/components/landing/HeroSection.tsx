"use client";

import { useState } from "react";
import { AgentCircle } from "../AgentCircle";

interface HeroSectionProps {
  selectedModels: Record<string, string>;
  onModelChange: (companyId: string, model: string) => void;
  onStartGame: () => void;
  onStartGameWithWord: (customWord: string) => void;
  isStarting: boolean;
}

export function HeroSection({
  selectedModels,
  onModelChange,
  onStartGame,
  onStartGameWithWord,
  isStarting,
}: HeroSectionProps) {
  const [showModal, setShowModal] = useState(false);
  const [customWord, setCustomWord] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleCustomWordSubmit = async () => {
    if (!customWord.trim()) return;
    setIsGenerating(true);
    try {
      await onStartGameWithWord(customWord.trim());
    } finally {
      setIsGenerating(false);
      setShowModal(false);
      setCustomWord("");
    }
  };

  const centerContent = (
    <div className="text-center">
      <p className="text-[10px] sm:text-xs text-gray-500 uppercase tracking-wider mb-1 sm:mb-2">
        Ready to Play
      </p>
      <p className="text-gray-400 text-xs sm:text-sm mb-3 sm:mb-4 px-2">
        Select AI models and start Multi-Agent Round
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
      {/* Custom word toggle */}
      <button
        onClick={() => setShowModal(true)}
        disabled={isStarting}
        className="block mx-auto mt-3 text-[10px] sm:text-xs text-[#00f5d4]/70 hover:text-[#00f5d4] transition-colors underline underline-offset-2"
      >
        or use your own secret word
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
          <p className="text-base sm:text-xl md:text-2xl font-semibold text-[#00f5d4]/80 mb-2 sm:mb-3">
            Multi-Model Social Deduction Arena
          </p>
          <p className="text-xs sm:text-base text-gray-400 max-w-2xl mx-auto px-4">
            Orchestrating OpenAI, Anthropic, Google, xAi, Meta & Mistral via
            Vercel AI Gateway in a real-time Turing Test battle. Who
            hallucinates better?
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

      {/* Custom Word Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => !isGenerating && setShowModal(false)}
          />

          {/* Modal */}
          <div className="relative bg-[#0d0d1a] border border-white/10 rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-2xl">
            {/* Close button */}
            <button
              onClick={() => setShowModal(false)}
              disabled={isGenerating}
              className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors disabled:opacity-50"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            {/* Modal content */}
            <div className="text-center mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
                Custom Secret Word
              </h2>
              <p className="text-sm text-gray-400">
                Enter your own secret word. The AI will play with your custom
                word.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="customWord"
                  className="block text-sm font-medium text-gray-400 mb-2"
                >
                  Secret Word
                </label>
                <input
                  id="customWord"
                  type="text"
                  value={customWord}
                  onChange={(e) => setCustomWord(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && handleCustomWordSubmit()
                  }
                  placeholder="e.g., Blockchain, Spaghetti, Volcano..."
                  disabled={isGenerating}
                  className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#00f5d4]/50 focus:ring-1 focus:ring-[#00f5d4]/30 transition-all disabled:opacity-50"
                  autoFocus
                />
              </div>

              <button
                onClick={handleCustomWordSubmit}
                disabled={!customWord.trim() || isGenerating}
                className="w-full btn-primary py-3 text-base relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="relative z-10 flex items-center justify-center gap-2">
                  {isGenerating ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Generating category...</span>
                    </>
                  ) : (
                    <>
                      <span>🎯</span>
                      <span>Start with Custom Word</span>
                    </>
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
