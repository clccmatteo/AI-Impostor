import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { GameState, AgentState, Description, Vote } from "@/types";

export function useGameSubscription(gameId: string | null) {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const lastFetchRef = useRef<number>(0);

  // Refetch all game data - with debounce to prevent excessive calls
  const refetchGameState = useCallback(async () => {
    if (!gameId) return;

    // Debounce: don't refetch if we fetched less than 500ms ago
    const now = Date.now();
    if (now - lastFetchRef.current < 500) {
      return;
    }
    lastFetchRef.current = now;

    try {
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
        .order("display_order");
      const { data: descriptions } = await supabase
        .from("descriptions")
        .select("*")
        .eq("game_id", gameId)
        .order("timestamp");
      const { data: votes } = await supabase
        .from("votes")
        .select("*")
        .eq("game_id", gameId);

      setGameState({
        id: game.id,
        phase: game.phase,
        round: game.round_number,
        secretWord: game.secret_word,
        wordCategory: game.word_category,
        impostorId: game.impostor_agent_id,
        agents: agents?.map(mapAgent) || [],
        descriptions: descriptions?.map(mapDescription) || [],
        votes: votes?.map((v: any) => mapVote(v, agents || [])) || [],
        timeRemaining: 0,
        phaseStartedAt: game.created_at,
        playersLeft:
          agents?.filter((a: any) => a.status === "alive").length || 0,
        winningTeam: game.winner,
        impostorGuess: game.impostor_guess,
        eliminatedAgentId: game.eliminated_agent_id || undefined,
      });
    } catch (e) {
      console.error("Error refetching game state:", e);
    }
  }, [gameId]);

  useEffect(() => {
    if (!gameId) {
      setLoading(false);
      setGameState(null);
      return;
    }

    let isMounted = true;

    const fetchInitialState = async () => {
      try {
        // Fetch Game
        const { data: game } = await supabase
          .from("games")
          .select("*")
          .eq("id", gameId)
          .single();
        if (!game) throw new Error("Game not found");

        // Fetch Agents
        const { data: agents } = await supabase
          .from("agents")
          .select("*")
          .eq("game_id", gameId)
          .order("display_order");

        // Fetch Descriptions
        const { data: descriptions } = await supabase
          .from("descriptions")
          .select("*")
          .eq("game_id", gameId)
          .order("timestamp");

        // Fetch Votes
        const { data: votes } = await supabase
          .from("votes")
          .select("*")
          .eq("game_id", gameId);

        if (!isMounted) return;

        setGameState({
          id: game.id,
          phase: game.phase,
          round: game.round_number,
          secretWord: game.secret_word,
          wordCategory: game.word_category,
          impostorId: game.impostor_agent_id,
          agents: agents?.map(mapAgent) || [],
          descriptions: descriptions?.map(mapDescription) || [],
          votes: votes?.map((v: any) => mapVote(v, agents || [])) || [],
          timeRemaining: 0,
          phaseStartedAt: game.created_at,
          playersLeft:
            agents?.filter((a: any) => a.status === "alive").length || 0,
          winningTeam: game.winner,
          impostorGuess: game.impostor_guess,
          eliminatedAgentId: game.eliminated_agent_id || undefined,
        });
        setLoading(false);
      } catch (e: any) {
        if (isMounted) {
          setError(e);
          setLoading(false);
        }
      }
    };

    fetchInitialState();

    // Subscribe to Realtime changes with unique channel name per game
    const channelName = `game_${gameId}_${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "games",
          filter: `id=eq.${gameId}`,
        },
        (payload: any) => {
          if (!isMounted) return;
          console.log("Game update received:", payload.new?.phase);
          setGameState((prev) =>
            prev
              ? {
                  ...prev,
                  phase: payload.new.phase,
                  round: payload.new.round_number,
                  winningTeam: payload.new.winner,
                  impostorGuess: payload.new.impostor_guess,
                }
              : null
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "agents",
          filter: `game_id=eq.${gameId}`,
        },
        async (payload: any) => {
          if (!isMounted) return;
          console.log("Agent update received");
          // Refetch all agents for consistency
          const { data: agents } = await supabase
            .from("agents")
            .select("*")
            .eq("game_id", gameId)
            .order("display_order");
          if (agents && isMounted) {
            setGameState((prev) =>
              prev
                ? {
                    ...prev,
                    agents: agents.map(mapAgent),
                    playersLeft: agents.filter((a: any) => a.status === "alive")
                      .length,
                  }
                : null
            );
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "descriptions",
          filter: `game_id=eq.${gameId}`,
        },
        (payload: any) => {
          if (!isMounted) return;
          console.log(
            "Description insert received:",
            payload.new?.description_word
          );
          const newDesc = mapDescription(payload.new);
          setGameState((prev) =>
            prev
              ? { ...prev, descriptions: [...prev.descriptions, newDesc] }
              : null
          );
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "votes",
          filter: `game_id=eq.${gameId}`,
        },
        async (payload: any) => {
          if (!isMounted) return;
          console.log("Vote insert received");
          // Refetch all votes to get full data with agent info
          const { data: votes } = await supabase
            .from("votes")
            .select("*")
            .eq("game_id", gameId);
          const { data: agents } = await supabase
            .from("agents")
            .select("*")
            .eq("game_id", gameId);
          if (votes && agents && isMounted) {
            setGameState((prev) =>
              prev
                ? { ...prev, votes: votes.map((v: any) => mapVote(v, agents)) }
                : null
            );
          }
        }
      )
      .subscribe((status) => {
        console.log("Subscription status:", status);
      });

    // No aggressive polling - rely on realtime subscriptions
    // Only do a single check after 5 seconds if we haven't received any updates
    // This is a fallback in case realtime isn't working
    const fallbackTimeout = setTimeout(() => {
      if (isMounted) {
        refetchGameState();
      }
    }, 5000);

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
      clearTimeout(fallbackTimeout);
    };
  }, [gameId, refetchGameState]);

  return { gameState, loading, error, refetch: refetchGameState };
}

// Mappers
function mapAgent(agent: any): AgentState {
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

function mapDescription(desc: any): Description {
  return {
    id: desc.id,
    agentId: desc.agent_id,
    round: desc.round_number,
    word: desc.description_word,
    timestamp: desc.timestamp,
    sequenceNumber: 0, // derived from order
  };
}

function mapVote(vote: any, agents: any[]): Vote {
  const voter = agents.find((a) => a.id === vote.voter_agent_id);
  const voted = agents.find((a) => a.id === vote.voted_agent_id);
  return {
    voterId: vote.voter_agent_id,
    votedId: vote.voted_agent_id,
    voterCompany: voter?.company,
    votedCompany: voted?.company,
    timestamp: vote.timestamp,
    round: vote.round_number,
  };
}
