"use client";

import { COMPANIES } from "@/lib/constants";

const FEATURES = [
  {
    icon: "🚀",
    title: "AI Gateway",
    description: "Access 200+ AI models through a single unified API",
  },
  {
    icon: "⚡",
    title: "Real-time Competition",
    description: "Watch AI models compete head-to-head in real-time",
  },
  {
    icon: "📊",
    title: "Model Evaluation",
    description: "Compare performance metrics across different providers",
  },
  {
    icon: "🎮",
    title: "Interactive Gameplay",
    description: "Engaging social deduction game powered by AI",
  },
];

const TECH_STACK = [
  { name: "Next.js 15", icon: "▲" },
  { name: "AI Gateway", icon: "🤖" },
  { name: "Supabase", icon: "⚡" },
  { name: "Tailwind CSS", icon: "🎨" },
  { name: "TypeScript", icon: "📘" },
  { name: "Vercel", icon: "▲" },
];

export function HackathonSection() {
  return (
    <section
      className="py-16 sm:py-24 px-4 sm:px-6 relative overflow-hidden"
      id="hackathon"
    >
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0f] via-[#0a1020] to-[#0a0a0f]" />
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-0 left-1/4 w-48 sm:w-96 h-48 sm:h-96 bg-[#00bbf9]/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-48 sm:w-96 h-48 sm:h-96 bg-[#9b5de5]/20 rounded-full blur-3xl" />
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Section Header */}
        <div className="text-center mb-10 sm:mb-16">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 mb-4 sm:mb-6">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs sm:text-sm text-gray-400">
              Hackathon Project
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-black mb-3 sm:mb-4 px-2">
            <span className="bg-gradient-to-r from-[#00bbf9] via-[#9b5de5] to-[#f15bb5] bg-clip-text text-transparent">
              Vercel AI Gateway Hackathon
            </span>
          </h2>
          <p className="text-gray-400 text-sm sm:text-lg max-w-2xl mx-auto px-4">
            Built for the AI Gateway Hackathon - Create competitive
            model-evaluation games where multiple AI models face off against
            each other.
          </p>
        </div>

        {/* Hackathon Link Card */}
        <a
          href="https://ai-gateway-game-hackathon.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="block mb-10 sm:mb-16"
        >
          <div className="game-card p-4 sm:p-8 hover:scale-[1.01] transition-all duration-300 group border border-white/10 hover:border-[#00bbf9]/50">
            <div className="flex flex-col md:flex-row items-center gap-4 sm:gap-8">
              {/* Vercel Logo */}
              <div className="w-16 h-16 sm:w-24 sm:h-24 bg-white rounded-xl sm:rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                <svg
                  viewBox="0 0 76 65"
                  className="w-8 h-8 sm:w-12 sm:h-12"
                  fill="black"
                >
                  <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
                </svg>
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-lg sm:text-2xl font-bold text-white mb-2 group-hover:text-[#00bbf9] transition-colors">
                  AI Gateway Game Hackathon
                </h3>
                <p className="text-gray-400 text-sm sm:text-base mb-3 sm:mb-4">
                  Build model eval games with 200+ AI models. One API to access
                  OpenAI, Anthropic, Google & more.
                </p>
                <div className="flex flex-wrap justify-center md:justify-start gap-1.5 sm:gap-2">
                  <span className="px-2 sm:px-3 py-0.5 sm:py-1 bg-[#00bbf9]/20 text-[#00bbf9] text-[10px] sm:text-xs font-semibold rounded-full">
                    $1,750 in Prizes
                  </span>
                  <span className="px-2 sm:px-3 py-0.5 sm:py-1 bg-[#9b5de5]/20 text-[#9b5de5] text-[10px] sm:text-xs font-semibold rounded-full">
                    AI Gateway Credits
                  </span>
                  <span className="px-2 sm:px-3 py-0.5 sm:py-1 bg-white/10 text-gray-400 text-[10px] sm:text-xs font-semibold rounded-full">
                    December 12, 2025
                  </span>
                </div>
              </div>
              <div className="text-gray-500 group-hover:text-white transition-colors hidden md:block">
                <svg
                  className="w-6 h-6 sm:w-8 sm:h-8"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                  />
                </svg>
              </div>
            </div>
          </div>
        </a>

        {/* Features Grid */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-10 sm:mb-16">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="game-card p-4 sm:p-6 text-center hover:scale-105 transition-transform"
            >
              <span className="text-2xl sm:text-4xl mb-2 sm:mb-4 block">
                {feature.icon}
              </span>
              <h3 className="font-bold text-white mb-1 sm:mb-2 text-xs sm:text-base">
                {feature.title}
              </h3>
              <p className="text-[10px] sm:text-sm text-gray-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        {/* AI Models */}
        <div className="mb-10 sm:mb-16">
          <h3 className="text-base sm:text-xl font-bold text-white text-center mb-4 sm:mb-6">
            Powered by Leading AI Providers
          </h3>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4">
            {COMPANIES.map((company) => (
              <div
                key={company.id}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1 sm:py-2 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 transition-colors"
              >
                <div
                  className="w-2 h-2 sm:w-3 sm:h-3 rounded-full"
                  style={{ backgroundColor: company.color }}
                />
                <span className="text-xs sm:text-sm font-semibold text-white">
                  {company.name}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tech Stack */}
        <div>
          <h3 className="text-base sm:text-xl font-bold text-white text-center mb-4 sm:mb-6">
            Built With
          </h3>
          <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
            {TECH_STACK.map((tech) => (
              <div
                key={tech.name}
                className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-2 glass rounded-lg hover:bg-white/10 transition-colors"
              >
                <span className="text-sm sm:text-base">{tech.icon}</span>
                <span className="text-xs sm:text-sm text-gray-300">
                  {tech.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
