
import React from 'react';
import { GamePhase } from '@/types';

interface HeaderProps {
  gameId?: string;
  round: number;
  phase: GamePhase;
  playersLeft: number;
}

export const Header: React.FC<HeaderProps> = ({ round, playersLeft }) => {
  return (
    <header className="p-4 border-b flex justify-between items-center bg-gray-50">
      <button className="p-2 border rounded">☰ Leaderboard</button>
      <h1 className="text-xl font-bold tracking-wider">AI IMPOSTOR GAME</h1>
      <div className="flex items-center gap-4">
        <span className="text-sm text-gray-600">ROUND {round} • {playersLeft} PLAYERS LEFT</span>
        <button className="p-2 border rounded">👁️ Reveal</button>
      </div>
    </header>
  );
};

