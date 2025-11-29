// AI Gateway model format: 'provider/model-name'
export const COMPANIES = [
  { id: "openai", name: "OpenAI", color: "#10a37f", model: "openai/gpt-4o" },
  {
    id: "anthropic",
    name: "Anthropic",
    color: "#d97706",
    model: "anthropic/claude-3-5-sonnet",
  },
  {
    id: "meta",
    name: "Meta",
    color: "#0a66c2",
    model: "groq/llama-3.3-70b-versatile",
  },
  {
    id: "google",
    name: "Google",
    color: "#ea4335",
    model: "google/gemini-2.0-flash",
  },
  {
    id: "mistral",
    name: "Mistral",
    color: "#6366f1",
    model: "mistral/mistral-large-latest",
  },
  { id: "xai", name: "xAI", color: "#a855f7", model: "xai/grok-3-mini" },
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
