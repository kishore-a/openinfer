import { Player, Board } from './types';

/**
 * Generate win patterns for NxN board
 * @param size - Board size (N)
 * @returns Array of win patterns
 */
export const generateWinPatterns = (size: number): number[][] => {
  if (size < 3) return [];
  
  const patterns: number[][] = [];
  
  // Rows
  for (let row = 0; row < size; row++) {
    const pattern: number[] = [];
    for (let col = 0; col < size; col++) {
      pattern.push(row * size + col);
    }
    patterns.push(pattern);
  }
  
  // Columns
  for (let col = 0; col < size; col++) {
    const pattern: number[] = [];
    for (let row = 0; row < size; row++) {
      pattern.push(row * size + col);
    }
    patterns.push(pattern);
  }
  
  // Main diagonal (top-left to bottom-right)
  const mainDiagonal: number[] = [];
  for (let i = 0; i < size; i++) {
    mainDiagonal.push(i * size + i);
  }
  patterns.push(mainDiagonal);
  
  // Anti-diagonal (top-right to bottom-left)
  const antiDiagonal: number[] = [];
  for (let i = 0; i < size; i++) {
    antiDiagonal.push(i * size + (size - 1 - i));
  }
  patterns.push(antiDiagonal);
  
  return patterns;
};

/**
 * Check if there's a winner on the board
 * @param board - Current board state
 * @param boardSize - Size of the board (N for NxN)
 * @returns Winner ('X' or 'O'), 'draw', or null for ongoing game
 */
export const checkWinner = (board: Board, boardSize: number = 3): Player | 'draw' | null => {
  if (!board || !Array.isArray(board) || board.length !== boardSize * boardSize) {
    return null;
  }

  const winPatterns = generateWinPatterns(boardSize);

  for (const pattern of winPatterns) {
    if (pattern.length === 0) continue;
    
    const firstCell = board[pattern[0]];
    if (firstCell && pattern.every(pos => board[pos] === firstCell)) {
      return firstCell;
    }
  }

  if (board.every(cell => cell !== null)) {
    return 'draw';
  }

  return null;
};

/**
 * Check if a move is valid
 * @param board - Current board state
 * @param index - Position to check
 * @param boardSize - Size of the board (N for NxN)
 * @returns True if move is valid, false otherwise
 */
export const isValidMove = (board: Board, index: number, boardSize: number = 3): boolean => {
  if (!board || !Array.isArray(board)) {
    return false;
  }
  
  const maxIndex = boardSize * boardSize;
  if (index < 0 || index >= maxIndex || !Number.isInteger(index)) {
    return false;
  }
  
  return board[index] === null;
};

/**
 * Get all empty positions on the board
 * @param board - Current board state
 * @returns Array of empty position indices
 */
export const getEmptyPositions = (board: Board): number[] => {
  if (!board || !Array.isArray(board)) {
    return [];
  }
  
  return board
    .map((cell, index) => cell === null ? index : null)
    .filter((pos): pos is number => pos !== null);
};

/**
 * Convert board to string representation for AI
 * @param board - Current board state
 * @returns String representation of the board
 */
export const getBoardString = (board: Board): string => {
  if (!board || !Array.isArray(board)) {
    return '';
  }
  
  return board.map(cell => cell || 'null').join(', ');
};

/**
 * Get a random move from available positions
 * @param board - Current board state
 * @returns Random valid move index, or -1 if no moves available
 */
export const getRandomMove = (board: Board): number => {
  const emptyPositions = getEmptyPositions(board);
  
  if (emptyPositions.length === 0) {
    return -1;
  }
  
  return emptyPositions[Math.floor(Math.random() * emptyPositions.length)];
};

/**
 * Create an empty board
 * @param boardSize - Size of the board (N for NxN)
 * @returns Empty board array
 */
export const createEmptyBoard = (boardSize: number): Board => {
  return Array(boardSize * boardSize).fill(null);
};

/**
 * Convert board index to row and column
 * @param index - Board index
 * @param boardSize - Size of the board
 * @returns Object with row and col properties
 */
export const indexToRowCol = (index: number, boardSize: number): { row: number; col: number } => {
  return {
    row: Math.floor(index / boardSize),
    col: index % boardSize
  };
};

/**
 * Convert row and column to board index
 * @param row - Row number (0-based)
 * @param col - Column number (0-based)
 * @param boardSize - Size of the board
 * @returns Board index
 */
export const rowColToIndex = (row: number, col: number, boardSize: number): number => {
  return row * boardSize + col;
};

/**
 * Validate AI response and extract move
 * @param response - AI response string
 * @param board - Current board state
 * @param boardSize - Size of the board
 * @returns Valid move index or -1 if invalid
 */
export const parseAIMove = (response: string, board: Board, boardSize: number = 3): number => {
  if (!response || typeof response !== 'string') {
    return -1;
  }
  
  const trimmed = response.trim();
  const move = parseInt(trimmed);
  
  // Check if the response is exactly an integer and is a valid move
  if (isNaN(move) || trimmed !== move.toString() || !isValidMove(board, move, boardSize)) {
    return -1;
  }
  
  return move;
};
