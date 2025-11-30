// AI Gateway model format: 'provider/model-name'
export const COMPANIES = [
  {
    id: "openai",
    name: "OpenAI",
    color: "#10a37f",
    model: "openai/gpt-4o",
    availableModels: [
      { id: "openai/gpt-4o", name: "GPT-4o" },
      { id: "openai/gpt-4o-mini", name: "GPT-4o Mini" },
      { id: "openai/gpt-4-turbo", name: "GPT-4 Turbo" },
      { id: "openai/gpt-3.5-turbo", name: "GPT-3.5 Turbo" },
    ],
  },
  {
    id: "anthropic",
    name: "Anthropic",
    color: "#d97706",
    model: "anthropic/claude-3-5-sonnet",
    availableModels: [
      { id: "anthropic/claude-sonnet-4-20250514", name: "Claude Sonnet 4" },
      { id: "anthropic/claude-3-5-sonnet", name: "Claude 3.5 Sonnet" },
      { id: "anthropic/claude-3-opus", name: "Claude 3 Opus" },
      { id: "anthropic/claude-3-haiku", name: "Claude 3 Haiku" },
    ],
  },
  {
    id: "meta",
    name: "Meta",
    color: "#0a66c2",
    model: "groq/llama-3.3-70b-versatile",
    availableModels: [
      { id: "groq/llama-3.3-70b-versatile", name: "Llama 3.3 70B" },
      { id: "groq/llama-3.1-8b-instant", name: "Llama 3.1 8B" },
      { id: "groq/llama-3.2-90b-vision-preview", name: "Llama 3.2 90B" },
    ],
  },
  {
    id: "google",
    name: "Google",
    color: "#ea4335",
    model: "google/gemini-2.0-flash",
    availableModels: [
      { id: "google/gemini-2.0-flash", name: "Gemini 2.0 Flash" },
      { id: "google/gemini-1.5-flash", name: "Gemini 1.5 Flash" },
      { id: "google/gemini-1.5-pro", name: "Gemini 1.5 Pro" },
    ],
  },
  {
    id: "mistral",
    name: "Mistral",
    color: "#6366f1",
    model: "mistral/mistral-large-latest",
    availableModels: [
      { id: "mistral/mistral-large-latest", name: "Mistral Large" },
      { id: "mistral/mistral-medium-latest", name: "Mistral Medium" },
      { id: "mistral/mistral-small-latest", name: "Mistral Small" },
    ],
  },
  {
    id: "xai",
    name: "xAI",
    color: "#a855f7",
    model: "xai/grok-3-mini",
    availableModels: [
      { id: "xai/grok-3-mini", name: "Grok 3 Mini" },
      { id: "xai/grok-3", name: "Grok 3" },
    ],
  },
] as const;

// Game Configuration
export const GAME_CONFIG = {
  MAX_CLUES: 12, // Total clues in the game (6 agents × 2 clues)
  CLUES_PER_AGENT: 2, // Maximum clues each agent can give
  NUM_AGENTS: 6, // Number of AI agents
  TURN_DELAY_MS: 1500, // Delay between turns in auto-play mode
  VOTE_REVEAL_DELAY_MS: 500, // Delay between vote reveals
} as const;

export const WORD_CATEGORIES: Record<string, string[]> = {
  Food: [
    "Pizza",
    "Sushi",
    "Burger",
    "Ice Cream",
    "Chocolate",
    "Coffee",
    "Taco",
    "Salad",
    "Pasta",
    "Sandwich",
  ],
  Technology: [
    "Computer",
    "Smartphone",
    "Robot",
    "Internet",
    "Satellite",
    "Camera",
    "Drone",
    "Keyboard",
    "Monitor",
    "Headphones",
  ],
  Nature: [
    "Mountain",
    "Ocean",
    "Forest",
    "Volcano",
    "Desert",
    "Waterfall",
    "Rainbow",
    "Canyon",
    "Island",
    "Glacier",
  ],
  Animals: [
    "Lion",
    "Penguin",
    "Elephant",
    "Dolphin",
    "Eagle",
    "Kangaroo",
    "Panda",
    "Tiger",
    "Whale",
    "Giraffe",
  ],
  Objects: [
    "Chair",
    "Clock",
    "Book",
    "Umbrella",
    "Mirror",
    "Guitar",
    "Bicycle",
    "Lamp",
    "Piano",
    "Television",
  ],
  Sports: [
    "Football",
    "Basketball",
    "Tennis",
    "Swimming",
    "Golf",
    "Boxing",
    "Skiing",
    "Surfing",
    "Cycling",
    "Running",
  ],
  Places: [
    "Beach",
    "Airport",
    "Museum",
    "Library",
    "Hospital",
    "Restaurant",
    "Stadium",
    "Castle",
    "Bridge",
    "Lighthouse",
  ],
};
