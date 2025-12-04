"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useGame } from "@/context/GameContext";
import { AgentCircle, ActivityLogClient } from "@/components";
import { createGameWithModels } from "@/lib/actions";
import { COMPANIES } from "@/lib/constants";
import {
  HeroSection,
  RulesSection,
  TikTokSection,
  LeaderboardSection,
  HackathonSection,
  AboutFooter,
} from "@/components/landing";

export default function Home() {
  const router = useRouter();
  const { setIsAutoPlaying, addLog, resetGameState, isInGame, setIsInGame } =
    useGame();

  // State for selected models per company
  const [selectedModels, setSelectedModels] = useState<Record<string, string>>(
    () => Object.fromEntries(COMPANIES.map((c) => [c.id, c.model]))
  );

  // Transition state
  const [isStarting, setIsStarting] = useState(false);
  const [showTransition, setShowTransition] = useState(false);

  // Custom word modal state
  const [showCustomWordModal, setShowCustomWordModal] = useState(false);
  const [customWord, setCustomWord] = useState("");
  const [isGeneratingCategory, setIsGeneratingCategory] = useState(false);

  const handleModelChange = (companyId: string, model: string) => {
    setSelectedModels((prev) => ({ ...prev, [companyId]: model }));
  };

  const handleShuffleModels = () => {
    const shuffled = Object.fromEntries(
      COMPANIES.map((company) => {
        // Filter out Gemini 3 Pro (known to have issues)
        const eligibleModels = company.availableModels.filter(
          (m) => m.id !== "google/gemini-3-pro-preview"
        );
        const randomModel =
          eligibleModels[Math.floor(Math.random() * eligibleModels.length)];
        return [company.id, randomModel.id];
      })
    );
    setSelectedModels(shuffled);
  };

  const handleStartGame = async () => {
    try {
      setIsStarting(true);
      setShowTransition(true);

      resetGameState();

      addLog({
        type: "system",
        title: "New Game Started",
        content: "Initializing agents and selecting secret word...",
      });

      const newGameId = await createGameWithModels(selectedModels);
      setIsAutoPlaying(true);
      setIsInGame(true);

      addLog({
        type: "system",
        title: "Game Ready",
        content: "6 AI agents are ready. Let the clue phase begin!",
      });

      // Small delay for transition animation
      setTimeout(() => {
        router.push(`/game/${newGameId}`);
      }, 500);
    } catch (err) {
      console.error(err);
      setIsStarting(false);
      setShowTransition(false);
      addLog({
        type: "error",
        title: "Error",
        content: "Failed to create game",
      });
    }
  };

  const handleStartGameWithWord = async (word: string) => {
    try {
      setIsStarting(true);
      setShowTransition(true);

      resetGameState();

      addLog({
        type: "system",
        title: "New Game Started",
        content: `Using custom word: "${word}". Generating category via AI...`,
      });

      const newGameId = await createGameWithModels(selectedModels, word);
      setIsAutoPlaying(true);
      setIsInGame(true);

      addLog({
        type: "system",
        title: "Game Ready",
        content: "6 AI agents are ready. Let the clue phase begin!",
      });

      // Small delay for transition animation
      setTimeout(() => {
        router.push(`/game/${newGameId}`);
      }, 500);
    } catch (err) {
      console.error(err);
      setIsStarting(false);
      setShowTransition(false);
      addLog({
        type: "error",
        title: "Error",
        content: "Failed to create game with custom word",
      });
    }
  };

  const handleCustomWordSubmit = async () => {
    if (!customWord.trim()) return;
    setIsGeneratingCategory(true);
    try {
      await handleStartGameWithWord(customWord.trim());
    } finally {
      setIsGeneratingCategory(false);
      setShowCustomWordModal(false);
      setCustomWord("");
    }
  };

  // If we're in game mode, show the game UI
  if (isInGame) {
    const centerContent = (
      <>
        <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
          Ready to Play
        </p>
        <p className="text-gray-500 italic text-sm">
          Select models and click Start
        </p>
      </>
    );

    return (
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 flex flex-col p-6 overflow-hidden">
            <AgentCircle
              centerContent={centerContent}
              selectedModels={selectedModels}
              onModelChange={handleModelChange}
            />
            <div className="shrink-0 p-4 mt-4">
              {/* Mobile: vertical stack, Desktop: horizontal */}
              <div className="flex flex-col md:flex-row items-center justify-center md:justify-between gap-4 md:gap-0">
                <div className="hidden md:block w-24" />
                <div className="flex flex-col md:flex-row items-center gap-3 md:gap-4">
                  <div className="flex items-center gap-2">
                    <button onClick={handleStartGame} className="btn-glass">
                      🎮 Start New Game
                    </button>
                    <button
                      onClick={() => setShowCustomWordModal(true)}
                      className="btn-glass !bg-[#9b5de5]/10 hover:!bg-[#9b5de5]/20 !border-[#9b5de5]/30"
                      title="Start with a custom secret word"
                    >
                      🎯 Custom Word
                    </button>
                  </div>
                  <span className="text-gray-600 text-sm">or</span>
                  <button
                    onClick={() => setIsInGame(false)}
                    className="text-gray-500 hover:text-gray-300 underline text-sm transition-colors"
                  >
                    go back to home page
                  </button>
                </div>
                <button
                  onClick={handleShuffleModels}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-white/5 rounded transition-colors mt-2 md:mt-0"
                  title="Shuffle models randomly"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Shuffle Models
                </button>
              </div>
            </div>
          </div>
          <ActivityLogClient />
        </div>

        {/* Custom Word Modal */}
        {showCustomWordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() =>
                !isGeneratingCategory && setShowCustomWordModal(false)
              }
            />

            {/* Modal */}
            <div className="relative bg-[#0d0d1a] border border-white/10 rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-2xl">
              {/* Close button */}
              <button
                onClick={() => setShowCustomWordModal(false)}
                disabled={isGeneratingCategory}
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
                    htmlFor="customWordInput"
                    className="block text-sm font-medium text-gray-400 mb-2"
                  >
                    Secret Word
                  </label>
                  <input
                    id="customWordInput"
                    type="text"
                    value={customWord}
                    onChange={(e) => setCustomWord(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleCustomWordSubmit()
                    }
                    placeholder="e.g., Blockchain, Spaghetti, Volcano..."
                    disabled={isGeneratingCategory}
                    className="w-full px-4 py-3 bg-black/30 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-[#00f5d4]/50 focus:ring-1 focus:ring-[#00f5d4]/30 transition-all disabled:opacity-50"
                    autoFocus
                  />
                </div>

                <button
                  onClick={handleCustomWordSubmit}
                  disabled={!customWord.trim() || isGeneratingCategory}
                  className="w-full btn-primary py-3 text-base relative overflow-hidden group disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    {isGeneratingCategory ? (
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
      </div>
    );
  }

  // Landing page view
  return (
    <>
      {/* Transition overlay */}
      <div
        className={`fixed inset-0 z-50 bg-[#0a0a0f] transition-opacity duration-500 pointer-events-none ${
          showTransition ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="h-full flex flex-col items-center justify-center">
          <div className="w-16 h-16 border-4 border-[#00f5d4] border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-xl font-bold text-white animate-pulse">
            Initializing Game...
          </p>
        </div>
      </div>

      {/* Landing page content */}
      <div className="landing-page overflow-y-auto overflow-x-hidden">
        <HeroSection
          selectedModels={selectedModels}
          onModelChange={handleModelChange}
          onStartGame={handleStartGame}
          onStartGameWithWord={handleStartGameWithWord}
          isStarting={isStarting}
        />
        <RulesSection />
        <TikTokSection />
        <LeaderboardSection />
        <HackathonSection />
        <AboutFooter />
      </div>
    </>
  );
}
