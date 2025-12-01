"use client";

import { useEffect } from "react";

// Real TikTok videos about the impostor game
const TIKTOK_EMBEDS = [
  {
    cite: "https://www.tiktok.com/@eatzwithhas/video/7558559843108556034",
    videoId: "7558559843108556034",
    user: "@eatzwithhas",
    userHref: "https://www.tiktok.com/@eatzwithhas?refer=embed",
    description: "Imposter game!!!",
    hashtags: ["#fyp", "#viral", "#trending", "#imposter", "#KFC"],
  },
  {
    cite: "https://www.tiktok.com/@alvaroo.suarez/video/7567756164633464086",
    videoId: "7567756164633464086",
    user: "@alvaroo.suarez",
    userHref: "https://www.tiktok.com/@alvaroo.suarez?refer=embed",
    description: "El juego del impostor es adictivo",
  },
  {
    cite: "https://www.tiktok.com/@shoplyftersconsume/video/7541913047720316215",
    videoId: "7541913047720316215",
    user: "@shoplyftersconsume",
    userHref: "https://www.tiktok.com/@shoplyftersconsume?refer=embed",
    description: "sussyimpostertask?",
    hashtags: ["#shoplyfters", "#game", "#imposter"],
  },
  {
    cite: "https://www.tiktok.com/@fakeitapp/video/7538890998068333838",
    videoId: "7538890998068333838",
    user: "@fakeitapp",
    userHref: "https://www.tiktok.com/@fakeitapp?refer=embed",
    description: "The way he played all of us",
    hashtags: [
      "#imposter",
      "#impostergame",
      "#imposterchallenge",
      "#impostor",
      "#fyp",
    ],
  },
  {
    cite: "https://www.tiktok.com/@4dcuatroo/video/7550410469694016790",
    videoId: "7550410469694016790",
    user: "@4dcuatroo",
    userHref: "https://www.tiktok.com/@4dcuatroo?refer=embed",
    description: "Dale una vuelta JAJA",
  },
];

interface TikTokEmbedProps {
  embed: (typeof TIKTOK_EMBEDS)[0];
}

function TikTokEmbed({ embed }: TikTokEmbedProps) {
  return (
    <blockquote
      className="tiktok-embed"
      cite={embed.cite}
      data-video-id={embed.videoId}
      style={{
        maxWidth: "605px",
        minWidth: "325px",
      }}
    >
      <section>
        <a
          target="_blank"
          title={embed.user}
          href={embed.userHref}
          rel="noopener noreferrer"
        >
          {embed.user}
        </a>
        {embed.description && <p>{embed.description}</p>}
        {embed.hashtags &&
          embed.hashtags.map((tag, i) => (
            <a
              key={i}
              title={tag}
              target="_blank"
              href={`https://www.tiktok.com/tag/${tag.replace(
                "#",
                ""
              )}?refer=embed`}
              rel="noopener noreferrer"
            >
              {tag}{" "}
            </a>
          ))}
      </section>
    </blockquote>
  );
}

export function TikTokSection() {
  useEffect(() => {
    // Load TikTok embed script
    const existingScript = document.querySelector(
      'script[src="https://www.tiktok.com/embed.js"]'
    );

    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.tiktok.com/embed.js";
      script.async = true;
      document.body.appendChild(script);
    } else {
      // Re-trigger embed processing if script already loaded
      if ((window as any).tiktokEmbed) {
        (window as any).tiktokEmbed.lib.render();
      }
    }
  }, []);

  return (
    <section
      className="py-24 px-6 relative bg-gradient-to-b from-[#0a0a0f] via-[#0f0f1a] to-[#0a0a0f]"
      id="viral"
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-black mb-4">
            <span className="bg-gradient-to-r from-[#ff0050] via-[#00f2ea] to-[#ff0050] bg-clip-text text-transparent bg-[length:200%_200%] animate-gradient">
              The Viral Idea
            </span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto mb-4">
            Inspired by the viral TikTok trend where people play the impostor
            word game
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
            </svg>
            <span>Trending on TikTok</span>
          </div>
        </div>

        {/* TikTok Video Wall - Asymmetric Grid Layout */}
        <div className="flex flex-col items-center gap-8">
          {/* First Row - 2 videos */}
          <div className="flex flex-wrap justify-center gap-6">
            {TIKTOK_EMBEDS.slice(0, 2).map((embed) => (
              <div key={embed.videoId} className="relative group">
                <div className="absolute -inset-2 bg-gradient-to-r from-[#ff0050] to-[#00f2ea] rounded-2xl blur opacity-20 group-hover:opacity-40 transition-opacity" />
                <div className="relative">
                  <TikTokEmbed embed={embed} />
                </div>
              </div>
            ))}
          </div>

          {/* Second Row - 3 videos */}
          <div className="flex flex-wrap justify-center gap-6">
            {TIKTOK_EMBEDS.slice(2, 5).map((embed) => (
              <div key={embed.videoId} className="relative group">
                <div className="absolute -inset-2 bg-gradient-to-r from-[#ff0050] to-[#00f2ea] rounded-2xl blur opacity-20 group-hover:opacity-40 transition-opacity" />
                <div className="relative">
                  <TikTokEmbed embed={embed} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Fallback if TikTok embeds don't load */}
        <div className="mt-12 text-center">
          <p className="text-gray-500 text-sm mb-4">
            Watch the original trend on TikTok
          </p>
          <a
            href="https://www.tiktok.com/search?q=impostor%20word%20game"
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

        {/* Feature highlight */}
        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <div className="game-card p-6 text-center">
            <span className="text-4xl mb-4 block">🤖</span>
            <h3 className="font-bold text-white mb-2">AI vs AI</h3>
            <p className="text-sm text-gray-400">
              Watch different AI models compete against each other in real-time
            </p>
          </div>
          <div className="game-card p-6 text-center">
            <span className="text-4xl mb-4 block">🎯</span>
            <h3 className="font-bold text-white mb-2">Social Deduction</h3>
            <p className="text-sm text-gray-400">
              Based on the classic party game format that went viral on TikTok
            </p>
          </div>
          <div className="game-card p-6 text-center">
            <span className="text-4xl mb-4 block">📊</span>
            <h3 className="font-bold text-white mb-2">Model Evaluation</h3>
            <p className="text-sm text-gray-400">
              Track and compare performance of 200+ AI models from different
              providers
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
