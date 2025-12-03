"use client";

import { useEffect, ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { useGame } from "@/context/GameContext";
import { supabase } from "@/lib/supabase";
import { ActivityLogClient, ControlBar } from "@/components";
import { Vote } from "@/types";

// Mappers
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

function mapDescription(desc: any) {
  return {
    id: desc.id,
    agentId: desc.agent_id,
    round: desc.round_number,
    word: desc.description_word,
    timestamp: desc.timestamp,
    sequenceNumber: 0,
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
  };
}

export default function GameLayout({ children }: { children: ReactNode }) {
  const params = useParams();
  const router = useRouter();
  const gameId = params.gameId as string;

  const { setGameId, setGameState, setLoading, setIsInGame, gameState } =
    useGame();

  // Initialize game ID and fetch initial state
  useEffect(() => {
    if (!gameId) return;

    setGameId(gameId);
    setLoading(true);
    setIsInGame(true); // Enter game mode

    let isMounted = true;

    const fetchInitialState = async () => {
      try {
        const { data: game } = await supabase
          .from("games")
          .select("*")
          .eq("id", gameId)
          .single();
        if (!game) throw new Error("Game not found");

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
        console.error("Error fetching game:", e);
        if (isMounted) {
          setLoading(false);
          router.push("/");
        }
      }
    };

    fetchInitialState();

    // Subscribe to realtime changes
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
      .subscribe();

    return () => {
      isMounted = false;
      supabase.removeChannel(channel);
    };
  }, [gameId, setGameId, setGameState, setLoading, router]);

  // Redirect to correct phase route when phase changes
  useEffect(() => {
    if (gameState?.phase && gameId) {
      router.replace(`/game/${gameId}/${gameState.phase}`);
    }
  }, [gameState?.phase, gameId, router]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Game Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Center Arena - responsive padding */}
        <div className="flex-1 flex flex-col p-2 sm:p-4 md:p-6 overflow-hidden">
          {children}
          {/* Control Bar - persists across routes */}
          <ControlBar />
        </div>

        {/* Activity Log Sidebar - fixed overlay on mobile */}
        <ActivityLogClient />
      </div>
    </div>
  );
}
