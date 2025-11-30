"use client";

import { useGame } from "@/context/GameContext";
import { LeaderboardPanel } from "./LeaderboardPanel";

export function LeaderboardSidebarClient() {
  const { showLeaderboard } = useGame();

  if (!showLeaderboard) {
    return null;
  }

  return <LeaderboardPanel />;
}

