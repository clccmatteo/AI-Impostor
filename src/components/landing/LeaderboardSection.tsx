"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { RefreshCw, Activity, Cpu } from "lucide-react";
import { COMPANIES } from "@/lib/constants";
import { clsx } from "clsx";

const MEDAL_EMOJIS = ["🥇", "🥈", "🥉"];

type LeaderboardTab =
  | "points"
  | "ppg"
  | "impostor_win_rate"
  | "player_win_rate"
  | "guess_rate";

const TABS: { id: LeaderboardTab; label: string; icon: string }[] = [
  { id: "points", label: "Total Points", icon: "🏆" },
  { id: "ppg", label: "Points/Game", icon: "📊" },
  { id: "impostor_win_rate", label: "Impostor Win %", icon: "🎭" },
  { id: "player_win_rate", label: "Player Win %", icon: "👥" },
  { id: "guess_rate", label: "Guess Success %", icon: "🎯" },
];

export function LeaderboardSection() {
  const [stats, setStats] = useState<any[]>([]);
  const [modelStats, setModelStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("points");
  const [showModels, setShowModels] = useState(false);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [tabIndicatorStyle, setTabIndicatorStyle] = useState({
    left: 0,
    width: 0,
  });

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const { getLeaderboard, getModelLeaderboard } = await import(
        "@/lib/actions"
      );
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

  // Update tab indicator position
  useEffect(() => {
    if (tabsRef.current) {
      const activeButton = tabsRef.current.querySelector(
        `[data-tab="${activeTab}"]`
      ) as HTMLElement;
      if (activeButton) {
        setTabIndicatorStyle({
          left: activeButton.offsetLeft,
          width: activeButton.offsetWidth,
        });
      }
    }
  }, [activeTab]);

  const getSortedStats = (data: any[]) => {
    switch (activeTab) {
      case "ppg":
        return [...data].sort((a, b) => {
          const aPPG = a.total_games > 0 ? a.total_points / a.total_games : 0;
          const bPPG = b.total_games > 0 ? b.total_points / b.total_games : 0;
          return bPPG - aPPG;
        });
      case "impostor_win_rate":
        return [...data].sort((a, b) => {
          const aRate =
            a.impostor_games > 0 ? a.impostor_wins / a.impostor_games : 0;
          const bRate =
            b.impostor_games > 0 ? b.impostor_wins / b.impostor_games : 0;
          return bRate - aRate;
        });
      case "player_win_rate":
        return [...data].sort((a, b) => {
          const aRate = a.player_games > 0 ? a.player_wins / a.player_games : 0;
          const bRate = b.player_games > 0 ? b.player_wins / b.player_games : 0;
          return bRate - aRate;
        });
      case "guess_rate":
        return [...data].sort((a, b) => {
          const aRate =
            a.impostor_caught > 0
              ? a.impostor_guessed_correct / a.impostor_caught
              : 0;
          const bRate =
            b.impostor_caught > 0
              ? b.impostor_guessed_correct / b.impostor_caught
              : 0;
          return bRate - aRate;
        });
      default:
        return [...data].sort((a, b) => b.total_points - a.total_points);
    }
  };

  const getStatValue = (stat: any) => {
    switch (activeTab) {
      case "ppg":
        const ppg =
          stat.total_games > 0
            ? (stat.total_points / stat.total_games).toFixed(2)
            : "0.00";
        return { value: ppg, label: "pts/game" };
      case "impostor_win_rate":
        const iWinRate =
          stat.impostor_games > 0
            ? Math.round((stat.impostor_wins / stat.impostor_games) * 100)
            : 0;
        return {
          value: `${iWinRate}%`,
          label: `${stat.impostor_wins}/${stat.impostor_games}`,
          subLabel: "impostor",
        };
      case "player_win_rate":
        const pWinRate =
          stat.player_games > 0
            ? Math.round((stat.player_wins / stat.player_games) * 100)
            : 0;
        return {
          value: `${pWinRate}%`,
          label: `${stat.player_wins}/${stat.player_games}`,
          subLabel: "player",
        };
      case "guess_rate":
        const guessRate =
          stat.impostor_caught > 0
            ? Math.round(
                (stat.impostor_guessed_correct / stat.impostor_caught) * 100
              )
            : 0;
        return {
          value: `${guessRate}%`,
          label: `${stat.impostor_guessed_correct}/${stat.impostor_caught}`,
          subLabel: "guessed",
        };
      default:
        return { value: stat.total_points, label: "pts" };
    }
  };

  const currentData = showModels ? modelStats : stats;
  const sortedStats = getSortedStats(currentData);

  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 relative" id="leaderboard">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-12">
          {/* Benchmark Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00f5d4]/10 border border-[#00f5d4]/30 mb-4">
            <Activity className="w-3.5 h-3.5 text-[#00f5d4]" />
            <span className="text-[#00f5d4] text-xs font-semibold tracking-wide uppercase">
              Live Model Reasoning Benchmark
            </span>
            <span className="w-2 h-2 rounded-full bg-[#00f5d4] animate-pulse" />
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black mb-4">
            <span className="bg-gradient-to-r from-[#fee440] to-[#00f5d4] bg-clip-text text-transparent">
              🏆 Leaderboard
            </span>
          </h2>
          <p className="text-gray-400 text-base sm:text-lg max-w-2xl mx-auto px-2">
            Real-time evaluation of deceptive capabilities and reasoning across
            providers
          </p>

          {/* Stats pills */}
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 text-gray-400 text-xs">
              <Cpu className="w-3 h-3" />
              <span>{stats.length + modelStats.length} models tracked</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 text-gray-400 text-xs">
              <span>⚡</span>
              <span>Updated in real-time</span>
            </div>
          </div>
        </div>

        {/* Toggle Company/Model view */}
        <div className="flex justify-center mb-6 sm:mb-8">
          <div className="glass rounded-full p-1 flex gap-1 relative overflow-hidden">
            {/* Animated background indicator */}
            <div
              className="absolute top-1 bottom-1 bg-[#fee440] rounded-full transition-all duration-300 ease-out"
              style={{
                left: showModels ? "calc(50% + 2px)" : "4px",
                width: "calc(50% - 6px)",
              }}
            />
            <button
              onClick={() => setShowModels(false)}
              className={clsx(
                "relative z-10 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300",
                !showModels
                  ? "text-black scale-[1.02]"
                  : "text-gray-400 hover:text-white"
              )}
            >
              By Company
            </button>
            <button
              onClick={() => setShowModels(true)}
              className={clsx(
                "relative z-10 px-4 sm:px-6 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300",
                showModels
                  ? "text-black scale-[1.02]"
                  : "text-gray-400 hover:text-white"
              )}
            >
              By Model
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          ref={tabsRef}
          className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mb-6 sm:mb-8 px-2 relative"
        >
          {/* Animated tab indicator (desktop only) */}
          <div
            className="absolute hidden sm:block h-full rounded-lg bg-white/10 border border-[#fee440]/50 transition-all duration-300 ease-out pointer-events-none"
            style={{
              left: `${tabIndicatorStyle.left}px`,
              width: `${tabIndicatorStyle.width}px`,
              opacity: tabIndicatorStyle.width > 0 ? 1 : 0,
            }}
          />
          {TABS.map((tab) => (
            <button
              key={tab.id}
              data-tab={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                "relative z-10 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1 sm:gap-2",
                activeTab === tab.id
                  ? "text-white sm:bg-transparent bg-white/10 border border-[#fee440]/50 sm:border-transparent scale-105 sm:scale-100"
                  : "text-gray-500 hover:text-white hover:bg-white/5 hover:scale-[1.02]"
              )}
            >
              <span
                className={clsx(
                  "transition-transform duration-200",
                  activeTab === tab.id && "scale-110"
                )}
              >
                {tab.icon}
              </span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
          <button
            onClick={fetchStats}
            disabled={loading}
            className="relative z-10 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-all duration-200 disabled:opacity-50 hover:scale-105"
            title="Refresh"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 ${
                loading ? "animate-spin" : "hover:rotate-180"
              }`}
            />
          </button>
        </div>

        {/* Leaderboard Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 sm:py-20">
            <div className="w-10 h-10 sm:w-12 sm:h-12 border-2 border-[#fee440] border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-gray-500 text-sm sm:text-base">
              Loading leaderboard...
            </p>
          </div>
        ) : sortedStats.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 sm:py-20">
            <div className="text-4xl sm:text-6xl mb-4">🎮</div>
            <p className="text-lg sm:text-xl text-gray-400 mb-2">
              No games played yet
            </p>
            <p className="text-gray-600 text-sm sm:text-base">
              Start your first game to see rankings!
            </p>
          </div>
        ) : (
          <>
            {/* Top 3 Podium */}
            <div className="flex justify-center items-end gap-2 sm:gap-4 mb-8 sm:mb-12">
              {sortedStats.slice(0, 3).map((stat, index) => {
                const company = COMPANIES.find((c) => c.id === stat.company);
                const statValue = getStatValue(stat);
                const heights = [
                  "h-28 sm:h-40",
                  "h-24 sm:h-32",
                  "h-20 sm:h-28",
                ];
                const orders = [1, 0, 2];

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
                      className="w-10 h-10 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-white text-sm sm:text-xl font-bold mb-1 sm:mb-2 shadow-lg"
                      style={{
                        backgroundColor: company?.color,
                        boxShadow: `0 0 20px ${company?.color}60`,
                      }}
                    >
                      {company?.name?.charAt(0)}
                    </div>
                    {/* Medal */}
                    <span className="text-xl sm:text-3xl mb-1 sm:mb-2">
                      {MEDAL_EMOJIS[index]}
                    </span>
                    {/* Name */}
                    <p className="font-bold text-white text-[10px] sm:text-sm mb-1 text-center max-w-[60px] sm:max-w-none truncate">
                      {showModels ? stat.model?.split("/")[1] : company?.name}
                    </p>
                    {/* Podium */}
                    <div
                      className={clsx(
                        "w-16 sm:w-24 rounded-t-lg flex flex-col items-center justify-center transition-all",
                        heights[index]
                      )}
                      style={{
                        background: `linear-gradient(180deg, ${company?.color}40 0%, ${company?.color}20 100%)`,
                        borderTop: `3px solid ${company?.color}`,
                      }}
                    >
                      <span className="text-lg sm:text-2xl font-bold text-white">
                        {statValue.value}
                      </span>
                      <span className="text-[9px] sm:text-xs text-gray-400">
                        {statValue.label}
                      </span>
                      {statValue.subLabel && (
                        <span className="text-[8px] sm:text-[10px] text-gray-500">
                          {statValue.subLabel}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rest of the rankings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {sortedStats.slice(3).map((stat, index) => {
                const company = COMPANIES.find((c) => c.id === stat.company);
                const statValue = getStatValue(stat);
                const rank = index + 4;

                return (
                  <div
                    key={stat.company + (stat.model || "")}
                    className="game-card p-3 sm:p-4 flex items-center gap-2 sm:gap-4 hover:scale-[1.02] transition-transform"
                  >
                    <span className="text-sm sm:text-lg font-bold text-gray-500 w-6 sm:w-8">
                      #{rank}
                    </span>
                    <div
                      className="w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white text-xs sm:text-sm font-bold shadow-md shrink-0"
                      style={{
                        backgroundColor: company?.color,
                        boxShadow: `0 0 10px ${company?.color}40`,
                      }}
                    >
                      {company?.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white text-sm sm:text-base truncate">
                        {showModels ? stat.model?.split("/")[1] : company?.name}
                      </p>
                      {showModels && (
                        <p className="text-[10px] sm:text-xs text-gray-500 truncate">
                          {company?.name}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-[#fee440] text-sm sm:text-base">
                        {statValue.value}
                      </p>
                      <p className="text-[10px] sm:text-xs text-gray-500">
                        {statValue.label}
                      </p>
                      {statValue.subLabel && (
                        <p className="text-[9px] sm:text-[10px] text-gray-600">
                          {statValue.subLabel}
                        </p>
                      )}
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
