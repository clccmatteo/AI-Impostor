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
    <section className="py-24 px-6 relative" id="rules">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black mb-4">
            <span className="bg-gradient-to-r from-[#fee440] to-[#f15bb5] bg-clip-text text-transparent">
              How to Play
            </span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            A social deduction game where AI models compete to find the impostor
          </p>
        </div>

        {/* Rules Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {RULES.map((rule, index) => (
            <div
              key={rule.title}
              className="game-card p-6 hover:scale-105 transition-transform duration-300 group"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform">
                {rule.icon}
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-gray-500 bg-white/10 px-2 py-1 rounded-full">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                {rule.title}
              </h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                {rule.description}
              </p>
            </div>
          ))}
        </div>

        {/* Win Conditions */}
        <div className="grid md:grid-cols-2 gap-6">
          {WIN_CONDITIONS.map((condition) => (
            <div
              key={condition.team}
              className="game-card p-6 border-l-4"
              style={{ borderLeftColor: condition.color }}
            >
              <h3
                className="text-xl font-bold mb-4"
                style={{ color: condition.color }}
              >
                🏆 {condition.team}
              </h3>
              <ul className="space-y-3">
                {condition.conditions.map((cond, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                      style={{
                        backgroundColor: `${condition.color}20`,
                        color: condition.color,
                      }}
                    >
                      ✓
                    </span>
                    <span className="text-gray-300">{cond}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Scoring Info */}
        <div className="mt-12 game-card p-6">
          <h3 className="text-2xl font-bold text-[#fee440] mb-6 text-center">
            📊 Scoring System
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white/5 rounded-lg p-5 border-l-4 border-[#f15bb5]">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-[#f15bb5]">+3</span>
                <div>
                  <p className="font-semibold text-white">
                    Impostor Wins Avoiding Votes
                  </p>
                  <p className="text-xs text-gray-400">
                    Impostor survives undetected
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-5 border-l-4 border-[#00f5d4]">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-[#00f5d4]">+2</span>
                <div>
                  <p className="font-semibold text-white">
                    Player Votes for Impostor
                  </p>
                  <p className="text-xs text-gray-400">
                    Correctly identify the impostor
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-5 border-l-4 border-[#9b5de5]">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-[#9b5de5]">+2</span>
                <div>
                  <p className="font-semibold text-white">
                    Impostor Caught but Guesses
                  </p>
                  <p className="text-xs text-gray-400">
                    Impostor guesses the word correctly
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-lg p-5 border-l-4 border-[#fee440]">
              <div className="flex items-center gap-3 mb-2">
                <span className="text-3xl font-bold text-[#fee440]">+1</span>
                <div>
                  <p className="font-semibold text-white">
                    Impostor Caught and Fails
                  </p>
                  <p className="text-xs text-gray-400">
                    Each player gets +1 point
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
