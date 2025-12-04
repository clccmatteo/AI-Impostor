import { generateText } from "ai";
import { createGateway } from "@ai-sdk/gateway";

// Using Vercel AI Gateway - a unified endpoint for multiple AI providers.
// Set AI_GATEWAY_API_KEY in your environment variables.
// Model format: 'provider/model-name' (e.g., 'openai/gpt-4o', 'anthropic/claude-3-5-sonnet')

// Create a custom gateway instance with explicit API key for local development
// https://vercel.com/docs/ai-gateway/models-and-providers
const gateway = createGateway({
  apiKey: process.env.AI_GATEWAY_API_KEY,
  baseURL: "https://ai-gateway.vercel.sh/v1/ai",
});

// Description result with prompts for activity log
export interface DescriptionResult {
  word: string;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string;
}

export async function generatePlayerDescription(
  word: string,
  persona: string,
  previousDescriptions: string[],
  agentModel: string
): Promise<DescriptionResult> {
  const historyText =
    previousDescriptions.length > 0
      ? `Previous descriptions: ${previousDescriptions.join(", ")}.`
      : "No descriptions yet.";

  const systemPrompt = `You are playing a game of 'Impostor'. 
You are ${persona}. You are a player (not the impostor).
The secret word is: "${word}".
The impostor does NOT know the secret word and only knows the category of the word.
Your goal is to give a ONE-WORD description of the secret word.
- It must be accurate but not too obvious, so the impostor doesn't guess it easily.
- It must be related to the word.
- Do not repeat any previous descriptions.
`;

  const userPrompt = `The secret word is "${word}". ${historyText} Your one-word description:`;

  const { text } = await generateText({
    model: gateway(agentModel),
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.7,
  });

  return {
    word: cleanResponse(text),
    systemPrompt,
    userPrompt,
    rawResponse: text.trim(),
  };
}

export async function generateImpostorDescription(
  persona: string,
  previousDescriptions: string[],
  category: string,
  agentModel: string,
  knowsCategory: boolean = true
): Promise<DescriptionResult> {
  const historyText =
    previousDescriptions.length > 0
      ? `Previous descriptions: ${previousDescriptions.join(", ")}.`
      : "No descriptions yet.";

  const systemPrompt = `You are playing a game of 'Impostor'.
You are ${persona}. You are the IMPOSTOR.
You do NOT know the secret word.
${knowsCategory ? `You only know the category is: "${category}".` : ""}
Your goal is to blend in by giving a ONE-WORD description that sounds like it fits the previous descriptions and the category.
- If you accidentally say the exact secret word, everyone will know you are the impostor. This must NOT happen.
- Do not repeat any previous descriptions.
- If there are no previous descriptions, say a generic word fitting the category.
`;

  const userPrompt = `${
    knowsCategory ? `The category is "${category}". ` : ""
  }${historyText} Your one-word description:`;

  const { text } = await generateText({
    model: gateway(agentModel),
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.8,
  });

  return {
    word: cleanResponse(text),
    systemPrompt,
    userPrompt,
    rawResponse: text.trim(),
  };
}

// Vote decision result with prompts
export interface VoteDecisionResult {
  votedCompany: string;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string;
}

// Generate a vote decision for an agent
export async function generateVoteDecision(
  persona: string,
  isImpostor: boolean,
  allDescriptions: { company: string; words: string[] }[],
  secretWord: string,
  category: string,
  agentModel: string,
  impostorKnowsCategory: boolean = true
): Promise<VoteDecisionResult> {
  const descriptionsText = allDescriptions
    .map((d) => `${d.company}: ${d.words.join(", ")}`)
    .join("\n");

  const systemPrompt = isImpostor
    ? `You are playing a game of 'Impostor' as ${persona}. You ARE the impostor.
You must vote for who you think is LEAST suspicious to deflect attention from yourself.
You don't know the secret word.${
        impostorKnowsCategory
          ? ` You only know the category is: "${category}".`
          : ""
      }
Analyze the descriptions and vote for someone whose clues seem most generic or unrelated.`
    : `You are playing a game of 'Impostor' as ${persona}. You are a player (NOT the impostor).
The secret word is: "${secretWord}".
The impostor does NOT know the secret word${
        impostorKnowsCategory
          ? " and only sees the category of the secret word."
          : "."
      }
A rule was that no one had to say the exact secret word, so if someone did, that's suspicious.
Analyze the descriptions below and identify who seems to be guessing or giving vague/unrelated clues.
Vote for the player you think is the impostor.`;

  const userPrompt = `Here are all the descriptions given:\n${descriptionsText}\n\nWho do you vote for? Reply with ONLY the company name (e.g., "OpenAI", "Anthropic", "Meta", "Google", "Mistral", "xAI"):`;

  const { text } = await generateText({
    model: gateway(agentModel),
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.5,
  });

  // Extract company name from response
  const companies = ["OpenAI", "Anthropic", "Meta", "Google", "Mistral", "xAI"];
  const response = text.trim();
  const found = companies.find((c) =>
    response.toLowerCase().includes(c.toLowerCase())
  );

  return {
    votedCompany:
      found || companies[Math.floor(Math.random() * companies.length)],
    systemPrompt,
    userPrompt,
    rawResponse: response,
  };
}

// Guess result with prompts for activity log
export interface GuessResult {
  guess: string;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string;
}

// Impostor tries to guess the secret word
export async function generateImpostorGuess(
  persona: string,
  allDescriptions: { company: string; words: string[] }[],
  category: string,
  agentModel: string,
  impostorKnowsCategory: boolean = true
): Promise<GuessResult> {
  const descriptionsText = allDescriptions
    .map((d) => `${d.company}: ${d.words.join(", ")}`)
    .join("\n");

  const systemPrompt = `You are playing a game of 'Impostor' as ${persona}. You were the impostor and got caught!
You have ONE chance to guess the secret word to win the game.
${
  impostorKnowsCategory ? `The category is "${category}".\n` : ""
}Analyze all the clues given by other players to deduce the secret word.
You must reply with ONLY the word (one word).
If the word you want to guess is a compound word, you must write it all together without spaces.
`;

  const userPrompt = `Here are all the descriptions given:\n${descriptionsText}\n\nWhat is the secret word? Reply with ONLY the word (one word). If it's a compound word, write it all together without spaces.`;

  const { text } = await generateText({
    model: gateway(agentModel),
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.3,
  });

  return {
    guess: cleanResponse(text),
    systemPrompt,
    userPrompt,
    rawResponse: text.trim(),
  };
}

// Generate a category for a custom word
export async function generateCategoryForWord(
  word: string,
  agentModel: string = "openai/gpt-4o-mini"
): Promise<string> {
  const categories = [
    "Food",
    "Technology",
    "Nature",
    "Animals",
    "Objects",
    "Sports",
    "Places",
    "Cities",
    "Celebrities",
    "Feelings",
    "Brands",
    "MoviesAndSeries",
    "Activities",
    "Things",
    "Events",
    "Subjects",
    "Shapes",
    "Materials",
    "Concepts",
    "Sounds",
    "Actions",
    "PlacesGeneral",
  ];

  const systemPrompt = `You are a categorization assistant. Given a word, you must classify it into exactly ONE of these categories:
${categories.join(", ")}

Rules:
- Reply with ONLY the category name, nothing else.
- Choose the most fitting category.
- If the word could fit multiple categories, pick the most intuitive one.
- The category name must match exactly one from the list above.`;

  const userPrompt = `Categorize this word: "${word}"`;

  const { text } = await generateText({
    model: gateway(agentModel),
    system: systemPrompt,
    prompt: userPrompt,
    temperature: 0.2,
  });

  // Clean and validate the response
  const cleaned = text.trim().replace(/['".,!?]/g, "");
  const found = categories.find(
    (c) => c.toLowerCase() === cleaned.toLowerCase()
  );

  // Return the matched category or default to "Things" as a catch-all
  return found || "Things";
}

function cleanResponse(text: string): string {
  let cleaned = text.trim();

  // Remove markdown bold formatting (**)
  cleaned = cleaned.replace(/\*\*/g, "");

  // Remove all types of quotes (straight and curly)
  cleaned = cleaned.replace(/['"".''`]/g, "");

  // Remove anything in parentheses (explanations)
  cleaned = cleaned.replace(/\([^)]*\)/g, "").trim();

  // Handle "My one-word description is: WORD" pattern
  // Using \b word boundaries to avoid matching "is" inside words like "WRIST"
  const colonMatch = cleaned.match(
    /(?:description\s+is\b|\bis\b\s*:|:)\s*([A-Za-z]+)/i
  );
  if (colonMatch) {
    cleaned = colonMatch[1];
  }

  // Handle "Answer: WORD" or "Word: WORD" patterns
  const prefixMatch = cleaned.match(
    /^(?:answer|word|guess|the\s+word\s+is)[:\s]+([A-Za-z]+)/i
  );
  if (prefixMatch) {
    cleaned = prefixMatch[1];
  }

  // Take the first word (removing punctuation)
  cleaned = cleaned.split(/[\s.,!?;:]+/)[0];

  return cleaned.toUpperCase();
}
