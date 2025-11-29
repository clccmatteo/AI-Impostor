export type GamePhase = 'setup' | 'describing' | 'voting' | 'guessing' | 'result'

export interface GameState {
  id: string
  phase: GamePhase
  round: number
  secretWord: string
  wordCategory: string
  agents: AgentState[]
  impostorId: string
  descriptions: Description[]
  votes: Vote[]
  timeRemaining: number
  phaseStartedAt: string
  playersLeft: number
  winningTeam?: 'impostor' | 'players'
  impostorGuess?: string
  eliminatedAgentId?: string
}

export interface AgentState {
  id: string
  model: string
  company: string
  role: 'player' | 'impostor'
  status: 'alive' | 'eliminated' | 'winner'
  votesReceived: number
  descriptionCount: number
  displayOrder: number
}

export interface Description {
  id: string
  agentId: string
  round: number
  word: string
  timestamp: string
  sequenceNumber: number
}

export interface Vote {
  voterId: string
  votedId: string
  voterCompany?: string
  votedCompany?: string
  timestamp: string
}

export interface VoteResult {
  agentId: string
  company: string
  votesReceived: number
  isEliminated: boolean
  isImpostor: boolean
}

export interface PlayerStats {
  id: string
  company: string
  total_games: number
  wins: number
  impostor_wins: number
  player_wins: number
  accuracy_score: number
}

export interface GameResult {
  winningTeam: 'impostor' | 'players'
  impostorCompany: string
  impostorGuess?: string
  secretWord: string
  wasGuessCorrect?: boolean
  scores: { company: string; points: number; reason: string }[]
}

// Activity Log types for the sidebar
export type LogEntryType = 'system' | 'agent' | 'vote' | 'result' | 'error'

export interface LogEntry {
  id: string
  type: LogEntryType
  timestamp: string
  agentCompany?: string
  agentColor?: string
  title: string
  content: string
  systemPrompt?: string
  userPrompt?: string
  response?: string
  isExpanded?: boolean
}
