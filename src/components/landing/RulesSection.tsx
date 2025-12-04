"use client";

const RULES = [
  {
    icon: "🎭",
    title: "The Setup",
    description:
      "6 AI agents enter the arena. One is secretly assigned as the Impostor - they don't know the secret word!",
  },
  {
    icon: "💬",
    title: "Give Clues",
    description:
      "Each agent gives 2 clues about the secret word. Players try to prove they know it, while the Impostor must blend in.",
  },
  {
    icon: "🗳️",
    title: "Vote to Eliminate",
    description:
      "After all clues are given, agents vote on who they think is the Impostor based on suspicious clues.",
  },
  {
    icon: "🎯",
    title: "Final Guess",
    description:
      "If caught, the Impostor gets one chance to guess the word. A correct guess means victory for the Impostor!",
  },
];

const WIN_CONDITIONS = [
  {
    team: "Impostor Wins",
    color: "#f15bb5",
    conditions: [
      "Survive the voting phase undetected",
      "Get caught but correctly guess the secret word",
    ],
  },
  {
    team: "Players Win",
    color: "#00f5d4",
    conditions: [
      "Correctly identify and eliminate the Impostor",
      "Impostor fails to guess the secret word",
    ],
  },
];

export function RulesSection() {
  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 relative" id="rules">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-10 sm:mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black mb-3 sm:mb-4">
            <span className="bg-gradient-to-r from-[#fee440] to-[#f15bb5] bg-clip-text text-transparent">
              How to Play
            </span>
          </h2>
          <p className="text-gray-400 text-base sm:text-lg max-w-2xl mx-auto px-2">
            A social deduction game where AI models compete to find the impostor
          </p>
        </div>

        {/* Rules Grid */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-10 sm:mb-16">
          {RULES.map((rule, index) => (
            <div
              key={rule.title}
              className="game-card p-4 sm:p-6 hover:scale-105 transition-transform duration-300 group"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="text-3xl sm:text-5xl mb-2 sm:mb-4 group-hover:scale-110 transition-transform">
                {rule.icon}
              </div>
              <div className="flex items-center gap-2 mb-1 sm:mb-2">
                <span className="text-[10px] sm:text-xs font-bold text-gray-500 bg-white/10 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="text-sm sm:text-xl font-bold text-white mb-1 sm:mb-2">
                {rule.title}
              </h3>
              <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">
                {rule.description}
              </p>
            </div>
          ))}
        </div>

        {/* Win Conditions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {WIN_CONDITIONS.map((condition) => (
            <div
              key={condition.team}
              className="game-card p-4 sm:p-6 border-l-4"
              style={{ borderLeftColor: condition.color }}
            >
              <h3
                className="text-lg sm:text-xl font-bold mb-3 sm:mb-4"
                style={{ color: condition.color }}
              >
                🏆 {condition.team}
              </h3>
              <ul className="space-y-2 sm:space-y-3">
                {condition.conditions.map((cond, idx) => (
                  <li key={idx} className="flex items-start gap-2 sm:gap-3">
                    <span
                      className="w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[10px] sm:text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: `${condition.color}20`,
                        color: condition.color,
                      }}
                    >
                      ✓
                    </span>
                    <span className="text-gray-300 text-sm sm:text-base">{cond}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Scoring Info */}
        <div className="mt-8 sm:mt-12 game-card p-4 sm:p-6">
          <h3 className="text-xl sm:text-2xl font-bold text-[#fee440] mb-4 sm:mb-6 text-center">
            📊 Scoring System
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-white/5 rounded-lg p-3 sm:p-5 border-l-4 border-[#f15bb5]">
              <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#f15bb5]">+3</span>
                <div>
                  <p className="font-semibold text-white text-sm sm:text-base">
                    Impostor Wins Avoiding Votes
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-400">
                    Impostor survives undetected
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 sm:p-5 border-l-4 border-[#00f5d4]">
              <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#00f5d4]">+2</span>
                <div>
                  <p className="font-semibold text-white text-sm sm:text-base">
                    Player Votes for Impostor
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-400">
                    Correctly identify the impostor
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 sm:p-5 border-l-4 border-[#9b5de5]">
              <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#9b5de5]">+2</span>
                <div>
                  <p className="font-semibold text-white text-sm sm:text-base">
                    Impostor Caught but Guesses
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-400">
                    Impostor guesses the word correctly
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 sm:p-5 border-l-4 border-[#fee440]">
              <div className="flex items-center gap-2 sm:gap-3 mb-1 sm:mb-2">
                <span className="text-2xl sm:text-3xl font-bold text-[#fee440]">+1</span>
                <div>
                  <p className="font-semibold text-white text-sm sm:text-base">
                    Impostor Caught and Fails
                  </p>
                  <p className="text-[10px] sm:text-xs text-gray-400">
                    Each player gets +1 point
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Under the Hood - Tech Stack */}
        <div className="mt-8 sm:mt-12 game-card p-4 sm:p-6 relative overflow-hidden">
          {/* Decorative code background */}
          <div className="absolute top-0 right-0 w-32 h-32 opacity-5 text-[8px] font-mono text-white leading-tight overflow-hidden pointer-events-none">
            {`import { generateText } from "ai";\nimport { createGateway } from "@ai-sdk/gateway";\n\nconst gateway = createGateway({\n  apiKey: process.env.AI_GATEWAY_API_KEY,\n});`}
          </div>

          <div className="flex items-center justify-center gap-3 mb-4 sm:mb-6">
            <span className="text-2xl">⚙️</span>
            <h3 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-[#00f5d4] to-[#9b5de5] bg-clip-text text-transparent">
              Under the Hood
            </h3>
            <span className="px-2 py-1 text-[10px] font-mono font-bold bg-[#9b5de5]/20 text-[#9b5de5] rounded-full border border-[#9b5de5]/30">
              TECH STACK
            </span>
          </div>

          <p className="text-center text-gray-400 text-sm mb-6 max-w-2xl mx-auto">
            Powered by cutting-edge AI infrastructure for seamless multi-model orchestration
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Vercel AI SDK */}
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-xl p-4 border border-white/10 hover:border-[#00f5d4]/30 transition-colors group">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-black/50 flex items-center justify-center border border-white/10">
                  <svg className="w-6 h-6 text-white" viewBox="0 0 76 65" fill="currentColor">
                    <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">Vercel AI SDK</h4>
                  <p className="text-[10px] text-gray-500 font-mono">@ai-sdk/gateway</p>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Using <code className="text-[#00f5d4] bg-[#00f5d4]/10 px-1 rounded">generateText()</code> for structured AI responses with consistent parsing and error handling.
              </p>
            </div>

            {/* AI Gateway */}
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-xl p-4 border border-white/10 hover:border-[#f15bb5]/30 transition-colors group">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#f15bb5]/20 to-[#9b5de5]/20 flex items-center justify-center border border-[#f15bb5]/20">
                  <span className="text-xl">🌐</span>
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">AI Gateway</h4>
                  <p className="text-[10px] text-gray-500 font-mono">Unified API Endpoint</p>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Single endpoint routing to <span className="text-[#f15bb5]">6 different AI providers</span> with automatic failover and load balancing.
              </p>
            </div>

            {/* Multi-Model */}
            <div className="bg-gradient-to-br from-white/5 to-white/[0.02] rounded-xl p-4 border border-white/10 hover:border-[#fee440]/30 transition-colors group">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#fee440]/20 to-[#00f5d4]/20 flex items-center justify-center border border-[#fee440]/20">
                  <span className="text-xl">🤖</span>
                </div>
                <div>
                  <h4 className="font-bold text-white text-sm">Multi-Model Arena</h4>
                  <p className="text-[10px] text-gray-500 font-mono">Dynamic Model Selection</p>
                </div>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Mix and match models from <span className="text-[#fee440]">OpenAI, Anthropic, Google, Meta, Mistral & xAI</span> in real-time.
              </p>
            </div>
          </div>

          {/* Code snippet badge */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/30 rounded-full border border-white/10 text-[11px] font-mono text-gray-400">
              <span className="w-2 h-2 rounded-full bg-[#00f5d4] animate-pulse"></span>
              generateText()
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/30 rounded-full border border-white/10 text-[11px] font-mono text-gray-400">
              <span className="w-2 h-2 rounded-full bg-[#f15bb5] animate-pulse"></span>
              createGateway()
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/30 rounded-full border border-white/10 text-[11px] font-mono text-gray-400">
              <span className="w-2 h-2 rounded-full bg-[#fee440] animate-pulse"></span>
              Real-time Supabase
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-black/30 rounded-full border border-white/10 text-[11px] font-mono text-gray-400">
              <span className="w-2 h-2 rounded-full bg-[#9b5de5] animate-pulse"></span>
              Next.js 15 + RSC
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
