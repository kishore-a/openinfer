export type Player = 'X' | 'O' | null;
export type Board = Player[];
export type AIDifficulty = 'easy' | 'medium' | 'hard';

export interface GameConfig {
  boardSize: number;
  minSize: number;
  maxSize: number;
  aiDifficulty: AIDifficulty;
}

export interface GameState {
  board: Board;
  boardSize: number;
  currentPlayer: Player;
  winner: Player | 'draw' | null;
  scores: {
    X: number;
    O: number;
    draws: number;
  };
  gameConfig: GameConfig;
}

export interface SavedGame {
  id: string;
  timestamp: number;
  gameState: GameState;
  gameName?: string;
}

export interface AIStrategy {
  name: string;
  description: string;
  makeMove: (board: Board, boardSize: number) => Promise<number>;
}

export interface AIResponse {
  response: string;
}

export interface OllamaError extends Error {
  status?: number;
  code?: string;
}
