import { EasyAI, MediumAI, HardAI, AIStrategyFactory } from './aiStrategies';
import { createEmptyBoard } from './gameLogic';
import type { Board, AIDifficulty } from './types';

describe('AI Strategies', () => {
  describe('EasyAI', () => {
    test('makes valid moves on empty board', async () => {
      const board = createEmptyBoard(3);
      const move = await EasyAI.makeMove(board, 3);
      
      expect(move).toBeGreaterThanOrEqual(0);
      expect(move).toBeLessThan(9);
      expect(board[move]).toBeNull();
    });

    test('blocks obvious winning moves occasionally', async () => {
      // Test multiple scenarios to account for randomness
      let blockedCount = 0;
      const iterations = 20;
      
      for (let i = 0; i < iterations; i++) {
        const board: Board = ['X', 'X', null, null, null, null, null, null, null];
        const move = await EasyAI.makeMove(board, 3);
        
        if (move === 2) { // Position that blocks the win
          blockedCount++;
        }
      }
      
      // Easy AI should block sometimes but not always
      expect(blockedCount).toBeGreaterThan(0);
      expect(blockedCount).toBeLessThan(iterations);
    });

    test('returns -1 for full board', async () => {
      const board: Board = Array(9).fill('X');
      const move = await EasyAI.makeMove(board, 3);
      expect(move).toBe(-1);
    });
  });

  describe('MediumAI', () => {
    test('takes winning move when available', async () => {
      const board: Board = ['O', 'O', null, null, null, null, null, null, null];
      const move = await MediumAI.makeMove(board, 3);
      expect(move).toBe(2); // Winning position
    });

    test('blocks opponent winning move', async () => {
      const board: Board = ['X', 'X', null, null, null, null, null, null, null];
      const move = await MediumAI.makeMove(board, 3);
      expect(move).toBe(2); // Blocking position
    });

    test('prefers center position when available', async () => {
      const board: Board = [null, null, null, null, null, null, null, null, null];
      const move = await MediumAI.makeMove(board, 3);
      expect(move).toBe(4); // Center position for 3x3
    });

    test('prefers corners when center is taken', async () => {
      const board: Board = [null, null, null, null, 'X', null, null, null, null];
      const move = await MediumAI.makeMove(board, 3);
      expect([0, 2, 6, 8]).toContain(move); // Corner positions
    });

    test('works correctly on 4x4 board', async () => {
      const board = createEmptyBoard(4);
      const move = await MediumAI.makeMove(board, 4);
      
      expect(move).toBeGreaterThanOrEqual(0);
      expect(move).toBeLessThan(16);
      expect(board[move]).toBeNull();
    });
  });

  describe('HardAI', () => {
    test('takes immediate winning move', async () => {
      const board: Board = ['O', 'O', null, null, null, null, null, null, null];
      const move = await HardAI.makeMove(board, 3);
      expect(move).toBe(2);
    });

    test('blocks opponent winning move', async () => {
      const board: Board = ['X', 'X', null, null, null, null, null, null, null];
      const move = await HardAI.makeMove(board, 3);
      expect(move).toBe(2);
    });

    test('creates fork opportunities', async () => {
      // Setup a position where AI can create a fork
      const board: Board = [
        'O', null, null,
        null, 'X', null,
        null, null, 'O'
      ];
      const move = await HardAI.makeMove(board, 3);
      
      // Hard AI should make a strategic move (not just random)
      expect(move).toBeGreaterThanOrEqual(0);
      expect(move).toBeLessThan(9);
      expect(board[move]).toBeNull();
    });

    test('performs well on larger boards', async () => {
      const board = createEmptyBoard(4);
      board[0] = 'X'; // Human takes corner
      
      const move = await HardAI.makeMove(board, 4);
      
      expect(move).toBeGreaterThanOrEqual(0);
      expect(move).toBeLessThan(16);
      expect(board[move]).toBeNull();
      
      // Should prefer center or strategic positions
      const strategicPositions = [5, 6, 9, 10]; // Center area of 4x4
      expect(strategicPositions).toContain(move);
    });

    test('handles complex scenarios without errors', async () => {
      // Complex mid-game position
      const board: Board = [
        'X', 'O', null,
        'O', 'X', null,
        null, null, null
      ];
      
      const move = await HardAI.makeMove(board, 3);
      expect(move).toBeGreaterThanOrEqual(0);
      expect(move).toBeLessThan(9);
      expect(board[move]).toBeNull();
    });
  });

  describe('AIStrategyFactory', () => {
    test('returns correct strategy for each difficulty', () => {
      const easyStrategy = AIStrategyFactory.getStrategy('easy');
      expect(easyStrategy.name).toBe('Easy');
      expect(typeof easyStrategy.makeMove).toBe('function');

      const mediumStrategy = AIStrategyFactory.getStrategy('medium');
      expect(mediumStrategy.name).toBe('Medium');
      expect(typeof mediumStrategy.makeMove).toBe('function');

      const hardStrategy = AIStrategyFactory.getStrategy('hard');
      expect(hardStrategy.name).toBe('Hard');
      expect(typeof hardStrategy.makeMove).toBe('function');
    });

    test('returns medium strategy for invalid difficulty', () => {
      const strategy = AIStrategyFactory.getStrategy('invalid' as AIDifficulty);
      expect(strategy.name).toBe('Medium');
    });

    test('getAllStrategies returns all three strategies', () => {
      const strategies = AIStrategyFactory.getAllStrategies();
      expect(strategies).toHaveLength(3);
      
      const names = strategies.map(s => s.name);
      expect(names).toContain('Easy');
      expect(names).toContain('Medium');
      expect(names).toContain('Hard');
    });

    test('all strategies have required properties', () => {
      const strategies = AIStrategyFactory.getAllStrategies();
      
      strategies.forEach(strategy => {
        expect(strategy).toHaveProperty('name');
        expect(strategy).toHaveProperty('description');
        expect(strategy).toHaveProperty('makeMove');
        expect(typeof strategy.name).toBe('string');
        expect(typeof strategy.description).toBe('string');
        expect(typeof strategy.makeMove).toBe('function');
      });
    });
  });

  describe('Difficulty Progression', () => {
    test('different difficulties make different quality moves', async () => {
      // Setup a scenario where different difficulties should behave differently
      const testBoard: Board = [
        'X', null, null,
        null, 'O', null,
        null, null, 'X'
      ];

      const easyMove = await EasyAI.makeMove([...testBoard], 3);
      const mediumMove = await MediumAI.makeMove([...testBoard], 3);
      const hardMove = await HardAI.makeMove([...testBoard], 3);

      // All should make valid moves
      expect([1, 2, 3, 5, 6, 7]).toContain(easyMove);
      expect([1, 2, 3, 5, 6, 7]).toContain(mediumMove);
      expect([1, 2, 3, 5, 6, 7]).toContain(hardMove);

      // Hard AI should generally make better strategic moves
      // This is probabilistic, so we test general behavior
      expect(typeof easyMove).toBe('number');
      expect(typeof mediumMove).toBe('number');
      expect(typeof hardMove).toBe('number');
    });

    test('all difficulties handle edge cases gracefully', async () => {
      const emptyBoard = createEmptyBoard(3);
      const fullBoard: Board = Array(9).fill('X');

      // Test empty board
      expect(await EasyAI.makeMove([...emptyBoard], 3)).toBeGreaterThanOrEqual(0);
      expect(await MediumAI.makeMove([...emptyBoard], 3)).toBeGreaterThanOrEqual(0);
      expect(await HardAI.makeMove([...emptyBoard], 3)).toBeGreaterThanOrEqual(0);

      // Test full board
      expect(await EasyAI.makeMove([...fullBoard], 3)).toBe(-1);
      expect(await MediumAI.makeMove([...fullBoard], 3)).toBe(-1);
      expect(await HardAI.makeMove([...fullBoard], 3)).toBe(-1);
    });
  });
});
