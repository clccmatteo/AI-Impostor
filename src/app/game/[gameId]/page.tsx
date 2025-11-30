"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useGame } from "@/context/GameContext";

export default function GamePage() {
  const params = useParams();
  const router = useRouter();
  const { gameState, loading } = useGame();
  const gameId = params.gameId as string;

  // Redirect to the correct phase
  useEffect(() => {
    if (gameState?.phase) {
      router.replace(`/game/${gameId}/${gameState.phase}`);
    }
  }, [gameState?.phase, gameId, router]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-[#00f5d4] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-[#00f5d4] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Loading game...</p>
      </div>
    </div>
  );
}

