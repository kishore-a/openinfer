import { Board } from './types';
import { getBoardString, parseAIMove } from './gameLogic';

export interface HuggingFaceResponse {
  generated_text: string;
}

export class HuggingFaceService {
  private readonly apiUrl: string;
  private readonly model: string;
  private readonly apiToken: string;
  private readonly timeout: number;

  constructor(
    model: string = 'Qwen/Qwen2.5-7B-Instruct',
    apiToken: string = '',
    timeout: number = 120000
  ) {
    this.model = model;
    this.apiToken = apiToken;
    this.apiUrl = `https://api-inference.huggingface.co/models/${model}`;
    this.timeout = timeout;
  }

  /**
   * Get AI move from Hugging Face
   */
  async getAIMove(board: Board, boardSize: number = 3): Promise<number> {
    if (!board || !Array.isArray(board) || board.length !== boardSize * boardSize) {
      console.error('Invalid board provided to Hugging Face service');
      return -1;
    }

    if (!this.apiToken) {
      console.error('Hugging Face API token not provided');
      return -1;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const prompt = this.generatePrompt(board, boardSize);

      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            max_new_tokens: 10,
            temperature: 0.1,
            do_sample: false,
            return_full_text: false
          }
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Hugging Face API error: ${response.status} ${response.statusText}`);
      }

      const data: HuggingFaceResponse[] = await response.json();
      
      if (!data || !data[0] || !data[0].generated_text) {
        throw new Error('Invalid response format from Hugging Face');
      }

      const move = parseAIMove(data[0].generated_text, board, boardSize);
      
      if (move === -1) {
        console.warn('AI returned invalid move:', data[0].generated_text);
      }
      
      return move;

    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          console.error('Hugging Face request timed out');
        } else {
          console.error('Error calling Hugging Face API:', error.message);
        }
      } else {
        console.error('Unknown error calling Hugging Face API:', error);
      }
      return -1;
    }
  }

  /**
   * Generate prompt for AI
   */
  private generatePrompt(board: Board, boardSize: number): string {
    const boardString = getBoardString(board);
    const gridVisualization = this.generateGridVisualization(boardSize);
    const maxPosition = boardSize * boardSize - 1;
    
    return `You are playing Tic Tac Toe on a ${boardSize}x${boardSize} board as player O. The current board state is represented as an array where each position corresponds to the grid:

${gridVisualization}

Current board: [${boardString}]

You are O, human is X. Choose your next move by responding with ONLY the number (0-${maxPosition}) of an empty position. Choose strategically to win or block the human from winning.

Rules:
- Respond with only a number (0-${maxPosition})
- Choose an empty position (marked as 'null')
- Try to win if possible by getting ${boardSize} in a row/column/diagonal
- Block the human from winning if they have ${boardSize - 1} in a row
- Consider both offensive and defensive moves

Your move:`;
  }

  /**
   * Generate grid visualization for the prompt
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
   * Test connection to Hugging Face
   */
  async testConnection(): Promise<boolean> {
    if (!this.apiToken) return false;
    
    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: 'Hello',
          parameters: {
            max_new_tokens: 5,
            temperature: 0.1,
            do_sample: false,
            return_full_text: false
          }
        }),
      });
      
      return response.ok;
    } catch (error) {
      console.error('Hugging Face connection test failed:', error);
      return false;
    }
  }
}

// Default service instance
const defaultHuggingFaceService = new HuggingFaceService(
  process.env.REACT_APP_HF_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
  process.env.REACT_APP_HF_TOKEN || ''
);

export { defaultHuggingFaceService as huggingFaceService };
