"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useGame } from "@/context/GameContext";
import { AgentCircle } from "@/components";

export default function SetupPhase() {
  const params = useParams();
  const router = useRouter();
  const { gameState } = useGame();
  const gameId = params.gameId as string;

  // Redirect when phase changes from setup
  useEffect(() => {
    if (gameState?.phase && gameState.phase !== "setup") {
      router.replace(`/game/${gameId}/${gameState.phase}`);
    }
  }, [gameState?.phase, gameId, router]);

  const centerContent = (
    <>
      <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">
        Setting up
      </p>
      <div className="w-8 h-8 border-2 border-[#00f5d4] border-t-transparent rounded-full animate-spin mx-auto" />
    </>
  );

  return (
    <>
      <AgentCircle centerContent={centerContent} />

      <div className="shrink-0 p-4 border-t border-white/10 glass mt-4">
        <div className="flex items-center justify-center gap-4">
          <div className="flex items-center gap-2 text-[#00f5d4]">
            <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            <span>Initializing game...</span>
          </div>
        </div>
      </div>
    </>
  );
}

