"use client";

import { ReactNode } from "react";
import { GameProvider, useGame } from "@/context/GameContext";
import { Header } from "@/components";
import { LeaderboardSidebarClient } from "@/components/LeaderboardSidebarClient";

function MainContent({ children }: { children: ReactNode }) {
  const { isInGame } = useGame();

  if (!isInGame) {
    // Landing page layout - no sidebars, full scroll
    return (
      <main className="min-h-screen flex flex-col bg-[#0a0a0f] text-white hex-bg">
        <Header />
        <div className="flex-1 pt-[72px]">{children}</div>
      </main>
    );
  }

  // Game layout - fixed height, sidebars
  return (
    <main className="h-screen flex flex-col bg-[#0a0a0f] text-white overflow-hidden hex-bg">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <LeaderboardSidebarClient />
        {children}
      </div>
    </main>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <GameProvider>
      <MainContent>{children}</MainContent>
    </GameProvider>
  );
}
