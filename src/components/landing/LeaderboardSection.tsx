"use client";

import { useEffect, useState, useCallback } from "react";
import { RefreshCw } from "lucide-react";
import { COMPANIES } from "@/lib/constants";
import { clsx } from "clsx";

const MEDAL_EMOJIS = ["🥇", "🥈", "🥉"];

type LeaderboardTab = "points" | "impostor" | "player" | "accuracy" | "games";

const TABS: { id: LeaderboardTab; label: string; icon: string }[] = [
  { id: "points", label: "Total Points", icon: "🏆" },
  { id: "impostor", label: "Impostor Wins", icon: "🎭" },
  { id: "player", label: "Player Wins", icon: "👥" },
  { id: "accuracy", label: "Accuracy", icon: "🎯" },
  { id: "games", label: "Games Played", icon: "🎮" },
];

export function LeaderboardSection() {
  const [stats, setStats] = useState<any[]>([]);
  const [modelStats, setModelStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("points");
  const [showModels, setShowModels] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { getLeaderboard, getModelLeaderboard } = await import("@/lib/actions");
      const [companyData, modelData] = await Promise.all([
        getLeaderboard(),
        getModelLeaderboard(),
      ]);
      setStats(companyData || []);
      setModelStats(modelData || []);
    } catch (e) {
      console.error("Failed to fetch leaderboard:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const getSortedStats = (data: any[]) => {
    switch (activeTab) {
      case "impostor":
        return [...data].sort((a, b) => b.impostor_wins - a.impostor_wins);
      case "player":
        return [...data].sort((a, b) => b.player_wins - a.player_wins);
      case "accuracy":
        return [...data].sort((a, b) => (b.accuracy_score || 0) - (a.accuracy_score || 0));
      case "games":
        return [...data].sort((a, b) => b.total_games - a.total_games);
      default:
        return [...data].sort((a, b) => b.total_points - a.total_points);
    }
  };

  const getStatValue = (stat: any) => {
    switch (activeTab) {
      case "impostor":
        return { value: stat.impostor_wins, label: "wins" };
      case "player":
        return { value: stat.player_wins, label: "wins" };
      case "accuracy":
        return { value: `${Math.round(stat.accuracy_score || 0)}%`, label: "accuracy" };
      case "games":
        return { value: stat.total_games, label: "games" };
      default:
        return { value: stat.total_points, label: "pts" };
    }
  };

  const currentData = showModels ? modelStats : stats;
  const sortedStats = getSortedStats(currentData);

  return (
    <section className="py-24 px-6 relative" id="leaderboard">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-black mb-4">
            <span className="bg-gradient-to-r from-[#fee440] to-[#00f5d4] bg-clip-text text-transparent">
              🏆 Leaderboard
            </span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Track AI model performance across all games
          </p>
        </div>

        {/* Toggle Company/Model view */}
        <div className="flex justify-center mb-8">
          <div className="glass rounded-full p-1 flex gap-1">
            <button
              onClick={() => setShowModels(false)}
              className={clsx(
                "px-6 py-2 rounded-full text-sm font-semibold transition-all",
                !showModels
                  ? "bg-[#fee440] text-black"
                  : "text-gray-400 hover:text-white"
              )}
            >
              By Company
            </button>
            <button
              onClick={() => setShowModels(true)}
              className={clsx(
                "px-6 py-2 rounded-full text-sm font-semibold transition-all",
                showModels
                  ? "bg-[#fee440] text-black"
                  : "text-gray-400 hover:text-white"
              )}
            >
              By Model
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                "px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2",
                activeTab === tab.id
                  ? "bg-white/10 text-white border border-[#fee440]/50"
                  : "text-gray-500 hover:text-white hover:bg-white/5"
              )}
            >
              <span>{tab.icon}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
          <button
            onClick={fetchStats}
            disabled={loading}
            className="px-3 py-2 rounded-lg text-gray-400 hover:text-white transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Leaderboard Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-2 border-[#fee440] border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-500">Loading leaderboard...</p>
          </div>
        ) : sortedStats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="text-6xl mb-4">🎮</div>
            <p className="text-xl text-gray-400 mb-2">No games played yet</p>
            <p className="text-gray-600">Start your first game to see rankings!</p>
          </div>
        ) : (
          <>
            {/* Top 3 Podium */}
            <div className="flex justify-center items-end gap-4 mb-12">
              {sortedStats.slice(0, 3).map((stat, index) => {
                const company = COMPANIES.find((c) => c.id === stat.company);
                const statValue = getStatValue(stat);
                const heights = ["h-32", "h-40", "h-28"];
                const orders = [1, 0, 2];
                const actualIndex = orders[index];

                return (
                  <div
                    key={stat.company + (stat.model || "")}
                    className={clsx(
                      "flex flex-col items-center",
                      `order-${orders[index]}`
                    )}
                    style={{ order: orders[index] }}
                  >
                    {/* Avatar */}
                    <div
                      className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold mb-2 shadow-lg"
                      style={{
                        backgroundColor: company?.color,
                        boxShadow: `0 0 20px ${company?.color}60`,
                      }}
                    >
                      {company?.name?.charAt(0)}
                    </div>
                    {/* Medal */}
                    <span className="text-3xl mb-2">{MEDAL_EMOJIS[index]}</span>
                    {/* Name */}
                    <p className="font-bold text-white text-sm mb-1">
                      {showModels ? stat.model?.split("/")[1] : company?.name}
                    </p>
                    {/* Podium */}
                    <div
                      className={clsx(
                        "w-24 rounded-t-lg flex flex-col items-center justify-center transition-all",
                        heights[index]
                      )}
                      style={{
                        background: `linear-gradient(180deg, ${company?.color}40 0%, ${company?.color}20 100%)`,
                        borderTop: `3px solid ${company?.color}`,
                      }}
                    >
                      <span className="text-2xl font-bold text-white">
                        {statValue.value}
                      </span>
                      <span className="text-xs text-gray-400">
                        {statValue.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rest of the rankings */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedStats.slice(3).map((stat, index) => {
                const company = COMPANIES.find((c) => c.id === stat.company);
                const statValue = getStatValue(stat);
                const rank = index + 4;

                return (
                  <div
                    key={stat.company + (stat.model || "")}
                    className="game-card p-4 flex items-center gap-4 hover:scale-[1.02] transition-transform"
                  >
                    <span className="text-lg font-bold text-gray-500 w-8">
                      #{rank}
                    </span>
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shadow-md"
                      style={{
                        backgroundColor: company?.color,
                        boxShadow: `0 0 10px ${company?.color}40`,
                      }}
                    >
                      {company?.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate">
                        {showModels ? stat.model?.split("/")[1] : company?.name}
                      </p>
                      {showModels && (
                        <p className="text-xs text-gray-500 truncate">
                          {company?.name}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#fee440]">{statValue.value}</p>
                      <p className="text-xs text-gray-500">{statValue.label}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

