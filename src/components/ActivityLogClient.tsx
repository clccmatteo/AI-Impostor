"use client";

import { useGame } from "@/context/GameContext";
import { ActivityLog } from "./ActivityLog";

export function ActivityLogClient() {
  const { showActivityLog } = useGame();

  if (!showActivityLog) {
    return null;
  }

  return <ActivityLog />;
}


