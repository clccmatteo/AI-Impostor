"use client";

import { clsx } from "clsx";
import { X } from "lucide-react";
import { useGame } from "@/context/GameContext";

export function ActivityLog() {
  const { gameState, activityLog, expandedLogs, showReveal, toggleLogExpand, setShowActivityLog } =
    useGame();

  // Component to render text with blur effect on secret word
  const BlurredText = ({
    text,
    className = "",
  }: {
    text: string;
    className?: string;
  }) => {
    if (!gameState?.secretWord || showReveal) {
      return <span className={className}>{text}</span>;
    }
    const secretWord = gameState.secretWord;
    const regex = new RegExp(
      `(${secretWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
      "gi"
    );
    const parts = text.split(regex);

    return (
      <span className={className}>
        {parts.map((part, i) =>
          part.toLowerCase() === secretWord.toLowerCase() ? (
            <span
              key={i}
              className="blur-sm bg-[#f15bb5]/30 px-1 rounded select-none cursor-help"
              title="Click 'Reveal' to see the secret word"
            >
              {part}
            </span>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </span>
    );
  };

  // Get icon based on log type
  const getLogIcon = (type: string) => {
    switch (type) {
      case "description":
        return "💬";
      case "vote":
        return "🗳️";
      case "guess":
        return "🎯";
      case "result":
        return "🏆";
      case "error":
        return "⚠️";
      default:
        return "📌";
    }
  };

  return (
    <>
      {/* Mobile backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
        onClick={() => setShowActivityLog(false)}
      />
      <aside className="fixed right-0 top-0 bottom-0 w-[85vw] max-w-[320px] md:relative md:w-80 border-l border-white/10 bg-black/95 md:bg-black/40 backdrop-blur-xl flex flex-col overflow-hidden animate-slide-in-right z-50">
      {/* Header */}
      <div className="shrink-0 px-4 py-3 border-b border-white/10 bg-gradient-to-r from-[#00f5d4]/10 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[#00f5d4] animate-pulse" />
          <h3 className="font-bold text-sm tracking-wide text-white/90">
            Activity Log
          </h3>
          <span className="ml-auto text-[10px] text-gray-500 font-mono">
            {activityLog.length} entries
          </span>
          <button
            onClick={() => setShowActivityLog(false)}
            className="text-gray-400 hover:text-white transition-colors p-1 -mr-1"
            title="Close activity log"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Log entries */}
      <div className="flex-1 overflow-y-auto">
        {activityLog.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-3">
              <span className="text-2xl opacity-50">📋</span>
            </div>
            <p className="text-gray-500 text-sm">No activity yet</p>
            <p className="text-gray-600 text-xs mt-1">
              Start a game to see the action
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {activityLog.map((log, index) => (
              <div
                key={log.id}
                className={clsx(
                  "group relative transition-all duration-200",
                  log.systemPrompt && "cursor-pointer hover:bg-white/5",
                  log.type === "error" && "bg-red-500/5",
                  log.type === "result" && "bg-[#fee440]/5"
                )}
                onClick={() => log.systemPrompt && toggleLogExpand(log.id)}
                style={{
                  animationDelay: `${index * 50}ms`,
                }}
              >
                {/* Color accent bar */}
                {log.agentColor && (
                  <div
                    className="absolute left-0 top-0 bottom-0 w-[3px]"
                    style={{ backgroundColor: log.agentColor }}
                  />
                )}

                <div className="px-4 py-3 pl-5">
                  {/* Header row */}
                  <div className="flex items-start gap-2">
                    <span className="text-sm shrink-0">
                      {getLogIcon(log.type)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: log.agentColor || "#fff" }}
                        >
                          {log.title}
                        </p>
                        {log.systemPrompt && (
                          <span
                            className={clsx(
                              "text-[10px] text-gray-500 transition-transform duration-200",
                              expandedLogs.has(log.id) && "rotate-90"
                            )}
                          >
                            ▶
                          </span>
                        )}
                      </div>
                      <p className={clsx(
                        "text-xs text-gray-400 mt-0.5",
                        log.type !== "result" && "line-clamp-2"
                      )}>
                        {log.content}
                      </p>
                    </div>
                    <span className="text-[10px] text-gray-600 font-mono shrink-0 tabular-nums">
                      {new Date(log.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* Expandable Details */}
                  {expandedLogs.has(log.id) && log.systemPrompt && (
                    <div className="mt-3 space-y-2 text-xs animate-in slide-in-from-top-2 duration-200">
                      {/* System Prompt */}
                      <div className="rounded-lg bg-black/40 border border-[#9b5de5]/20 overflow-hidden">
                        <div className="px-3 py-1.5 bg-[#9b5de5]/10 border-b border-[#9b5de5]/20">
                          <span className="text-[#9b5de5] font-semibold text-[10px] uppercase tracking-wider">
                            System Prompt
                          </span>
                        </div>
                        <div className="px-3 py-2">
                          <p className="text-gray-400 whitespace-pre-wrap leading-relaxed">
                            <BlurredText text={log.systemPrompt} />
                          </p>
                        </div>
                      </div>

                      {/* User Prompt */}
                      {log.userPrompt && (
                        <div className="rounded-lg bg-black/40 border border-[#00bbf9]/20 overflow-hidden">
                          <div className="px-3 py-1.5 bg-[#00bbf9]/10 border-b border-[#00bbf9]/20">
                            <span className="text-[#00bbf9] font-semibold text-[10px] uppercase tracking-wider">
                              User Prompt
                            </span>
                          </div>
                          <div className="px-3 py-2">
                            <p className="text-gray-400 whitespace-pre-wrap leading-relaxed">
                              <BlurredText text={log.userPrompt} />
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Response */}
                      {log.response && (
                        <div className="rounded-lg bg-black/40 border border-[#00f5d4]/20 overflow-hidden">
                          <div className="px-3 py-1.5 bg-[#00f5d4]/10 border-b border-[#00f5d4]/20">
                            <span className="text-[#00f5d4] font-semibold text-[10px] uppercase tracking-wider">
                              Response
                            </span>
                          </div>
                          <div className="px-3 py-2">
                            <p className="text-white font-mono leading-relaxed">
                              {log.response}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer with scroll hint */}
      {activityLog.length > 5 && (
        <div className="shrink-0 px-4 py-2 border-t border-white/5 bg-black/20">
          <p className="text-[10px] text-gray-600 text-center">
            Scroll to see more activity
          </p>
        </div>
      )}
    </aside>
    </>
  );
}
