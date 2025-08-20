import { makeAIMove, OllamaService } from './aiService';
import { Board } from './types';

// Mock fetch globally
global.fetch = jest.fn();

describe('AI Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetch as jest.Mock).mockClear();
  });

  describe('OllamaService', () => {
    const service = new OllamaService();

    test('makes successful API call for 3x3 board', async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ response: '4' })
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = ['X', null, null, null, null, null, null, null, null];
      const result = await service.getAIMove(board, 3);

      expect(result).toBe(4);
      expect(fetch).toHaveBeenCalledWith('http://localhost:11434/api/generate', expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: expect.stringContaining('"model":"qwen3:8b"'),
      }));
    });

    test('makes successful API call for 4x4 board', async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ response: '15' })
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = Array(16).fill(null);
      board[0] = 'X';
      const result = await service.getAIMove(board, 4);

      expect(result).toBe(15);
      expect(fetch).toHaveBeenCalledWith('http://localhost:11434/api/generate', expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: expect.stringContaining('4x4 board'),
      }));
    });

    test('validates board size', async () => {
      const board3x3: Board = ['X', null, null, null, null, null, null, null, null];
      const result1 = await service.getAIMove(board3x3, 4); // Wrong size
      expect(result1).toBe(-1);

      const board4x4: Board = Array(16).fill(null);
      const result2 = await service.getAIMove(board4x4, 3); // Wrong size
      expect(result2).toBe(-1);
    });

    test('handles network errors gracefully', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const board: Board = ['X', null, null, null, null, null, null, null, null];
      const result = await service.getAIMove(board, 3);

      expect(result).toBe(-1);
    });

    test('handles non-ok responses', async () => {
      const mockResponse = {
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = ['X', null, null, null, null, null, null, null, null];
      const result = await service.getAIMove(board);

      expect(result).toBe(-1);
    });

    test('handles invalid JSON responses', async () => {
      const mockResponse = {
        ok: true,
        json: async () => { throw new Error('Invalid JSON'); }
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = ['X', null, null, null, null, null, null, null, null];
      const result = await service.getAIMove(board);

      expect(result).toBe(-1);
    });

    test('handles empty or malformed AI responses', async () => {
      const testCases = [
        { response: '' },
        { response: 'invalid' },
        { response: '10' }, // out of range
        { response: '-1' }, // negative
        { response: 'abc' },
        {},
        { response: null },
        { response: undefined }
      ];

      for (const testCase of testCases) {
        (fetch as jest.Mock).mockResolvedValueOnce({
          ok: true,
          json: async () => testCase
        });

        const board: Board = ['X', null, null, null, null, null, null, null, null];
        const result = await service.getAIMove(board);

        expect(result).toBe(-1);
      }
    });

    test('validates AI move against occupied positions', async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ response: '0' }) // Position already occupied
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = ['X', null, null, null, null, null, null, null, null];
      const result = await service.getAIMove(board);

      expect(result).toBe(-1);
    });

    test('includes correct prompt with board state for different sizes', async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ response: '1' })
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board3x3: Board = ['X', null, 'O', null, null, null, null, null, null];
      await service.getAIMove(board3x3, 3);

      expect(fetch).toHaveBeenCalledWith('http://localhost:11434/api/generate', expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: expect.stringContaining('X, null, O, null, null, null, null, null, null'),
      }));

      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);
      const board4x4: Board = Array(16).fill(null);
      board4x4[0] = 'X';
      await service.getAIMove(board4x4, 4);

      expect(fetch).toHaveBeenCalledWith('http://localhost:11434/api/generate', expect.objectContaining({
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: expect.stringContaining('4x4 board'),
      }));
    });

    test('uses correct model and stream settings', async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ response: '1' })
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = Array(9).fill(null);
      await service.getAIMove(board);

      const callArgs = (fetch as jest.Mock).mock.calls[0][1];
      const body = JSON.parse(callArgs.body);

      expect(body.model).toBe('qwen3:8b');
      expect(body.stream).toBe(false);
    });
  });

  describe('makeAIMove', () => {
    test('returns AI move when successful for 3x3 board with medium difficulty', async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ response: '4' })
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = ['X', null, null, null, null, null, null, null, null];
      const result = await makeAIMove(board, 3, 'medium');

      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThan(9);
    });

    test('returns AI move when successful for 4x4 board with hard difficulty', async () => {
      const mockResponse = {
        ok: true,
        json: async () => ({ response: '15' })
      };
      (fetch as jest.Mock).mockResolvedValueOnce(mockResponse);

      const board: Board = Array(16).fill(null);
      board[0] = 'X';
      const result = await makeAIMove(board, 4, 'hard', true);

      expect(result).toBe(15);
    });

    test('uses local strategy when Ollama fails', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const board: Board = ['X', null, null, null, null, null, null, null, null];
      const result = await makeAIMove(board, 3, 'medium', true);

      // Should return a valid empty position using local strategy
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(8);
      expect(board[result]).toBeNull();
    });

    test('uses different strategies for different difficulties', async () => {
      const board: Board = ['X', null, null, null, null, null, null, null, null];
      
      // Test easy difficulty (should use local strategy)
      const easyResult = await makeAIMove(board, 3, 'easy', false);
      expect(easyResult).toBeGreaterThanOrEqual(1);
      expect(easyResult).toBeLessThanOrEqual(8);
      
      // Test medium difficulty
      const mediumResult = await makeAIMove(board, 3, 'medium', false);
      expect(mediumResult).toBeGreaterThanOrEqual(1);
      expect(mediumResult).toBeLessThanOrEqual(8);
      
      // Test hard difficulty without Ollama
      const hardResult = await makeAIMove(board, 3, 'hard', false);
      expect(hardResult).toBeGreaterThanOrEqual(1);
      expect(hardResult).toBeLessThanOrEqual(8);
    });

    test('returns -1 when no moves available', async () => {
      const board3x3: Board = ['X', 'O', 'X', 'O', 'X', 'O', 'X', 'O', 'X'];
      const result3x3 = await makeAIMove(board3x3, 3, 'medium');
      expect(result3x3).toBe(-1);

      const board4x4: Board = Array(16).fill('X');
      const result4x4 = await makeAIMove(board4x4, 4, 'hard');
      expect(result4x4).toBe(-1);
    });

    test('handles invalid board input', async () => {
      const result1 = await makeAIMove(null as any, 3, 'medium');
      const result2 = await makeAIMove(undefined as any, 3, 'medium');
      const result3 = await makeAIMove([] as any, 3, 'medium');

      expect(result1).toBe(-1);
      expect(result2).toBe(-1);
      expect(result3).toBe(-1);
    });

    test('validates board size matches expected size', async () => {
      const board3x3: Board = Array(9).fill(null);
      const result1 = await makeAIMove(board3x3, 4, 'medium'); // Wrong size
      expect(result1).toBe(-1);

      const board4x4: Board = Array(16).fill(null);
      const result2 = await makeAIMove(board4x4, 3, 'medium'); // Wrong size
      expect(result2).toBe(-1);
    });
  });
});
