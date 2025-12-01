"use client";

import { createContext, useContext, useState, useCallback, useRef, ReactNode, useEffect } from "react";
import { GameState, LogEntry, GamePhase, Vote } from "@/types";
import { useRouter } from "next/navigation";

interface GameContextType {
  // Game state
  gameId: string | null;
  gameState: GameState | null;
  loading: boolean;
  
  // Control state
  isAutoPlaying: boolean;
  isProcessing: boolean;
  isPaused: boolean;
  isInGame: boolean; // Whether we're in game mode vs landing page
  
  // UI state
  showReveal: boolean;
  showLeaderboard: boolean;
  showActivityLog: boolean;
  activityLog: LogEntry[];
  expandedLogs: Set<string>;
  
  // Voting state
  votingStarted: boolean;
  revealedVotes: number;
  showVoteResults: boolean;
  currentVotingAgentId: string | null;
  
  // Refs
  abortControllerRef: React.MutableRefObject<AbortController | null>;
  
  // Setters
  setGameId: (id: string | null) => void;
  setGameState: React.Dispatch<React.SetStateAction<GameState | null>>;
  setLoading: (loading: boolean) => void;
  setIsAutoPlaying: (playing: boolean) => void;
  setIsProcessing: (processing: boolean) => void;
  setIsPaused: (paused: boolean) => void;
  setIsInGame: (inGame: boolean) => void;
  setShowReveal: (show: boolean) => void;
  setShowLeaderboard: (show: boolean) => void;
  setShowActivityLog: (show: boolean) => void;
  setVotingStarted: (started: boolean) => void;
  setRevealedVotes: React.Dispatch<React.SetStateAction<number>>;
  setShowVoteResults: (show: boolean) => void;
  setCurrentVotingAgentId: (agentId: string | null) => void;
  
  // Actions
  addLog: (entry: Omit<LogEntry, "id" | "timestamp">) => void;
  toggleLogExpand: (id: string) => void;
  resetGameState: () => void;
  refetch: () => Promise<void>;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  
  // Game state
  const [gameId, setGameId] = useState<string | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Control state
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isInGame, setIsInGame] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  
  // UI state
  const [showReveal, setShowReveal] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showActivityLog, setShowActivityLog] = useState(true);
  const [activityLog, setActivityLog] = useState<LogEntry[]>([]);
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());
  
  // Voting state
  const [votingStarted, setVotingStarted] = useState(false);
  const [revealedVotes, setRevealedVotes] = useState(0);
  const [showVoteResults, setShowVoteResults] = useState(false);
  const [currentVotingAgentId, setCurrentVotingAgentId] = useState<string | null>(null);
  
  // Add log entry helper
  const addLog = useCallback((entry: Omit<LogEntry, "id" | "timestamp">) => {
    setActivityLog((prev) => [
      {
        ...entry,
        id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ]);
  }, []);
  
  // Toggle log expansion
  const toggleLogExpand = useCallback((id: string) => {
    setExpandedLogs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  
  // Reset game state
  const resetGameState = useCallback(() => {
    setGameId(null);
    setGameState(null);
    setIsAutoPlaying(false);
    setIsProcessing(false);
    setVotingStarted(false);
    setRevealedVotes(0);
    setShowVoteResults(false);
    setCurrentVotingAgentId(null);
    setShowReveal(false);
    setIsPaused(false);
    setActivityLog([]);
    setExpandedLogs(new Set());
    // Note: Don't reset isInGame here - it's controlled separately
  }, []);
  
  // Refetch game state
  const refetch = useCallback(async () => {
    if (!gameId) return;
    
    const { supabase } = await import("@/lib/supabase");
    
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
        playersLeft: agents?.filter((a: any) => a.status === "alive").length || 0,
        winningTeam: game.winner,
        impostorGuess: game.impostor_guess,
        eliminatedAgentId: game.eliminated_agent_id || undefined,
      });
    } catch (e) {
      console.error("Error refetching game state:", e);
    }
  }, [gameId]);
  
  return (
    <GameContext.Provider
      value={{
        gameId,
        gameState,
        loading,
        isAutoPlaying,
        isProcessing,
        isPaused,
        isInGame,
        showReveal,
        showLeaderboard,
        showActivityLog,
        activityLog,
        expandedLogs,
        votingStarted,
        revealedVotes,
        showVoteResults,
        currentVotingAgentId,
        abortControllerRef,
        setGameId,
        setGameState,
        setLoading,
        setIsAutoPlaying,
        setIsProcessing,
        setIsPaused,
        setIsInGame,
        setShowReveal,
        setShowLeaderboard,
        setShowActivityLog,
        setVotingStarted,
        setRevealedVotes,
        setShowVoteResults,
        setCurrentVotingAgentId,
        addLog,
        toggleLogExpand,
        resetGameState,
        refetch,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}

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

