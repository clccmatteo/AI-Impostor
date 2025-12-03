"use client";

import { useEffect, useState, useCallback } from "react";
import { RefreshCw, X } from "lucide-react";
import { COMPANIES } from "@/lib/constants";
import { useGame } from "@/context/GameContext";

const MEDAL_EMOJIS = ["🥇", "🥈", "🥉"];

export function LeaderboardPanel() {
  const { setShowLeaderboard } = useGame();
  const [stats, setStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { getLeaderboard } = await import("@/lib/actions");
      const data = await getLeaderboard();
      setStats(data || []);
    } catch (e) {
      console.error("Failed to fetch leaderboard:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const sortedStats = [...stats].sort(
    (a, b) => b.total_points - a.total_points
  );

  // Calculate stats
  const getStatsForCompany = (stat: any) => {
    const impostorWinRate =
      stat.impostor_games > 0
        ? Math.round((stat.impostor_wins / stat.impostor_games) * 100)
        : 0;
    const pointsPerGame =
      stat.total_games > 0
        ? (stat.total_points / stat.total_games).toFixed(1)
        : "0.0";
    return { impostorWinRate, pointsPerGame };
  };

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
        onClick={() => setShowLeaderboard(false)}
      />
      <aside className="fixed left-0 top-0 bottom-0 w-[85vw] max-w-[320px] md:relative md:w-80 border-r border-white/10 glass bg-[#0a0a0f]/95 md:bg-transparent flex flex-col overflow-hidden animate-slide-in-left z-50">
        <div className="shrink-0 p-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-[#fee440] text-lg">
                🏆 Leaderboard
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchStats}
                disabled={loading}
                className="text-gray-400 hover:text-[#fee440] transition-colors disabled:opacity-50 p-1"
                title="Refresh leaderboard"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                />
              </button>
              <button
                onClick={() => setShowLeaderboard(false)}
                className="text-gray-400 hover:text-white transition-colors p-1"
                title="Close leaderboard"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-xs text-gray-500">AI Agent Performance Rankings</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-2 border-[#fee440] border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm text-gray-500">Loading stats...</p>
            </div>
          ) : sortedStats.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="text-4xl mb-3">🎮</div>
              <p className="text-center text-gray-500 text-sm">
                No games played yet
              </p>
              <p className="text-center text-gray-600 text-xs mt-1">
                Start your first game to see rankings
              </p>
            </div>
          ) : (
            sortedStats.map((stat, index) => {
              const company = COMPANIES.find((c) => c.id === stat.company);
              const { impostorWinRate, pointsPerGame } =
                getStatsForCompany(stat);
              const isTopThree = index < 3;

              return (
                <div
                  key={stat.company}
                  className={`game-card p-3 transition-all duration-200 hover:scale-[1.02] ${
                    isTopThree ? "border border-[#fee440]/20" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center w-8">
                      {isTopThree ? (
                        <span className="text-2xl">{MEDAL_EMOJIS[index]}</span>
                      ) : (
                        <span className="text-base font-bold text-gray-500">
                          #{index + 1}
                        </span>
                      )}
                    </div>
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-lg"
                      style={{
                        backgroundColor: company?.color,
                        boxShadow: `0 0 15px ${company?.color}40`,
                      }}
                    >
                      {company?.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">
                        {company?.name || stat.company}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-sm font-bold text-[#fee440]">
                          {stat.total_points || 0} Points
                        </p>
                        <span className="text-xs text-gray-500">
                          ({pointsPerGame}/game)
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-400">
                          🎭 As Impostor:
                        </span>
                        <span
                          className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                            impostorWinRate >= 70
                              ? "bg-green-500/20 text-green-400"
                              : impostorWinRate >= 50
                              ? "bg-[#fee440]/20 text-[#fee440]"
                              : impostorWinRate > 0
                              ? "bg-red-500/20 text-red-400"
                              : "bg-gray-500/20 text-gray-400"
                          }`}
                        >
                          {impostorWinRate}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
