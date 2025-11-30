"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useGame } from "@/context/GameContext";
import { AgentCircle, ActivityLogClient } from "@/components";
import { createGameWithModels } from "@/lib/actions";
import { COMPANIES } from "@/lib/constants";

export default function Home() {
  const router = useRouter();
  const { setIsAutoPlaying, addLog, resetGameState } = useGame();

  // State for selected models per company
  const [selectedModels, setSelectedModels] = useState<Record<string, string>>(
    () => Object.fromEntries(COMPANIES.map((c) => [c.id, c.model]))
  );

  const handleModelChange = (companyId: string, model: string) => {
    setSelectedModels((prev) => ({ ...prev, [companyId]: model }));
  };

  const handleStartGame = async () => {
    try {
      resetGameState();

      addLog({
        type: "system",
        title: "New Game Started",
        content: "Initializing agents and selecting secret word...",
      });

      const newGameId = await createGameWithModels(selectedModels);
      setIsAutoPlaying(true);

      addLog({
        type: "system",
        title: "Game Ready",
        content: "6 AI agents are ready. Let the clue phase begin!",
      });

      // Navigate to the game
      router.push(`/game/${newGameId}`);
    } catch (err) {
      console.error(err);
      addLog({
        type: "error",
        title: "Error",
        content: "Failed to create game",
      });
    }
  };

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
      {/* Game Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Center Arena */}
        <div className="flex-1 flex flex-col p-6 overflow-hidden">
          <AgentCircle
            centerContent={centerContent}
            selectedModels={selectedModels}
            onModelChange={handleModelChange}
          />

          {/* Control Bar */}
          <div className="shrink-0 p-4 mt-4">
            <div className="flex items-center justify-center gap-4">
              <button onClick={handleStartGame} className="btn-glass">
                🎮 Start New Game
              </button>
            </div>
          </div>
        </div>

        {/* Activity Log Sidebar */}
        <ActivityLogClient />
      </div>
    </div>
  );
}
