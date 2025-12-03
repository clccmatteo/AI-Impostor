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
  round?: number
}

export interface VoteResult {
  agentId: string
  company: string
  votesReceived: number
  isEliminated: boolean
  isImpostor: boolean
  displayOrder?: number
}

export interface PlayerStats {
  id: string
  company: string
  total_games: number
  wins: number
  impostor_wins: number
  player_wins: number
  impostor_games: number
  player_games: number
  impostor_caught: number
  impostor_guessed_correct: number
  accuracy_score: number
  total_points: number
}

export interface ModelStats {
  id: string
  model: string
  company: string
  total_games: number
  wins: number
  impostor_wins: number
  player_wins: number
  impostor_games: number
  player_games: number
  impostor_caught: number
  impostor_guessed_correct: number
  accuracy_score: number
  total_points: number
}

export interface GameResult {
  winningTeam: 'impostor' | 'players'
  impostorCompany: string
  impostorGuess?: string
  secretWord: string
  wasGuessCorrect?: boolean
  winReason?: 'impostor_not_identified' | 'impostor_guessed_word' | 'impostor_identified_and_failed'
  scores: { company: string; points: number; reason: string }[]
}

// Activity Log types for the sidebar
export type LogEntryType = 'system' | 'agent' | 'vote' | 'guess' | 'result' | 'error'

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
