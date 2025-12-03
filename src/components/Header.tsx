"use client";

import { clsx } from "clsx";
import { useState } from "react";
import { useGame } from "@/context/GameContext";
import { GamePhase } from "@/types";
import { Menu, X } from "lucide-react";

const PHASE_CONFIG: Record<GamePhase, { label: string; icon: string; class: string }> = {
  setup: { label: "Setup", icon: "⚙️", class: "phase-setup" },
  describing: { label: "Clue Phase", icon: "💬", class: "phase-describing" },
  voting: { label: "Voting", icon: "🗳️", class: "phase-voting" },
  guessing: { label: "Final Guess", icon: "🎯", class: "phase-guessing" },
  result: { label: "Results", icon: "🏆", class: "phase-result" },
};

const NAV_LINKS = [
  { href: "#rules", label: "Rules" },
  { href: "#leaderboard", label: "Leaderboard" },
  { href: "#hackathon", label: "Hackathon" },
  { href: "#about", label: "About" },
];

export function Header() {
  const {
    gameState,
    showLeaderboard,
    setShowLeaderboard,
    showActivityLog,
    setShowActivityLog,
    isInGame,
  } = useGame();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Landing page header
  if (!isInGame) {
    return (
      <>
      <header className="shrink-0 fixed top-0 left-0 right-0 z-40 transition-all duration-300">
        <div className="glass border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
            {/* Logo */}
              <a href="#" className="flex items-center gap-2 sm:gap-3 group">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#00f5d4] to-[#9b5de5] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                  <span className="text-lg sm:text-xl">🎭</span>
              </div>
                <h1 className="text-lg sm:text-xl font-black tracking-tight">
                <span className="bg-gradient-to-r from-[#00f5d4] via-[#00bbf9] to-[#9b5de5] bg-clip-text text-transparent">
                  AI IMPOSTOR
                </span>
              </h1>
            </a>

              {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-6">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-sm text-gray-400 hover:text-white transition-colors font-medium"
                >
                  {link.label}
                </a>
              ))}
            </nav>

              {/* CTA + Mobile Menu Toggle */}
              <div className="flex items-center gap-2 sm:gap-4">
              <a
                href="https://github.com/clccmatteo"
                target="_blank"
                rel="noopener noreferrer"
                  className="text-gray-400 hover:text-white transition-colors hidden sm:block"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
              </a>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                  className="btn-primary text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2"
              >
                Play Now
              </a>
                {/* Mobile Menu Button */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 text-gray-400 hover:text-white transition-colors"
                  aria-label="Toggle menu"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Overlay */}
        <div
          className={clsx(
            "fixed inset-0 z-30 md:hidden transition-all duration-300",
            mobileMenuOpen ? "visible" : "invisible"
          )}
        >
          {/* Backdrop */}
          <div
            className={clsx(
              "absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-300",
              mobileMenuOpen ? "opacity-100" : "opacity-0"
            )}
            onClick={() => setMobileMenuOpen(false)}
          />
          {/* Menu Panel */}
          <div
            className={clsx(
              "absolute top-[56px] left-0 right-0 bg-[#0a0a0f]/95 border-b border-white/10 transition-all duration-300",
              mobileMenuOpen ? "translate-y-0 opacity-100" : "-translate-y-4 opacity-0"
            )}
          >
            <nav className="flex flex-col p-4 gap-2">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-base text-gray-300 hover:text-white hover:bg-white/5 transition-colors font-medium py-3 px-4 rounded-lg"
                >
                  {link.label}
                </a>
              ))}
              <div className="border-t border-white/10 mt-2 pt-4">
                <a
                  href="https://github.com/clccmatteo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-gray-400 hover:text-white transition-colors py-3 px-4"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                  </svg>
                  <span>GitHub</span>
                </a>
              </div>
            </nav>
          </div>
        </div>
      </>
    );
  }

  // Game mode header
  return (
    <header className="shrink-0 flex items-center justify-between px-3 sm:px-6 py-2 sm:py-3 glass border-b border-white/10 animate-slide-down">
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Leaderboard Toggle - icon only on mobile */}
        <button
          onClick={() => setShowLeaderboard(!showLeaderboard)}
          className={clsx(
            "btn-secondary text-xs sm:text-sm transition-all duration-200 px-2 sm:px-3 py-1.5 sm:py-2",
            showLeaderboard && "border-[#fee440] text-[#fee440] bg-[#fee440]/10"
          )}
          title={showLeaderboard ? "Hide Leaderboard" : "Show Leaderboard"}
        >
          <span className="sm:hidden">{showLeaderboard ? "◀" : "🏆"}</span>
          <span className="hidden sm:inline">{showLeaderboard ? "◀" : "🏆"} Leaderboard</span>
        </button>

        <div className="h-6 w-px bg-white/10 hidden sm:block" />

        <h1 className="text-base sm:text-xl font-black tracking-tight hidden sm:block">
          <span className="bg-gradient-to-r from-[#00f5d4] via-[#00bbf9] to-[#9b5de5] bg-clip-text text-transparent">
            AI IMPOSTOR
          </span>
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {gameState ? (
          <div className={clsx("phase-badge text-[10px] sm:text-xs", PHASE_CONFIG[gameState.phase].class)}>
            <span>{PHASE_CONFIG[gameState.phase].icon}</span>
            <span className="hidden xs:inline sm:inline">{PHASE_CONFIG[gameState.phase].label}</span>
          </div>
        ) : (
          <div className="phase-badge phase-setup text-[10px] sm:text-xs">
            <span>⏳</span>
            <span className="hidden xs:inline sm:inline">Waiting</span>
          </div>
        )}

        <div className="h-6 w-px bg-white/10 hidden sm:block" />

        {/* Activity Log Toggle - icon only on mobile */}
        <button
          onClick={() => setShowActivityLog(!showActivityLog)}
          className={clsx(
            "btn-secondary text-xs sm:text-sm transition-all duration-200 px-2 sm:px-3 py-1.5 sm:py-2",
            showActivityLog && "border-[#00f5d4] text-[#00f5d4] bg-[#00f5d4]/10"
          )}
          title={showActivityLog ? "Hide Activity Log" : "Show Activity Log"}
        >
          <span className="sm:hidden">{showActivityLog ? "▶" : "📋"}</span>
          <span className="hidden sm:inline">Activity Log {showActivityLog ? "▶" : "📋"}</span>
        </button>
      </div>
    </header>
  );
}
