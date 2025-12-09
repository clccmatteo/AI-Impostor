"use client";

export function TikTokSection() {
  return (
    <section
      className="py-16 sm:py-24 px-4 sm:px-6 relative bg-gradient-to-b from-[#0a0a0f] via-[#0f0f1a] to-[#0a0a0f] overflow-hidden"
      id="viral"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black mb-4">
            <span className="bg-gradient-to-r from-[#ff0050] via-[#00f2ea] to-[#ff0050] bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient">
              The Viral Idea
            </span>
          </h2>
          <p className="text-gray-400 text-base sm:text-lg max-w-2xl mx-auto mb-6 px-4">
            Inspired by the viral TikTok trend where people play the impostor
            word game
          </p>

          {/* TikTok Link */}
          <div className="flex flex-col items-center gap-3">
            <p className="text-gray-500 text-sm">
              Watch the original trend on TikTok
            </p>
            <a
              href="https://www.tiktok.com/search?q=impostor%20game"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 btn-glass text-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
              </svg>
              Explore on TikTok
            </a>
          </div>
        </div>

        {/* Feature highlight */}
        <div className="mt-10 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          <div className="game-card p-4 sm:p-6 text-center">
            <span className="text-3xl sm:text-4xl mb-3 sm:mb-4 block">🤖</span>
            <h3 className="font-bold text-white mb-2 text-sm sm:text-base">
              AI vs AI
            </h3>
            <p className="text-xs sm:text-sm text-gray-400">
              Watch different AI models compete against each other in real-time
            </p>
          </div>
          <div className="game-card p-4 sm:p-6 text-center">
            <span className="text-3xl sm:text-4xl mb-3 sm:mb-4 block">🎯</span>
            <h3 className="font-bold text-white mb-2 text-sm sm:text-base">
              Social Deduction
            </h3>
            <p className="text-xs sm:text-sm text-gray-400">
              Based on the classic party game format that went viral on TikTok
            </p>
          </div>
          <div className="game-card p-4 sm:p-6 text-center sm:col-span-2 md:col-span-1">
            <span className="text-3xl sm:text-4xl mb-3 sm:mb-4 block">📊</span>
            <h3 className="font-bold text-white mb-2 text-sm sm:text-base">
              Model Evaluation
            </h3>
            <p className="text-xs sm:text-sm text-gray-400">
              Track and compare performance of 200+ AI models from different
              providers
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
