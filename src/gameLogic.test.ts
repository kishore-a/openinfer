import { 
  checkWinner, 
  isValidMove, 
  getEmptyPositions, 
  getBoardString, 
  generateWinPatterns, 
  createEmptyBoard, 
  indexToRowCol, 
  rowColToIndex,
  parseAIMove 
} from './gameLogic';
import type { Player, Board } from './types';

describe('Game Logic Functions', () => {
  describe('generateWinPatterns', () => {
    test('generates correct patterns for 3x3 board', () => {
      const patterns = generateWinPatterns(3);
      expect(patterns).toHaveLength(8); // 3 rows + 3 cols + 2 diagonals
      
      // Check first row
      expect(patterns[0]).toEqual([0, 1, 2]);
      // Check first column
      expect(patterns[3]).toEqual([0, 3, 6]);
      // Check main diagonal
      expect(patterns[6]).toEqual([0, 4, 8]);
      // Check anti-diagonal
      expect(patterns[7]).toEqual([2, 4, 6]);
    });

    test('generates correct patterns for 4x4 board', () => {
      const patterns = generateWinPatterns(4);
      expect(patterns).toHaveLength(10); // 4 rows + 4 cols + 2 diagonals
      
      // Check first row
      expect(patterns[0]).toEqual([0, 1, 2, 3]);
      // Check last column
      expect(patterns[7]).toEqual([3, 7, 11, 15]);
      // Check main diagonal
      expect(patterns[8]).toEqual([0, 5, 10, 15]);
      // Check anti-diagonal
      expect(patterns[9]).toEqual([3, 6, 9, 12]);
    });

    test('returns empty array for boards smaller than 3', () => {
      expect(generateWinPatterns(2)).toEqual([]);
      expect(generateWinPatterns(1)).toEqual([]);
      expect(generateWinPatterns(0)).toEqual([]);
    });
  });

  describe('checkWinner', () => {
    test('detects horizontal wins on 3x3 board', () => {
      // Top row
      const board1: Board = ['X', 'X', 'X', null, null, null, null, null, null];
      expect(checkWinner(board1, 3)).toBe('X');

      // Middle row
      const board2: Board = [null, null, null, 'O', 'O', 'O', null, null, null];
      expect(checkWinner(board2, 3)).toBe('O');

      // Bottom row
      const board3: Board = [null, null, null, null, null, null, 'X', 'X', 'X'];
      expect(checkWinner(board3, 3)).toBe('X');
    });

    test('detects horizontal wins on 4x4 board', () => {
      // Top row
      const board: Board = ['X', 'X', 'X', 'X', null, null, null, null, null, null, null, null, null, null, null, null];
      expect(checkWinner(board, 4)).toBe('X');

      // Second row
      const board2: Board = [null, null, null, null, 'O', 'O', 'O', 'O', null, null, null, null, null, null, null, null];
      expect(checkWinner(board2, 4)).toBe('O');
    });

    test('detects vertical wins on 3x3 board', () => {
      // Left column
      const board1: Board = ['X', null, null, 'X', null, null, 'X', null, null];
      expect(checkWinner(board1, 3)).toBe('X');

      // Middle column
      const board2: Board = [null, 'O', null, null, 'O', null, null, 'O', null];
      expect(checkWinner(board2, 3)).toBe('O');

      // Right column
      const board3: Board = [null, null, 'X', null, null, 'X', null, null, 'X'];
      expect(checkWinner(board3, 3)).toBe('X');
    });

    test('detects vertical wins on 4x4 board', () => {
      // First column
      const board: Board = ['X', null, null, null, 'X', null, null, null, 'X', null, null, null, 'X', null, null, null];
      expect(checkWinner(board, 4)).toBe('X');
    });

    test('detects diagonal wins on 3x3 board', () => {
      // Main diagonal (top-left to bottom-right)
      const board1: Board = ['X', null, null, null, 'X', null, null, null, 'X'];
      expect(checkWinner(board1, 3)).toBe('X');

      // Anti-diagonal (top-right to bottom-left)
      const board2: Board = [null, null, 'O', null, 'O', null, 'O', null, null];
      expect(checkWinner(board2, 3)).toBe('O');
    });

    test('detects diagonal wins on 4x4 board', () => {
      // Main diagonal
      const board1: Board = ['X', null, null, null, null, 'X', null, null, null, null, 'X', null, null, null, null, 'X'];
      expect(checkWinner(board1, 4)).toBe('X');

      // Anti-diagonal
      const board2: Board = [null, null, null, 'O', null, null, 'O', null, null, 'O', null, null, 'O', null, null, null];
      expect(checkWinner(board2, 4)).toBe('O');
    });

    test('detects draw when board is full with no winner', () => {
      const board3x3: Board = ['X', 'O', 'X', 'O', 'O', 'X', 'O', 'X', 'O'];
      expect(checkWinner(board3x3, 3)).toBe('draw');
      
      // Create a 4x4 board with no winning patterns
      // Avoiding diagonal wins by mixing placement
      const board4x4: Board = [
        'X', 'O', 'X', 'O',  // 0,1,2,3
        'O', 'X', 'O', 'X',  // 4,5,6,7
        'X', 'O', 'X', 'O',  // 8,9,10,11
        'O', 'X', 'O', 'X'   // 12,13,14,15
      ];
      // Check anti-diagonal would be positions 3,6,9,12 = O,O,O,O - this creates a win!
      // Let's break this pattern
      const safeDraw4x4: Board = [
        'X', 'O', 'X', 'O',  // 0,1,2,3
        'O', 'X', 'X', 'O',  // 4,5,6,7  - changed position 6 to X
        'X', 'X', 'O', 'O',  // 8,9,10,11 - changed positions 9,10
        'O', 'X', 'O', 'X'   // 12,13,14,15
      ];
      expect(checkWinner(safeDraw4x4, 4)).toBe('draw');
    });

    test('returns null for ongoing game', () => {
      const board3x3: Board = ['X', 'O', null, null, 'X', null, null, null, null];
      expect(checkWinner(board3x3, 3)).toBe(null);
      
      const board4x4: Board = createEmptyBoard(4);
      board4x4[0] = 'X';
      board4x4[5] = 'O';
      expect(checkWinner(board4x4, 4)).toBe(null);
    });

    test('returns null for empty board', () => {
      expect(checkWinner(createEmptyBoard(3), 3)).toBe(null);
      expect(checkWinner(createEmptyBoard(4), 4)).toBe(null);
      expect(checkWinner(createEmptyBoard(5), 5)).toBe(null);
    });

    test('handles edge cases with mixed symbols', () => {
      // Almost win but blocked
      const board: Board = ['X', 'X', 'O', 'O', 'O', 'X', 'X', 'O', 'X'];
      expect(checkWinner(board, 3)).toBe('draw');
    });
  });

  describe('isValidMove', () => {
    test('returns true for valid moves on 3x3 board', () => {
      const board: Board = ['X', null, 'O', null, null, null, null, null, null];
      expect(isValidMove(board, 1, 3)).toBe(true);
      expect(isValidMove(board, 3, 3)).toBe(true);
      expect(isValidMove(board, 8, 3)).toBe(true);
    });

    test('returns true for valid moves on 4x4 board', () => {
      const board: Board = createEmptyBoard(4);
      board[0] = 'X';
      board[5] = 'O';
      expect(isValidMove(board, 1, 4)).toBe(true);
      expect(isValidMove(board, 15, 4)).toBe(true);
      expect(isValidMove(board, 7, 4)).toBe(true);
    });

    test('returns false for occupied positions', () => {
      const board3x3: Board = ['X', null, 'O', null, null, null, null, null, null];
      expect(isValidMove(board3x3, 0, 3)).toBe(false);
      expect(isValidMove(board3x3, 2, 3)).toBe(false);
      
      const board4x4: Board = createEmptyBoard(4);
      board4x4[0] = 'X';
      expect(isValidMove(board4x4, 0, 4)).toBe(false);
    });

    test('returns false for invalid indices', () => {
      const board3x3: Board = createEmptyBoard(3);
      expect(isValidMove(board3x3, -1, 3)).toBe(false);
      expect(isValidMove(board3x3, 9, 3)).toBe(false);
      expect(isValidMove(board3x3, 10, 3)).toBe(false);
      
      const board4x4: Board = createEmptyBoard(4);
      expect(isValidMove(board4x4, -1, 4)).toBe(false);
      expect(isValidMove(board4x4, 16, 4)).toBe(false);
      expect(isValidMove(board4x4, 20, 4)).toBe(false);
    });

    test('handles null board gracefully', () => {
      expect(isValidMove(null as any, 0)).toBe(false);
      expect(isValidMove(undefined as any, 0)).toBe(false);
    });
  });

  describe('createEmptyBoard', () => {
    test('creates correct size boards', () => {
      expect(createEmptyBoard(3)).toHaveLength(9);
      expect(createEmptyBoard(4)).toHaveLength(16);
      expect(createEmptyBoard(5)).toHaveLength(25);
      
      expect(createEmptyBoard(3).every((cell: Player) => cell === null)).toBe(true);
      expect(createEmptyBoard(4).every((cell: Player) => cell === null)).toBe(true);
    });
  });

  describe('indexToRowCol', () => {
    test('converts index to row and column correctly', () => {
      // 3x3 board
      expect(indexToRowCol(0, 3)).toEqual({ row: 0, col: 0 });
      expect(indexToRowCol(4, 3)).toEqual({ row: 1, col: 1 });
      expect(indexToRowCol(8, 3)).toEqual({ row: 2, col: 2 });
      
      // 4x4 board
      expect(indexToRowCol(0, 4)).toEqual({ row: 0, col: 0 });
      expect(indexToRowCol(5, 4)).toEqual({ row: 1, col: 1 });
      expect(indexToRowCol(15, 4)).toEqual({ row: 3, col: 3 });
    });
  });

  describe('rowColToIndex', () => {
    test('converts row and column to index correctly', () => {
      // 3x3 board
      expect(rowColToIndex(0, 0, 3)).toBe(0);
      expect(rowColToIndex(1, 1, 3)).toBe(4);
      expect(rowColToIndex(2, 2, 3)).toBe(8);
      
      // 4x4 board
      expect(rowColToIndex(0, 0, 4)).toBe(0);
      expect(rowColToIndex(1, 1, 4)).toBe(5);
      expect(rowColToIndex(3, 3, 4)).toBe(15);
    });
  });

  describe('getEmptyPositions', () => {
    test('returns all positions for empty board', () => {
      const board3x3: Board = createEmptyBoard(3);
      expect(getEmptyPositions(board3x3)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      
      const board4x4: Board = createEmptyBoard(4);
      expect(getEmptyPositions(board4x4)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
    });

    test('returns correct empty positions', () => {
      const board: Board = ['X', null, 'O', null, 'X', null, null, 'O', null];
      expect(getEmptyPositions(board)).toEqual([1, 3, 5, 6, 8]);
    });

    test('returns empty array for full board', () => {
      const board3x3: Board = Array(9).fill('X');
      expect(getEmptyPositions(board3x3)).toEqual([]);
      
      const board4x4: Board = Array(16).fill('O');
      expect(getEmptyPositions(board4x4)).toEqual([]);
    });

    test('handles null board gracefully', () => {
      expect(getEmptyPositions(null as any)).toEqual([]);
      expect(getEmptyPositions(undefined as any)).toEqual([]);
    });
  });

  describe('parseAIMove', () => {
    test('parses valid AI responses for different board sizes', () => {
      const board3x3: Board = createEmptyBoard(3);
      expect(parseAIMove('0', board3x3, 3)).toBe(0);
      expect(parseAIMove('4', board3x3, 3)).toBe(4);
      expect(parseAIMove('8', board3x3, 3)).toBe(8);
      
      const board4x4: Board = createEmptyBoard(4);
      expect(parseAIMove('0', board4x4, 4)).toBe(0);
      expect(parseAIMove('15', board4x4, 4)).toBe(15);
      expect(parseAIMove(' 7 ', board4x4, 4)).toBe(7); // With whitespace
    });

    test('rejects invalid AI responses for different board sizes', () => {
      const board3x3: Board = createEmptyBoard(3);
      expect(parseAIMove('9', board3x3, 3)).toBe(-1); // Out of range for 3x3
      expect(parseAIMove('1.5', board3x3, 3)).toBe(-1); // Float
      
      const board4x4: Board = createEmptyBoard(4);
      expect(parseAIMove('16', board4x4, 4)).toBe(-1); // Out of range for 4x4
      expect(parseAIMove('-1', board4x4, 4)).toBe(-1); // Negative
    });

    test('rejects moves to occupied positions', () => {
      const board3x3: Board = createEmptyBoard(3);
      board3x3[0] = 'X';
      expect(parseAIMove('0', board3x3, 3)).toBe(-1); // Position 0 is occupied
      expect(parseAIMove('1', board3x3, 3)).toBe(1); // Position 1 is free
    });
  });

  describe('getBoardString', () => {
    test('converts board to string representation', () => {
      const board: Board = ['X', 'O', null, 'X', null, 'O', null, null, 'X'];
      expect(getBoardString(board)).toBe('X, O, null, X, null, O, null, null, X');
    });

    test('handles empty board', () => {
      const board3x3: Board = createEmptyBoard(3);
      expect(getBoardString(board3x3)).toBe('null, null, null, null, null, null, null, null, null');
      
      const board4x4: Board = createEmptyBoard(4);
      expect(getBoardString(board4x4)).toBe('null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null');
    });

    test('handles full board', () => {
      const board: Board = ['X', 'O', 'X', 'O', 'X', 'O', 'X', 'O', 'X'];
      expect(getBoardString(board)).toBe('X, O, X, O, X, O, X, O, X');
    });

    test('handles null board gracefully', () => {
      expect(getBoardString(null as any)).toBe('');
      expect(getBoardString(undefined as any)).toBe('');
    });
  });
});
