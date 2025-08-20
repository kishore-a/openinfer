import { Board, AIResponse, OllamaError, AIDifficulty } from './types';
import { getBoardString, parseAIMove, getRandomMove } from './gameLogic';
import { AIStrategyFactory } from './aiStrategies';
import { huggingFaceService } from './huggingFaceService';

/**
 * Get the appropriate API URL based on environment
 */
const getApiUrl = (): string => {
  // Check for environment variable first
  const envUrl = process.env.REACT_APP_LLM_API_URL;
  if (envUrl) {
    console.log('Using LLM API URL from environment:', envUrl);
    return envUrl;
  }
  
  // Check if we're in production (deployed to Amplify)
  if (process.env.NODE_ENV === 'production') {
    // Default production URL - replace with your actual EC2 domain
    const productionUrl = envUrl || 'https://openinfer.click';
    console.log('Using production LLM API URL:', productionUrl);
    return productionUrl;
  }
  
  // Development fallback
  console.log('Using local development LLM API URL');
  return 'http://localhost:11434';
};

export class OllamaService {
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly timeout: number;

  constructor(
    baseUrl: string = 'http://localhost:11434',
    model: string = 'qwen3:8b',
    timeout: number = 120000  // Increased to 2 minutes
  ) {
    this.baseUrl = baseUrl;
    this.model = model;
    this.timeout = timeout;
  }

  /**
   * Get AI move from Ollama
   * @param board - Current board state
   * @param boardSize - Size of the board (N for NxN)
   * @returns Promise<number> - Move index or -1 if failed
   */
  async getAIMove(board: Board, boardSize: number = 3): Promise<number> {
    if (!board || !Array.isArray(board) || board.length !== boardSize * boardSize) {
      console.error('Invalid board provided to AI service');
      return -1;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          prompt: this.generatePrompt(board, boardSize),
          stream: false,
        }),
        signal: controller.signal,
        mode: 'cors', // Enable CORS for cross-origin requests
        credentials: 'omit', // Don't send cookies
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const error: OllamaError = new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        error.status = response.status;
        throw error;
      }

      const data: AIResponse = await response.json();
      
      if (!data || !data.response) {
        throw new Error('Invalid response format from Ollama');
      }

      const move = parseAIMove(data.response, board, boardSize);
      
      if (move === -1) {
        console.warn('AI returned invalid move:', data.response);
      }
      
      return move;

    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          console.error('AI request timed out');
        } else {
          console.error('Error calling Ollama API:', error.message);
        }
      } else {
        console.error('Unknown error calling Ollama API:', error);
      }
      return -1;
    }
  }

  /**
   * Generate prompt for AI
   * @param board - Current board state
   * @param boardSize - Size of the board (N for NxN)
   * @returns Formatted prompt string
   */
  private generatePrompt(board: Board, boardSize: number): string {
    const boardString = getBoardString(board);
    const gridVisualization = this.generateGridVisualization(boardSize);
    const maxPosition = boardSize * boardSize - 1;
    const centerPosition = boardSize % 2 === 1 ? Math.floor(boardSize * boardSize / 2) : null;
    
    return `You are playing Tic Tac Toe on a ${boardSize}x${boardSize} board as player O. The current board state is represented as an array where each position corresponds to the grid:

${gridVisualization}

Current board: [${boardString}]

You are O, human is X. Choose your next move by responding with ONLY the number (0-${maxPosition}) of an empty position. Choose strategically to win or block the human from winning.

Rules:
- Respond with only a number (0-${maxPosition})
- Choose an empty position (marked as 'null')
- Try to win if possible by getting ${boardSize} in a row/column/diagonal
- Block the human from winning if they have ${boardSize - 1} in a row
${centerPosition !== null ? `- Take the center (${centerPosition}) if available and it's a good strategic move` : ''}
- Consider both offensive and defensive moves

Your move:`;
  }

  /**
   * Generate grid visualization for the prompt
   * @param boardSize - Size of the board
   * @returns String representation of the grid with position numbers
   */
  private generateGridVisualization(boardSize: number): string {
    const lines: string[] = [];
    
    for (let row = 0; row < boardSize; row++) {
      const rowNumbers: string[] = [];
      for (let col = 0; col < boardSize; col++) {
        const position = row * boardSize + col;
        rowNumbers.push(position.toString().padStart(2, ' '));
      }
      lines.push(rowNumbers.join(' | '));
      
      if (row < boardSize - 1) {
        lines.push('-'.repeat(rowNumbers.join(' | ').length));
      }
    }
    
    return lines.join('\n');
  }

  /**
   * Test connection to Ollama
   * @returns Promise<boolean> - True if connection successful
   */
  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        mode: 'cors',
        credentials: 'omit',
      });
      
      return response.ok;
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }

  /**
   * Check if model is available
   * @returns Promise<boolean> - True if model is available
   */
  async isModelAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) return false;
      
      const data = await response.json();
      return data.models?.some((model: any) => 
        model.name === this.model || model.name.startsWith(this.model)
      ) ?? false;
    } catch {
      return false;
    }
  }
}

// Default service instance with environment-based URL
const defaultOllamaService = new OllamaService(getApiUrl());

/**
 * Make AI move based on difficulty level
 * @param board - Current board state
 * @param boardSize - Size of the board (N for NxN)
 * @param difficulty - AI difficulty level
 * @param useOllama - Whether to use Ollama for hard difficulty
 * @returns Promise<number> - Move index or -1 if no moves available
 */
export async function makeAIMove(
  board: Board, 
  boardSize: number = 3, 
  difficulty: AIDifficulty = 'medium',
  useOllama: boolean = true
): Promise<number> {
  if (!board || !Array.isArray(board) || board.length !== boardSize * boardSize) {
    console.error('Invalid board provided to makeAIMove');
    return -1;
  }

  // For hard difficulty, try Hugging Face first if available
  if (difficulty === 'hard') {
    const hfMove = await huggingFaceService.getAIMove(board, boardSize);
    if (hfMove !== -1) {
      console.log(`AI (Hugging Face + ${difficulty}) chose position:`, hfMove);
      return hfMove;
    }
    console.log('Hugging Face unavailable, trying Ollama...');
  }

  // Try Ollama if available and enabled
  if (difficulty === 'hard' && useOllama) {
    const ollamaMove = await defaultOllamaService.getAIMove(board, boardSize);
    if (ollamaMove !== -1) {
      console.log(`AI (Ollama + ${difficulty}) chose position:`, ollamaMove);
      return ollamaMove;
    }
    console.log('Ollama unavailable, falling back to local Hard AI');
  }

  // Use local strategy based on difficulty
  try {
    const strategy = AIStrategyFactory.getStrategy(difficulty);
    const strategicMove = await strategy.makeMove(board, boardSize);
    
    if (strategicMove !== -1) {
      console.log(`AI (${difficulty}) chose position:`, strategicMove);
      return strategicMove;
    }
  } catch (error) {
    console.error(`Error with ${difficulty} AI strategy:`, error);
  }

  // Final fallback to random move
  const randomMove = getRandomMove(board);
  
  if (randomMove !== -1) {
    console.log(`Using random fallback move:`, randomMove);
  } else {
    console.log('No moves available');
  }
  
  return randomMove;
}

export { defaultOllamaService as ollamaService };
