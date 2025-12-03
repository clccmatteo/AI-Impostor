"use client";

import React, { useEffect, useState } from "react";
import { PlayerStats } from "@/types";
import { COMPANIES } from "@/lib/constants";
import { getLeaderboard } from "@/lib/actions";

export const LeaderboardSidebar = () => {
  const [stats, setStats] = useState<PlayerStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await getLeaderboard();
        setStats(data || []);
      } catch (e) {
        console.error("Failed to fetch leaderboard:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();

    // Refresh every 10 seconds
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  // Sort by total points descending
  const sortedStats = [...stats].sort((a, b) => b.total_points - a.total_points);

  return (
    <aside className="w-72 border-r border-slate-200 bg-gradient-to-b from-slate-50 to-white p-4 hidden md:block overflow-y-auto">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">🏆</span>
        <h2 className="font-bold text-lg text-slate-800">Leaderboard</h2>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-16 bg-slate-100 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : sortedStats.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-slate-400 text-sm">No games played yet</p>
          <p className="text-slate-300 text-xs mt-1">
            Start a game to see stats!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedStats.map((stat, index) => {
            const company = COMPANIES.find((c) => c.id === stat.company);
            const impostorWinRate =
              stat.impostor_games > 0
                ? Math.round((stat.impostor_wins / stat.impostor_games) * 100)
                : 0;
            const pointsPerGame = 
              stat.total_games > 0 
                ? (stat.total_points / stat.total_games).toFixed(1)
                : "0.0";

            return (
              <div
                key={stat.company}
                className="relative p-3 rounded-xl bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow"
              >
                {/* Rank Badge */}
                <div className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-slate-800 text-white text-xs font-bold flex items-center justify-center">
                  {index + 1}
                </div>

                <div className="flex items-center gap-3">
                  {/* Company Avatar */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: company?.color || "#666" }}
                  >
                    {company?.name?.charAt(0) || "?"}
                  </div>

                  {/* Stats */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 truncate">
                      {company?.name || stat.company}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="flex items-center gap-1 font-bold text-amber-600">
                        🏆 {stat.total_points || 0}
                      </span>
                      <span>·</span>
                      <span>{pointsPerGame}/game</span>
                    </div>
                  </div>

                  {/* Impostor Win Rate Ring */}
                  <div className="relative w-10 h-10">
                    <svg className="w-10 h-10 transform -rotate-90">
                      <circle
                        cx="20"
                        cy="20"
                        r="16"
                        stroke="#e2e8f0"
                        strokeWidth="4"
                        fill="none"
                      />
                      <circle
                        cx="20"
                        cy="20"
                        r="16"
                        stroke={company?.color || "#10b981"}
                        strokeWidth="4"
                        fill="none"
                        strokeDasharray={`${impostorWinRate} 100`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-700">
                      {impostorWinRate}
                    </span>
                  </div>
                </div>

                {/* Role breakdown */}
                <div className="mt-2 flex gap-2 text-xs">
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">
                    👥 {stat.player_wins || 0}/{stat.player_games || 0}
                  </span>
                  <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded-full">
                    🎭 {stat.impostor_wins || 0}/{stat.impostor_games || 0}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-slate-100">
        <p className="text-xs text-slate-400 text-center">
          Ring = Impostor Win % · Points/Game shown
        </p>
      </div>
    </aside>
  );
};

