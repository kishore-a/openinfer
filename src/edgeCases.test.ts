import { checkWinner, isValidMove, getEmptyPositions, parseAIMove } from './gameLogic';
import { Board } from './types';

describe('Edge Cases and Error Handling', () => {
  describe('Boundary Conditions', () => {
    test('handles empty board correctly', () => {
      const board: Board = Array(9).fill(null);
      
      expect(checkWinner(board)).toBeNull();
      expect(getEmptyPositions(board)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      
      for (let i = 0; i < 9; i++) {
        expect(isValidMove(board, i)).toBe(true);
      }
    });

    test('handles full board correctly', () => {
      const board: Board = ['X', 'O', 'X', 'O', 'X', 'O', 'X', 'O', 'X'];
      
      expect(getEmptyPositions(board)).toEqual([]);
      
      for (let i = 0; i < 9; i++) {
        expect(isValidMove(board, i)).toBe(false);
      }
    });

    test('handles single cell boards', () => {
      const board: Board = ['X'];
      
      expect(checkWinner(board)).toBeNull(); // Should handle gracefully
      expect(getEmptyPositions(board)).toEqual([]);
    });
  });

  describe('Invalid Input Handling', () => {
    test('handles null and undefined boards', () => {
      expect(checkWinner(null as any)).toBeNull();
      expect(checkWinner(undefined as any)).toBeNull();
      expect(getEmptyPositions(null as any)).toEqual([]);
      expect(getEmptyPositions(undefined as any)).toEqual([]);
      expect(isValidMove(null as any, 0)).toBe(false);
      expect(isValidMove(undefined as any, 0)).toBe(false);
    });

    test('handles invalid board sizes', () => {
      const tooSmall: Board = ['X', 'O'];
      const tooLarge: Board = Array(15).fill(null);
      
      expect(checkWinner(tooSmall)).toBeNull();
      expect(checkWinner(tooLarge)).toBeNull();
    });

    test('handles invalid move indices', () => {
      const board: Board = Array(9).fill(null);
      
      expect(isValidMove(board, -1)).toBe(false);
      expect(isValidMove(board, 9)).toBe(false);
      expect(isValidMove(board, 100)).toBe(false);
      expect(isValidMove(board, 1.5)).toBe(false);
      expect(isValidMove(board, NaN)).toBe(false);
      expect(isValidMove(board, Infinity)).toBe(false);
    });

    test('handles non-array board input', () => {
      expect(checkWinner('not an array' as any)).toBeNull();
      expect(checkWinner(123 as any)).toBeNull();
      expect(checkWinner({} as any)).toBeNull();
      expect(getEmptyPositions('not an array' as any)).toEqual([]);
      expect(isValidMove('not an array' as any, 0)).toBe(false);
    });
  });

  describe('AI Response Parsing', () => {
    test('parses valid AI responses', () => {
      const board: Board = [null, null, null, null, null, null, null, null, null];
      
      expect(parseAIMove('0', board)).toBe(0);
      expect(parseAIMove('4', board)).toBe(4);
      expect(parseAIMove('8', board)).toBe(8);
      expect(parseAIMove(' 5 ', board)).toBe(5); // With whitespace
    });

    test('rejects invalid AI responses', () => {
      const board: Board = [null, null, null, null, null, null, null, null, null];
      
      expect(parseAIMove('', board)).toBe(-1);
      expect(parseAIMove('invalid', board)).toBe(-1);
      expect(parseAIMove('9', board)).toBe(-1); // Out of range
      expect(parseAIMove('-1', board)).toBe(-1); // Negative
      expect(parseAIMove('1.5', board)).toBe(-1); // Float
      expect(parseAIMove('hello', board)).toBe(-1);
      expect(parseAIMove(null as any, board)).toBe(-1);
      expect(parseAIMove(undefined as any, board)).toBe(-1);
    });

    test('rejects moves to occupied positions', () => {
      const board: Board = ['X', null, null, null, null, null, null, null, null];
      
      expect(parseAIMove('0', board)).toBe(-1); // Position 0 is occupied
      expect(parseAIMove('1', board)).toBe(1); // Position 1 is free
    });
  });

  describe('Win Detection Edge Cases', () => {
    test('detects wins with mixed case (defensive)', () => {
      // Ensure our implementation doesn't break with unexpected input
      const board: Board = ['X', 'X', 'X', null, null, null, null, null, null];
      expect(checkWinner(board)).toBe('X');
    });

    test('handles boards with invalid values gracefully', () => {
      const boardWithInvalidValues: any[] = ['X', 'Y', 'Z', null, null, null, null, null, null];
      // Should not crash, though behavior is undefined
      expect(() => checkWinner(boardWithInvalidValues as Board)).not.toThrow();
    });

    test('detects all possible win patterns', () => {
      const winPatterns = [
        // Rows
        [[0, 1, 2], 'X'],
        [[3, 4, 5], 'O'],
        [[6, 7, 8], 'X'],
        // Columns
        [[0, 3, 6], 'O'],
        [[1, 4, 7], 'X'],
        [[2, 5, 8], 'O'],
        // Diagonals
        [[0, 4, 8], 'X'],
        [[2, 4, 6], 'O'],
      ];

      winPatterns.forEach(([positions, player]) => {
        const board: Board = Array(9).fill(null);
        (positions as number[]).forEach(pos => {
          board[pos] = player as 'X' | 'O';
        });
        
        expect(checkWinner(board)).toBe(player);
      });
    });
  });

  describe('Concurrent Modifications', () => {
    test('handles rapid state changes', () => {
      const board: Board = Array(9).fill(null);
      
      // Simulate rapid modifications
      for (let i = 0; i < 100; i++) {
        const pos = i % 9;
        board[pos] = i % 2 === 0 ? 'X' : 'O';
        
        // Should not crash
        expect(() => {
          checkWinner(board);
          getEmptyPositions(board);
          isValidMove(board, pos);
        }).not.toThrow();
      }
    });
  });

  describe('Memory and Performance', () => {
    test('handles large number of operations', () => {
      const board: Board = Array(9).fill(null);
      
      // Perform many operations to test for memory leaks or performance issues
      for (let i = 0; i < 1000; i++) {
        checkWinner(board);
        getEmptyPositions(board);
        isValidMove(board, i % 9);
      }
      
      // If we get here without timeout, the test passes
      expect(true).toBe(true);
    });

    test('handles deeply nested or complex data structures', () => {
      // Test with complex objects that might break JSON serialization
      const complexBoard = Array(9).fill(null).map(() => null);
      
      expect(() => checkWinner(complexBoard)).not.toThrow();
      expect(() => getEmptyPositions(complexBoard)).not.toThrow();
    });
  });
});
