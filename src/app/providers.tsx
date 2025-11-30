"use client";

import { ReactNode } from "react";
import { GameProvider } from "@/context/GameContext";
import { Header } from "@/components";
import { LeaderboardSidebarClient } from "@/components/LeaderboardSidebarClient";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <GameProvider>
      <main className="h-screen flex flex-col bg-[#0a0a0f] text-white overflow-hidden hex-bg">
        <Header />
        <div className="flex-1 flex overflow-hidden">
          <LeaderboardSidebarClient />
          {children}
        </div>
      </main>
    </GameProvider>
  );
}

