"use server";

import { supabase } from "./supabase";
import { COMPANIES, WORD_CATEGORIES, GAME_CONFIG } from "./constants";
import {
  generatePlayerDescription,
  generateImpostorDescription,
  generateVoteDecision,
  generateImpostorGuess,
} from "./ai";
import { revalidatePath } from "next/cache";
import { VoteResult, GameResult } from "@/types";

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
    displayOrder: 0,
  };
}

export async function createGame() {
  // 1. Select random word
  const categories = Object.keys(WORD_CATEGORIES);
  const category = categories[Math.floor(Math.random() * categories.length)];
  const words = WORD_CATEGORIES[category];
  const secretWord = words[Math.floor(Math.random() * words.length)];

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

  // 3. Create Agents
  const shuffledCompanies = [...COMPANIES].sort(() => Math.random() - 0.5);
  const impostorIndex = Math.floor(Math.random() * GAME_CONFIG.NUM_AGENTS);

  const agentsToCreate = shuffledCompanies.map((comp, index) => ({
    game_id: game.id,
    company: comp.id,
    model: comp.model,
    role: index === impostorIndex ? "impostor" : "player",
    status: "alive",
    votes_received: 0,
    descriptions_count: 0,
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

export async function processTurn(gameId: string) {
  // 1. Get Game State
  const { data: game } = await supabase
    .from("games")
    .select("*")
    .eq("id", gameId)
    .single();

  if (!game || game.status !== "active" || game.phase !== "describing") return;

  // Get all agents sorted for round-robin
  const { data: sortedAgents } = await supabase
    .from("agents")
    .select("*")
    .eq("game_id", gameId)
    .eq("status", "alive")
    .order("descriptions_count", { ascending: true })
    .order("company", { ascending: true });

  if (!sortedAgents || sortedAgents.length === 0) return;

  // Count total descriptions
  const { data: allDescriptions } = await supabase
    .from("descriptions")
    .select("id")
    .eq("game_id", gameId);

  const totalDescriptions = allDescriptions?.length || 0;

  // Check if we've reached the maximum clues - transition to voting
  if (totalDescriptions >= GAME_CONFIG.MAX_CLUES) {
    await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
    return;
  }

  // Check if all agents have given their max clues
  const minDescriptions = sortedAgents[0].descriptions_count;
  const maxDescriptions =
    sortedAgents[sortedAgents.length - 1].descriptions_count;

  if (
    minDescriptions >= GAME_CONFIG.CLUES_PER_AGENT &&
    minDescriptions === maxDescriptions
  ) {
    await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
    return;
  }

  // Find next agent to speak (one with fewest descriptions)
  const currentAgent = sortedAgents.find(
    (a) => a.descriptions_count < GAME_CONFIG.CLUES_PER_AGENT
  );
  if (!currentAgent) {
    // All agents have maxed out clues
    await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
    return;
  }

  // 2. Get Context (Previous Descriptions)
  const { data: descriptions } = await supabase
    .from("descriptions")
    .select("description_word")
    .eq("game_id", gameId)
    .order("timestamp", { ascending: true });

  const history = descriptions?.map((d) => d.description_word) || [];

  // 3. Generate Description
  let word = "";
  const company = COMPANIES.find((c) => c.id === currentAgent.company);
  const persona = company?.name || currentAgent.company;
  const agentModel = company?.model || currentAgent.model;

  if (currentAgent.role === "impostor") {
    word = await generateImpostorDescription(
      persona,
      history,
      game.word_category,
      agentModel
    );
  } else {
    word = await generatePlayerDescription(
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
    description_word: word,
    is_accurate: currentAgent.role !== "impostor",
  });

  // 5. Update Agent Stats
  await supabase
    .from("agents")
    .update({ descriptions_count: currentAgent.descriptions_count + 1 })
    .eq("id", currentAgent.id);

  // Check if this was the last clue needed
  const newTotalDescriptions = totalDescriptions + 1;
  if (newTotalDescriptions >= GAME_CONFIG.MAX_CLUES) {
    await supabase.from("games").update({ phase: "voting" }).eq("id", gameId);
  }

  revalidatePath(`/game/${gameId}`);
}

export async function getLeaderboard() {
  const { data, error } = await supabase
    .from("player_stats")
    .select("*")
    .order("wins", { ascending: false });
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

// AI agents vote using their LLMs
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

  // Each agent votes
  for (const voter of agents) {
    const voterCompany = COMPANIES.find((c) => c.id === voter.company);
    const isImpostor = voter.role === "impostor";

    // Get vote decision from AI
    const votedCompanyName = await generateVoteDecision(
      voterCompany?.name || voter.company,
      isImpostor,
      descriptionsByAgent.filter((d) => d.agentId !== voter.id),
      game.word_category,
      voterCompany?.model || voter.model
    );

    // Find the agent being voted for
    const votedAgent = agents.find((a) => {
      const comp = COMPANIES.find((c) => c.id === a.company);
      return (
        comp?.name.toLowerCase() === votedCompanyName.toLowerCase() &&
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
    };
  });

  // Handle ties - eliminate the first one with max votes
  const eliminated = results.filter((r) => r.isEliminated);
  if (eliminated.length > 1) {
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
    // Player eliminated - Impostor wins!
    console.log(
      "[Server] Player eliminated! Impostor wins, moving to result phase"
    );
    const { error: phaseError } = await supabase
      .from("games")
      .update({
        phase: "result",
        winner: "impostor",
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

// Impostor guesses the word
export async function processImpostorGuess(gameId: string): Promise<{
  guess: string;
  correct: boolean;
  secretWord: string;
}> {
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

  const impostorCompany = COMPANIES.find((c) => c.id === impostor.company);

  // Generate guess
  const guess = await generateImpostorGuess(
    impostorCompany?.name || impostor.company,
    descriptionsByAgent,
    game.word_category,
    impostorCompany?.model || impostor.model
  );

  const correct =
    guess.toLowerCase() === game.secret_word.toLowerCase() ||
    game.secret_word.toLowerCase().includes(guess.toLowerCase()) ||
    guess.toLowerCase().includes(game.secret_word.toLowerCase());

  // Update game with result
  const winner = correct ? "impostor" : "players";
  await supabase
    .from("games")
    .update({
      phase: "result",
      winner,
      status: "completed",
      impostor_guess: guess,
    })
    .eq("id", gameId);

  return { guess, correct, secretWord: game.secret_word };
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

    // Upsert player stats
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
        })
        .eq("company", agent.company);
    } else {
      await supabase.from("player_stats").insert({
        company: agent.company,
        total_games: 1,
        wins: won ? 1 : 0,
        impostor_wins: isImpostor && won ? 1 : 0,
        player_wins: !isImpostor && won ? 1 : 0,
        accuracy_score: 0,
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

  // Calculate scores
  const scores = agents.map((agent) => {
    const company = COMPANIES.find((c) => c.id === agent.company);
    const isImpostor = agent.role === "impostor";
    const won =
      (game.winner === "impostor" && isImpostor) ||
      (game.winner === "players" && !isImpostor);

    let points = 0;
    let reason = "";

    if (isImpostor) {
      if (won) {
        points = game.impostor_guess ? 150 : 100;
        reason = game.impostor_guess
          ? "🎯 Guessed the word!"
          : "🎭 Avoided detection!";
      } else {
        points = 25;
        reason = "🔍 Caught by players";
      }
    } else {
      if (won) {
        points = 100;
        reason = "🏆 Found the impostor!";
      } else {
        points = 25;
        reason = "😵 Fooled by impostor";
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
    scores,
  };
}
