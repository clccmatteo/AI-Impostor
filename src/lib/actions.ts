"use server";

import { supabase } from "./supabase";
import { COMPANIES, WORD_CATEGORIES, GAME_CONFIG } from "./constants";
import {
  generatePlayerDescription,
  generateImpostorDescription,
  generateVoteDecision,
  generateImpostorGuess,
  generateCategoryForWord,
  DescriptionResult,
} from "./ai";
import { revalidatePath } from "next/cache";
import { VoteResult, GameResult } from "@/types";

// Turn result with prompts for activity log
export interface TurnResult {
  agentId: string;
  agentCompany: string;
  agentColor: string;
  word: string;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string;
  isImpostor: boolean;
}

// Helper to map snake_case DB result to camelCase TS interface
function mapAgent(agent: any) {
  return {
    id: agent.id,
    model: agent.model,
    company: agent.company,
    role: agent.role,
    status: agent.status,
    votesReceived: agent.votes_received,
    descriptionCount: agent.descriptions_count,
    displayOrder: agent.display_order ?? 0,
  };
}

export async function createGame() {
  // Use default models from COMPANIES
  const defaultModels = Object.fromEntries(
    COMPANIES.map((c) => [c.id, c.model])
  );
  return createGameWithModels(defaultModels);
}

export async function createGameWithModels(
  selectedModels: Record<string, string>,
  customWord?: string
) {
  let secretWord: string;
  let category: string;

  if (customWord) {
    // Use custom word and generate category via AI
    secretWord = customWord.trim();
    category = await generateCategoryForWord(secretWord);
  } else {
    // Select random word from predefined categories
    const categories = Object.keys(WORD_CATEGORIES);
    category = categories[Math.floor(Math.random() * categories.length)];
    const words = WORD_CATEGORIES[category];
    secretWord = words[Math.floor(Math.random() * words.length)];
  }

  // 2. Create Game
  const { data: game, error: gameError } = await supabase
    .from("games")
    .insert({
      phase: "setup",
      status: "active",
      secret_word: secretWord,
      word_category: category,
      round_number: 1,
    })
    .select()
    .single();

  if (gameError) throw new Error(`Failed to create game: ${gameError.message}`);

  // 3. Create Agents with selected models
  const shuffledCompanies = [...COMPANIES].sort(() => Math.random() - 0.5);
  const impostorIndex = Math.floor(Math.random() * GAME_CONFIG.NUM_AGENTS);

  const agentsToCreate = shuffledCompanies.map((comp, index) => ({
    game_id: game.id,
    company: comp.id,
    model: selectedModels[comp.id] || comp.model, // Use selected model or default
    role: index === impostorIndex ? "impostor" : "player",
    status: "alive",
    votes_received: 0,
    descriptions_count: 0,
    display_order: index, // Preserve shuffled order
  }));

  const { data: agents, error: agentsError } = await supabase
    .from("agents")
    .insert(agentsToCreate)
    .select();

  if (agentsError)
    throw new Error(`Failed to create agents: ${agentsError.message}`);

  // Update game with impostor ID
  const impostor = agents.find((a) => a.role === "impostor");
  if (impostor) {
    await supabase
      .from("games")
      .update({ impostor_agent_id: impostor.id })
      .eq("id", game.id);
  }

  // 4. Start Describing Phase immediately
  await supabase
    .from("games")
    .update({ phase: "describing" })
    .eq("id", game.id);

  return game.id;
}

export async function processTurn(
  gameId: string,
  autoTransition: boolean = false
): Promise<TurnResult | null> {
  // 1. Get Game State
  const { data: game } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();

  if (!game || game.status !== "active" || game.phase !== "describing")
    return null;

  // Get all agents sorted for round-robin (by display_order to follow shuffled order)
  const { data: sortedAgents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId)
    .eq("status", "alive")
    .order("descriptions_count", { ascending: true })
    .order("display_order", { ascending: true });

  if (!sortedAgents || sortedAgents.length === 0) return null;

  // Count total descriptions
  const { data: allDescriptions } = await supabase
    .from("descriptions")
    .select("id")
    .eq("game_id", gameId);

  const totalDescriptions = allDescriptions?.length || 0;

  // Check if we've reached the maximum clues
  if (totalDescriptions >= GAME_CONFIG.MAX_CLUES) {
    // Only auto-transition to voting if autoTransition is true
    if (autoTransition) {
      await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
    }
    return null;
  }

  // Check if all agents have given their max clues
  const minDescriptions = sortedAgents[0].descriptions_count;
  const maxDescriptions =
    sortedAgents[sortedAgents.length - 1].descriptions_count;

  if (
    minDescriptions >= GAME_CONFIG.CLUES_PER_AGENT &&
    minDescriptions === maxDescriptions
  ) {
    // Only auto-transition to voting if autoTransition is true
    if (autoTransition) {
      await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
    }
    return null;
  }

  // Find next agent to speak (one with fewest descriptions)
  const currentAgent = sortedAgents.find(
    (a) => a.descriptions_count < GAME_CONFIG.CLUES_PER_AGENT
  );
  if (!currentAgent) {
    // All agents have maxed out clues - only auto-transition if autoTransition is true
    if (autoTransition) {
      await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
    }
    return null;
  }

  // 2. Get Context (Previous Descriptions)
  const { data: descriptions } = await supabase
    .from("descriptions")
    .select("description_word")
    .eq("game_id", gameId)
    .order("timestamp", { ascending: true });

  const history = descriptions?.map((d) => d.description_word) || [];

  // 3. Generate Description
  let descriptionResult: DescriptionResult;
  const company = COMPANIES.find((c) => c.id === currentAgent.company);
  const persona = company?.name || currentAgent.company;
  const agentModel = currentAgent.model || company?.model; // Use agent's selected model first
  const isImpostor = currentAgent.role === "impostor";

  if (isImpostor) {
    descriptionResult = await generateImpostorDescription(
      persona,
      history,
      game.word_category,
      agentModel,
      history.length === 0
    );
  } else {
    descriptionResult = await generatePlayerDescription(
      game.secret_word,
      persona,
      history,
      agentModel
    );
  }

  // 4. Save Description
  await supabase.from("descriptions").insert({
    game_id: gameId,
    agent_id: currentAgent.id,
    round_number: game.round_number,
    description_word: descriptionResult.word,
    is_accurate: !isImpostor,
  });

  // 5. Update Agent Stats
  await supabase
    .from("agents")
    .update({ descriptions_count: currentAgent.descriptions_count + 1 })
    .eq("id", currentAgent.id);

  // Check if this was the last clue needed - only auto-transition if autoTransition is true
  const newTotalDescriptions = totalDescriptions + 1;
  if (newTotalDescriptions >= GAME_CONFIG.MAX_CLUES && autoTransition) {
    await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
  }

  revalidatePath(`/game/${gameId}`);

  return {
    agentId: currentAgent.id,
    agentCompany: company?.name || currentAgent.company,
    agentColor: company?.color || "#666",
    word: descriptionResult.word,
    systemPrompt: descriptionResult.systemPrompt,
    userPrompt: descriptionResult.userPrompt,
    rawResponse: descriptionResult.rawResponse,
    isImpostor,
  };
}

// Manually transition to voting phase
export async function transitionToVoting(gameId: string) {
  await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
  revalidatePath(`/game/${gameId}`);
}

export async function getLeaderboard() {
  const { data, error } = await supabase
    .from("player_stats")
    .select("*")
    .order("total_points", { ascending: false });
  if (error) throw error;
  return data;
}

export async function getModelLeaderboard() {
  const { data, error } = await supabase
    .from("model_stats")
    .select("*")
    .order("total_points", { ascending: false });
  if (error) throw error;
  return data;
}

export async function recordVote(
  gameId: string,
  voterId: string,
  votedId: string
) {
  await supabase.from("votes").insert({
    game_id: gameId,
    voter_agent_id: voterId,
    voted_agent_id: votedId,
  });
}

// Vote result with prompts for activity log
export interface VoteLogEntry {
  voterId: string;
  voterCompany: string;
  voterColor: string;
  votedId: string;
  votedCompany: string;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string;
}

// Perform a single agent's vote and return the log entry
export async function performSingleVote(
  gameId: string,
  voterId: string
): Promise<VoteLogEntry | null> {
  const { data: game } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();
  if (!game) return null;

  // Check if this agent has already voted in this round
  const { data: existingVote } = await supabase
    .from("votes")
    .select("*, voted_agent:agents!votes_voted_agent_id_fkey(*)")
    .eq("game_id", gameId)
    .eq("voter_agent_id", voterId)
    .eq("round_number", game.round_number)
    .single();

  const { data: agents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId)
    .eq("status", "alive");
  if (!agents || agents.length === 0) return null;

  const voter = agents.find((a) => a.id === voterId);
  if (!voter) return null;

  // If vote already exists, return the existing vote data without calling AI
  if (existingVote) {
    const voterCompany = COMPANIES.find((c) => c.id === voter.company);
    const votedAgent = agents.find((a) => a.id === existingVote.voted_agent_id);
    const votedCompany = COMPANIES.find((c) => c.id === votedAgent?.company);

    return {
      voterId: voter.id,
      voterCompany: voterCompany?.name || voter.company,
      voterColor: voterCompany?.color || "#666",
      votedId: existingVote.voted_agent_id,
      votedCompany: votedCompany?.name || votedAgent?.company || "Unknown",
      systemPrompt: "[Vote already recorded - retrieved from database]",
      userPrompt: "[Vote already recorded - retrieved from database]",
      rawResponse: `[Previously voted for ${votedCompany?.name || "Unknown"}]`,
    };
  }

  // Get all descriptions grouped by agent
  const { data: descriptions } = await supabase
    .from("descriptions")
    .select("*")
    .eq("game_id", gameId)
    .order("timestamp");

  const impostorStartedFirst =
    game.impostor_agent_id &&
    descriptions &&
    descriptions.length > 0 &&
    descriptions[0].agent_id === game.impostor_agent_id;

  // Build descriptions per agent
  const descriptionsByAgent = agents.map((agent) => {
    const company = COMPANIES.find((c) => c.id === agent.company);
    const agentDescs =
      descriptions
        ?.filter((d) => d.agent_id === agent.id)
        .map((d) => d.description_word) || [];
    return {
      company: company?.name || agent.company,
      words: agentDescs,
      agentId: agent.id,
    };
  });

  const voterCompany = COMPANIES.find((c) => c.id === voter.company);
  const isImpostor = voter.role === "impostor";

  // Get vote decision from AI - use agent's selected model
  const voteResult = await generateVoteDecision(
    voterCompany?.name || voter.company,
    isImpostor,
    descriptionsByAgent.filter((d) => d.agentId !== voter.id),
    game.secret_word,
    game.word_category,
    voter.model || voterCompany?.model,
    !!impostorStartedFirst
  );

  // Find the agent being voted for
  const votedAgent = agents.find((a) => {
    const comp = COMPANIES.find((c) => c.id === a.company);
    return (
      comp?.name.toLowerCase() === voteResult.votedCompany.toLowerCase() &&
      a.id !== voter.id
    );
  });

  // Default to random if AI gave invalid response
  const targetAgent =
    votedAgent ||
    agents.filter((a) => a.id !== voter.id)[
      Math.floor(Math.random() * (agents.length - 1))
    ];

  const targetCompany = COMPANIES.find((c) => c.id === targetAgent.company);

  await supabase.from("votes").insert({
    game_id: gameId,
    voter_agent_id: voter.id,
    voted_agent_id: targetAgent.id,
    round_number: game.round_number,
  });

  return {
    voterId: voter.id,
    voterCompany: voterCompany?.name || voter.company,
    voterColor: voterCompany?.color || "#666",
    votedId: targetAgent.id,
    votedCompany: targetCompany?.name || targetAgent.company,
    systemPrompt: voteResult.systemPrompt,
    userPrompt: voteResult.userPrompt,
    rawResponse: voteResult.rawResponse,
  };
}

// AI agents vote using their LLMs (legacy - for batch voting)
export async function performAiVoting(gameId: string): Promise<void> {
  const { data: game } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();
  if (!game) return;

  const { data: agents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId)
    .eq("status", "alive");
  if (!agents || agents.length === 0) return;

  // Get all descriptions grouped by agent
  const { data: descriptions } = await supabase
    .from("descriptions")
    .select("*")
    .eq("game_id", gameId)
    .order("timestamp");

  // Build descriptions per agent
  const descriptionsByAgent = agents.map((agent) => {
    const company = COMPANIES.find((c) => c.id === agent.company);
    const agentDescs =
      descriptions
        ?.filter((d) => d.agent_id === agent.id)
        .map((d) => d.description_word) || [];
    return {
      company: company?.name || agent.company,
      words: agentDescs,
      agentId: agent.id,
    };
  });

  // Determine if the impostor started first in the describing phase
  const impostorStartedFirst =
    game.impostor_agent_id &&
    descriptions &&
    descriptions.length > 0 &&
    descriptions[0].agent_id === game.impostor_agent_id;

  // Each agent votes
  for (const voter of agents) {
    const voterCompany = COMPANIES.find((c) => c.id === voter.company);
    const isImpostor = voter.role === "impostor";

    // Get vote decision from AI - use agent's selected model
    const voteResult = await generateVoteDecision(
      voterCompany?.name || voter.company,
      isImpostor,
      descriptionsByAgent.filter((d) => d.agentId !== voter.id),
      game.secret_word,
      game.word_category,
      voter.model || voterCompany?.model,
      !!impostorStartedFirst
    );

    // Find the agent being voted for
    const votedAgent = agents.find((a) => {
      const comp = COMPANIES.find((c) => c.id === a.company);
      return (
        comp?.name.toLowerCase() === voteResult.votedCompany.toLowerCase() &&
        a.id !== voter.id
      );
    });

    // Default to random if AI gave invalid response
    const targetId =
      votedAgent?.id ||
      agents.filter((a) => a.id !== voter.id)[
        Math.floor(Math.random() * (agents.length - 1))
      ].id;

    await supabase.from("votes").insert({
      game_id: gameId,
      voter_agent_id: voter.id,
      voted_agent_id: targetId,
      round_number: game.round_number,
    });
  }
}

// Tally votes and determine who gets eliminated
export async function tallyVotes(gameId: string): Promise<VoteResult[]> {
  const { data: agents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId)
    .eq("status", "alive");

  const { data: votes } = await supabase
    .from("votes")
    .select("*")
    .eq("game_id", gameId);

  if (!agents || !votes) return [];

  // Count votes per agent
  const voteCounts: Record<string, number> = {};
  agents.forEach((a) => (voteCounts[a.id] = 0));
  votes.forEach((v) => {
    if (voteCounts[v.voted_agent_id] !== undefined) {
      voteCounts[v.voted_agent_id]++;
    }
  });

  // Find max votes
  const maxVotes = Math.max(...Object.values(voteCounts));

  // Build results
  const results: VoteResult[] = agents.map((agent) => {
    const company = COMPANIES.find((c) => c.id === agent.company);
    return {
      agentId: agent.id,
      company: company?.name || agent.company,
      votesReceived: voteCounts[agent.id],
      isEliminated: voteCounts[agent.id] === maxVotes,
      isImpostor: agent.role === "impostor",
      displayOrder: agent.display_order ?? 0,
    };
  });

  // Handle ties - eliminate the agent who was sorted later (highest display_order)
  const eliminated = results.filter((r) => r.isEliminated);
  if (eliminated.length > 1) {
    // Sort by display_order descending to find who was sorted later
    eliminated.sort((a, b) => (b.displayOrder ?? 0) - (a.displayOrder ?? 0));
    // Keep only the first one (highest display_order) as eliminated
    eliminated.slice(1).forEach((r) => (r.isEliminated = false));
  }

  return results;
}

// Process elimination and determine next phase
export async function processVoteResult(gameId: string): Promise<{
  eliminatedAgent: VoteResult | null;
  nextPhase: "guessing" | "result";
  impostorCaught: boolean;
}> {
  console.log("[Server] processVoteResult called for game:", gameId);

  const results = await tallyVotes(gameId);
  console.log("[Server] Tally results:", JSON.stringify(results, null, 2));

  const eliminated = results.find((r) => r.isEliminated);
  console.log("[Server] Eliminated agent:", eliminated);

  if (!eliminated) {
    console.log("[Server] No one eliminated, going to result");
    return {
      eliminatedAgent: null,
      nextPhase: "result",
      impostorCaught: false,
    };
  }

  // Mark agent as eliminated
  console.log("[Server] Marking agent as eliminated:", eliminated.agentId);
  const { error: elimError } = await supabase
    .from("agents")
    .update({ status: "eliminated", votes_received: eliminated.votesReceived })
    .eq("id", eliminated.agentId);

  if (elimError) {
    console.error("[Server] Error eliminating agent:", elimError);
  }

  // Get impostor ID and all votes to track who voted for impostor
  const { data: game } = await supabase
    .from("games")
    .select("impostor_agent_id")
    .eq("id", gameId)
    .single();

  const { data: votes } = await supabase
    .from("votes")
    .select("voter_agent_id, voted_agent_id")
    .eq("game_id", gameId);

  // Mark agents who voted for the impostor
  if (game?.impostor_agent_id && votes) {
    for (const vote of votes) {
      if (vote.voted_agent_id === game.impostor_agent_id) {
        await supabase
          .from("agents")
          .update({ voted_impostor: true })
          .eq("id", vote.voter_agent_id);
      }
    }
  }

  // Update all agents with their vote counts
  for (const result of results) {
    await supabase
      .from("agents")
      .update({ votes_received: result.votesReceived })
      .eq("id", result.agentId);
  }

  if (eliminated.isImpostor) {
    // Impostor caught! Give them a chance to guess
    console.log("[Server] Impostor caught! Moving to guessing phase");
    const { error: phaseError } = await supabase
      .from("games")
      .update({ phase: "guessing" })
      .eq("id", gameId);

    if (phaseError) {
      console.error("[Server] Error updating to guessing phase:", phaseError);
      throw new Error("Failed to update game phase: " + phaseError.message);
    }

    console.log("[Server] Phase updated to guessing successfully");
    return {
      eliminatedAgent: eliminated,
      nextPhase: "guessing",
      impostorCaught: true,
    };
  } else {
    // Player eliminated - Impostor wins because not identified!
    console.log(
      "[Server] Player eliminated! Impostor wins, moving to result phase"
    );
    const { error: phaseError } = await supabase
      .from("games")
      .update({
        phase: "result",
        winner: "impostor",
        win_reason: "impostor_not_identified",
        status: "completed",
      })
      .eq("id", gameId);

    if (phaseError) {
      console.error("[Server] Error updating to result phase:", phaseError);
      throw new Error("Failed to update game phase: " + phaseError.message);
    }

    console.log("[Server] Phase updated to result successfully");
    return {
      eliminatedAgent: eliminated,
      nextPhase: "result",
      impostorCaught: false,
    };
  }
}

// Impostor guess result with prompts for activity log
export interface ImpostorGuessResult {
  guess: string;
  correct: boolean;
  secretWord: string;
  systemPrompt: string;
  userPrompt: string;
  rawResponse: string;
  impostorCompany: string;
  impostorColor: string;
}

// Impostor guesses the word
export async function processImpostorGuess(
  gameId: string
): Promise<ImpostorGuessResult> {
  const { data: game } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();
  if (!game) throw new Error("Game not found");

  const { data: agents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId);

  const impostor = agents?.find((a) => a.role === "impostor");
  if (!impostor) throw new Error("Impostor not found");

  const impostorCompany = COMPANIES.find((c) => c.id === impostor.company);

  // If guess already exists, return the existing data without calling AI
  if (game.impostor_guess) {
    // Normalize both strings by removing spaces for comparison
    const normalizedGuess = game.impostor_guess
      .toLowerCase()
      .replace(/\s+/g, "");
    const normalizedSecretWord = game.secret_word
      .toLowerCase()
      .replace(/\s+/g, "");

    const areLengthsSimilar = (
      str1: string,
      str2: string,
      threshold = 0.85
    ) => {
      const minLen = Math.min(str1.length, str2.length);
      const maxLen = Math.max(str1.length, str2.length);
      return minLen / maxLen >= threshold;
    };

    const correct =
      normalizedGuess === normalizedSecretWord ||
      (normalizedSecretWord.includes(normalizedGuess) &&
        areLengthsSimilar(normalizedGuess, normalizedSecretWord)) ||
      (normalizedGuess.includes(normalizedSecretWord) &&
        areLengthsSimilar(normalizedGuess, normalizedSecretWord));

    return {
      guess: game.impostor_guess,
      correct,
      secretWord: game.secret_word,
      systemPrompt: "[Guess already recorded - retrieved from database]",
      userPrompt: "[Guess already recorded - retrieved from database]",
      rawResponse: `[Previously guessed: ${game.impostor_guess}]`,
      impostorCompany: impostorCompany?.name || impostor.company,
      impostorColor: impostorCompany?.color || "#666",
    };
  }

  // Get all descriptions
  const { data: descriptions } = await supabase
    .from("descriptions")
    .select("*")
    .eq("game_id", gameId)
    .order("timestamp");

  const descriptionsByAgent =
    agents?.map((agent) => {
      const company = COMPANIES.find((c) => c.id === agent.company);
      return {
        company: company?.name || agent.company,
        words:
          descriptions
            ?.filter((d) => d.agent_id === agent.id)
            .map((d) => d.description_word) || [],
      };
    }) || [];

  const impostorStartedFirst =
    game.impostor_agent_id &&
    descriptions &&
    descriptions.length > 0 &&
    descriptions[0].agent_id === game.impostor_agent_id;

  // Generate guess - use agent's selected model
  const guessResult = await generateImpostorGuess(
    impostorCompany?.name || impostor.company,
    descriptionsByAgent,
    game.word_category,
    impostor.model || impostorCompany?.model,
    !!impostorStartedFirst
  );

  // Normalize both strings by removing spaces for comparison
  const normalizedGuess = guessResult.guess.toLowerCase().replace(/\s+/g, "");
  const normalizedSecretWord = game.secret_word
    .toLowerCase()
    .replace(/\s+/g, "");

  // Helper to check if strings are similar enough in length for substring match
  // This prevents "berlinwall" from matching "berlin" (60% ratio)
  // but allows "eiffeltower" to match "eiffel tower" (100% ratio after normalization)
  const areLengthsSimilar = (str1: string, str2: string, threshold = 0.85) => {
    const minLen = Math.min(str1.length, str2.length);
    const maxLen = Math.max(str1.length, str2.length);
    return minLen / maxLen >= threshold;
  };

  const correct =
    normalizedGuess === normalizedSecretWord ||
    (normalizedSecretWord.includes(normalizedGuess) &&
      areLengthsSimilar(normalizedGuess, normalizedSecretWord)) ||
    (normalizedGuess.includes(normalizedSecretWord) &&
      areLengthsSimilar(normalizedGuess, normalizedSecretWord));

  // Update game with result
  const winner = correct ? "impostor" : "players";
  const winReason = correct
    ? "impostor_guessed_word"
    : "impostor_identified_and_failed";

  await supabase
    .from("games")
    .update({
      phase: "result",
      winner,
      win_reason: winReason,
      status: "completed",
      impostor_guess: guessResult.guess,
    })
    .eq("id", gameId);

  return {
    guess: guessResult.guess,
    correct,
    secretWord: game.secret_word,
    systemPrompt: guessResult.systemPrompt,
    userPrompt: guessResult.userPrompt,
    rawResponse: guessResult.rawResponse,
    impostorCompany: impostorCompany?.name || impostor.company,
    impostorColor: impostorCompany?.color || "#666",
  };
}

// Update leaderboard/stats after game
export async function updatePlayerStats(gameId: string): Promise<void> {
  const { data: game } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();
  if (!game) return;

  const { data: agents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId);
  if (!agents) return;

  for (const agent of agents) {
    const isImpostor = agent.role === "impostor";
    const won =
      (game.winner === "impostor" && isImpostor) ||
      (game.winner === "players" && !isImpostor);

    // Calculate points based on new scoring system
    let points = 0;

    if (game.winner === "impostor") {
      if (isImpostor) {
        // Impostor wins
        if (game.win_reason === "impostor_not_identified") {
          points = 3; // Impostor wins avoiding votes
        } else if (game.win_reason === "impostor_guessed_word") {
          points = 2; // Impostor caught but guesses the word
        }
      } else {
        // Player loses when impostor wins
        points = 0; // Base points
        if (agent.voted_impostor) {
          points += 2; // Player votes for impostor correctly
        }
      }
    } else if (game.winner === "players") {
      if (isImpostor) {
        // Impostor loses (caught and fails to guess)
        points = 0;
      } else {
        // Player wins - impostor caught and failed
        points = 1; // Base points for all players
        if (agent.voted_impostor) {
          points += 2; // Bonus for voting impostor correctly (total 3)
        }
      }
    }

    // Update agent with points earned
    await supabase
      .from("agents")
      .update({ points_earned: points })
      .eq("id", agent.id);

    // Track impostor caught and guess statistics
    // impostor_caught: when impostor was voted out (had chance to guess), regardless of whether they guessed correctly
    const impostorCaught =
      isImpostor &&
      (game.win_reason === "impostor_identified_and_failed" ||
        game.win_reason === "impostor_guessed_word")
        ? 1
        : 0;
    const impostorGuessedCorrect =
      isImpostor && game.win_reason === "impostor_guessed_word" ? 1 : 0;

    // Upsert player stats (by company)
    const { data: existing } = await supabase
      .from("player_stats")
      .select("*")
      .eq("company", agent.company)
      .single();

    if (existing) {
      await supabase
        .from("player_stats")
        .update({
          total_games: existing.total_games + 1,
          wins: existing.wins + (won ? 1 : 0),
          impostor_wins: existing.impostor_wins + (isImpostor && won ? 1 : 0),
          player_wins: existing.player_wins + (!isImpostor && won ? 1 : 0),
          impostor_games: existing.impostor_games + (isImpostor ? 1 : 0),
          player_games: existing.player_games + (!isImpostor ? 1 : 0),
          impostor_caught: existing.impostor_caught + impostorCaught,
          impostor_guessed_correct:
            existing.impostor_guessed_correct + impostorGuessedCorrect,
          total_points: existing.total_points + points,
        })
        .eq("company", agent.company);
    } else {
      await supabase.from("player_stats").insert({
        company: agent.company,
        total_games: 1,
        wins: won ? 1 : 0,
        impostor_wins: isImpostor && won ? 1 : 0,
        player_wins: !isImpostor && won ? 1 : 0,
        impostor_games: isImpostor ? 1 : 0,
        player_games: !isImpostor ? 1 : 0,
        impostor_caught: impostorCaught,
        impostor_guessed_correct: impostorGuessedCorrect,
        accuracy_score: 0,
        total_points: points,
      });
    }

    // Upsert model stats (by specific model)
    const { data: existingModel } = await supabase
      .from("model_stats")
      .select("*")
      .eq("model", agent.model)
      .single();

    if (existingModel) {
      await supabase
        .from("model_stats")
        .update({
          total_games: existingModel.total_games + 1,
          wins: existingModel.wins + (won ? 1 : 0),
          impostor_wins:
            existingModel.impostor_wins + (isImpostor && won ? 1 : 0),
          player_wins: existingModel.player_wins + (!isImpostor && won ? 1 : 0),
          impostor_games: existingModel.impostor_games + (isImpostor ? 1 : 0),
          player_games: existingModel.player_games + (!isImpostor ? 1 : 0),
          impostor_caught: existingModel.impostor_caught + impostorCaught,
          impostor_guessed_correct:
            existingModel.impostor_guessed_correct + impostorGuessedCorrect,
          total_points: existingModel.total_points + points,
        })
        .eq("model", agent.model);
    } else {
      await supabase.from("model_stats").insert({
        model: agent.model,
        company: agent.company,
        total_games: 1,
        wins: won ? 1 : 0,
        impostor_wins: isImpostor && won ? 1 : 0,
        player_wins: !isImpostor && won ? 1 : 0,
        impostor_games: isImpostor ? 1 : 0,
        player_games: !isImpostor ? 1 : 0,
        impostor_caught: impostorCaught,
        impostor_guessed_correct: impostorGuessedCorrect,
        accuracy_score: 0,
        total_points: points,
      });
    }
  }
}

// Get game result for display
export async function getGameResult(
  gameId: string
): Promise<GameResult | null> {
  const { data: game } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();
  if (!game) return null;

  const { data: agents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId);
  if (!agents) return null;

  const impostor = agents.find((a) => a.role === "impostor");
  const impostorCompany =
    COMPANIES.find((c) => c.id === impostor?.company)?.name || "Unknown";

  // Calculate scores based on new logic
  const scores = agents.map((agent) => {
    const company = COMPANIES.find((c) => c.id === agent.company);
    const isImpostor = agent.role === "impostor";

    let points = 0;
    let reason = "";

    if (game.winner === "impostor") {
      if (isImpostor) {
        // Impostor wins
        if (game.win_reason === "impostor_not_identified") {
          points = 3;
          reason = "🎭 Avoided detection! (+3)";
        } else if (game.win_reason === "impostor_guessed_word") {
          points = 2;
          reason = "🎯 Guessed the word! (+2)";
        }
      } else {
        // Player loses when impostor wins
        points = 0;
        reason = "😵 Fooled by impostor";
        if (agent.voted_impostor) {
          points += 2;
          reason = "🗳️ Voted correctly (+2)";
        }
      }
    } else if (game.winner === "players") {
      if (isImpostor) {
        // Impostor loses
        points = 0;
        reason = "🔍 Caught and failed";
      } else {
        // Player wins
        points = 1;
        reason = "🏆 Impostor caught (+1)";
        if (agent.voted_impostor) {
          points += 2;
          reason = "🏆 Caught & voted! (+3)";
        }
      }
    }

    return {
      company: company?.name || agent.company,
      points,
      reason,
    };
  });

  return {
    winningTeam: game.winner,
    impostorCompany,
    impostorGuess: game.impostor_guess,
    secretWord: game.secret_word,
    wasGuessCorrect:
      game.impostor_guess?.toLowerCase() === game.secret_word.toLowerCase(),
    winReason: game.win_reason,
    scores,
  };
}
