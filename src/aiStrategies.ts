import { Board, Player, AIDifficulty } from './types';
import { 
  getEmptyPositions, 
  checkWinner, 
  generateWinPatterns, 
  indexToRowCol, 
  rowColToIndex 
} from './gameLogic';

/**
 * Easy AI: Makes random moves with occasional mistakes
 */
export class EasyAI {
  static async makeMove(board: Board, boardSize: number): Promise<number> {
    const emptyPositions = getEmptyPositions(board);
    
    if (emptyPositions.length === 0) return -1;
    
    // 30% chance to make a somewhat strategic move, 70% random
    if (Math.random() < 0.3) {
      // Try to block obvious wins (only check center and corners)
      const strategicMove = EasyAI.findBasicBlock(board, boardSize);
      if (strategicMove !== -1) return strategicMove;
    }
    
    // Otherwise make a random move
    return emptyPositions[Math.floor(Math.random() * emptyPositions.length)];
  }
  
  private static findBasicBlock(board: Board, boardSize: number): number {
    const emptyPositions = getEmptyPositions(board);
    const winPatterns = generateWinPatterns(boardSize);
    
    // Only check for immediate wins to block (very basic)
    for (const pattern of winPatterns) {
      let xCount = 0;
      let emptyCount = 0;
      let emptyPos = -1;
      
      for (const pos of pattern) {
        if (board[pos] === 'X') xCount++;
        else if (board[pos] === null) {
          emptyCount++;
          emptyPos = pos;
        }
      }
      
      // Block if human has N-1 in a row
      if (xCount === boardSize - 1 && emptyCount === 1) {
        return emptyPos;
      }
    }
    
    return -1;
  }
}

/**
 * Medium AI: Uses minimax with limited depth and some strategy
 */
export class MediumAI {
  static async makeMove(board: Board, boardSize: number): Promise<number> {
    // First check for immediate win
    const winMove = MediumAI.findWinningMove(board, boardSize, 'O');
    if (winMove !== -1) return winMove;
    
    // Then check for blocks
    const blockMove = MediumAI.findWinningMove(board, boardSize, 'X');
    if (blockMove !== -1) return blockMove;
    
    // Look for strategic positions
    const strategicMove = MediumAI.findStrategicMove(board, boardSize);
    if (strategicMove !== -1) return strategicMove;
    
    // Use minimax with limited depth
    const minimaxMove = MediumAI.minimax(board, boardSize, 2, false, -Infinity, Infinity);
    if (minimaxMove.position !== -1) return minimaxMove.position;
    
    // Fallback to random
    const emptyPositions = getEmptyPositions(board);
    if (emptyPositions.length === 0) return -1;
    return emptyPositions[Math.floor(Math.random() * emptyPositions.length)];
  }
  
  private static findWinningMove(board: Board, boardSize: number, player: Player): number {
    const emptyPositions = getEmptyPositions(board);
    
    for (const pos of emptyPositions) {
      const testBoard = [...board];
      testBoard[pos] = player;
      
      if (checkWinner(testBoard, boardSize) === player) {
        return pos;
      }
    }
    
    return -1;
  }
  
  private static findStrategicMove(board: Board, boardSize: number): number {
    const emptyPositions = getEmptyPositions(board);
    
    // Prefer center positions
    const center = Math.floor(boardSize / 2);
    const centerIndex = rowColToIndex(center, center, boardSize);
    if (emptyPositions.includes(centerIndex)) {
      return centerIndex;
    }
    
    // Prefer corners
    const corners = [
      0, // top-left
      boardSize - 1, // top-right
      (boardSize - 1) * boardSize, // bottom-left
      boardSize * boardSize - 1 // bottom-right
    ];
    
    for (const corner of corners) {
      if (emptyPositions.includes(corner)) {
        return corner;
      }
    }
    
    return -1;
  }
  
  private static minimax(
    board: Board, 
    boardSize: number, 
    depth: number, 
    isMaximizing: boolean, 
    alpha: number, 
    beta: number
  ): { position: number; score: number } {
    const winner = checkWinner(board, boardSize);
    
    if (winner === 'O') return { position: -1, score: 10 - depth };
    if (winner === 'X') return { position: -1, score: depth - 10 };
    if (winner === 'draw' || depth === 0) return { position: -1, score: 0 };
    
    const emptyPositions = getEmptyPositions(board);
    
    if (isMaximizing) {
      let maxScore = -Infinity;
      let bestMove = -1;
      
      for (const pos of emptyPositions) {
        const testBoard = [...board];
        testBoard[pos] = 'O';
        
        const result = MediumAI.minimax(testBoard, boardSize, depth - 1, false, alpha, beta);
        
        if (result.score > maxScore) {
          maxScore = result.score;
          bestMove = pos;
        }
        
        alpha = Math.max(alpha, result.score);
        if (beta <= alpha) break; // Alpha-beta pruning
      }
      
      return { position: bestMove, score: maxScore };
    } else {
      let minScore = Infinity;
      let bestMove = -1;
      
      for (const pos of emptyPositions) {
        const testBoard = [...board];
        testBoard[pos] = 'X';
        
        const result = MediumAI.minimax(testBoard, boardSize, depth - 1, true, alpha, beta);
        
        if (result.score < minScore) {
          minScore = result.score;
          bestMove = pos;
        }
        
        beta = Math.min(beta, result.score);
        if (beta <= alpha) break; // Alpha-beta pruning
      }
      
      return { position: bestMove, score: minScore };
    }
  }
}

/**
 * Hard AI: Advanced minimax with deeper analysis and strategic planning
 */
export class HardAI {
  static async makeMove(board: Board, boardSize: number): Promise<number> {
    // Check for immediate win
    const winMove = HardAI.findWinningMove(board, boardSize, 'O');
    if (winMove !== -1) return winMove;
    
    // Check for critical blocks
    const blockMove = HardAI.findWinningMove(board, boardSize, 'X');
    if (blockMove !== -1) return blockMove;
    
    // Look for fork opportunities (create multiple win threats)
    const forkMove = HardAI.findForkMove(board, boardSize, 'O');
    if (forkMove !== -1) return forkMove;
    
    // Block opponent forks
    const blockForkMove = HardAI.findForkMove(board, boardSize, 'X');
    if (blockForkMove !== -1) return blockForkMove;
    
    // Use deeper minimax for complex analysis
    const depth = boardSize <= 3 ? 6 : Math.max(3, 8 - boardSize);
    const minimaxMove = HardAI.minimax(board, boardSize, depth, true, -Infinity, Infinity);
    if (minimaxMove.position !== -1) return minimaxMove.position;
    
    // Advanced strategic positioning
    const strategicMove = HardAI.findAdvancedStrategicMove(board, boardSize);
    if (strategicMove !== -1) return strategicMove;
    
    // Fallback to random
    const emptyPositions = getEmptyPositions(board);
    if (emptyPositions.length === 0) return -1;
    return emptyPositions[Math.floor(Math.random() * emptyPositions.length)];
  }
  
  private static findWinningMove(board: Board, boardSize: number, player: Player): number {
    const emptyPositions = getEmptyPositions(board);
    
    for (const pos of emptyPositions) {
      const testBoard = [...board];
      testBoard[pos] = player;
      
      if (checkWinner(testBoard, boardSize) === player) {
        return pos;
      }
    }
    
    return -1;
  }
  
  private static findForkMove(board: Board, boardSize: number, player: Player): number {
    const emptyPositions = getEmptyPositions(board);
    
    for (const pos of emptyPositions) {
      const testBoard = [...board];
      testBoard[pos] = player;
      
      // Count how many ways this move creates to win
      let winOpportunities = 0;
      const winPatterns = generateWinPatterns(boardSize);
      
      for (const pattern of winPatterns) {
        let playerCount = 0;
        let emptyCount = 0;
        
        for (const patternPos of pattern) {
          if (testBoard[patternPos] === player) playerCount++;
          else if (testBoard[patternPos] === null) emptyCount++;
        }
        
        // This pattern could lead to a win
        if (playerCount === boardSize - 1 && emptyCount === 1) {
          winOpportunities++;
        }
      }
      
      // Fork: creates 2 or more win opportunities
      if (winOpportunities >= 2) {
        return pos;
      }
    }
    
    return -1;
  }
  
  private static findAdvancedStrategicMove(board: Board, boardSize: number): number {
    const emptyPositions = getEmptyPositions(board);
    const scores = new Map<number, number>();
    
    // Score each position based on multiple factors
    for (const pos of emptyPositions) {
      let score = 0;
      const { row, col } = indexToRowCol(pos, boardSize);
      
      // Center bonus (stronger for odd board sizes)
      const center = Math.floor(boardSize / 2);
      const distanceFromCenter = Math.abs(row - center) + Math.abs(col - center);
      score += (boardSize - distanceFromCenter) * 2;
      
      // Corner bonus
      if ((row === 0 || row === boardSize - 1) && (col === 0 || col === boardSize - 1)) {
        score += 5;
      }
      
      // Edge penalty (except corners)
      if ((row === 0 || row === boardSize - 1 || col === 0 || col === boardSize - 1) && 
          !((row === 0 || row === boardSize - 1) && (col === 0 || col === boardSize - 1))) {
        score -= 2;
      }
      
      // Pattern potential scoring
      const patterns = generateWinPatterns(boardSize);
      for (const pattern of patterns) {
        if (pattern.includes(pos)) {
          let myCount = 0;
          let opponentCount = 0;
          let emptyCount = 0;
          
          for (const patternPos of pattern) {
            if (board[patternPos] === 'O') myCount++;
            else if (board[patternPos] === 'X') opponentCount++;
            else emptyCount++;
          }
          
          // Only score if pattern isn't blocked
          if (opponentCount === 0) {
            score += myCount * 3; // Bonus for extending our patterns
          }
          if (myCount === 0) {
            score -= opponentCount * 2; // Penalty for opponent patterns
          }
        }
      }
      
      scores.set(pos, score);
    }
    
    // Return position with highest score
    let bestPos = -1;
    let bestScore = -Infinity;
    
    scores.forEach((score, pos) => {
      if (score > bestScore) {
        bestScore = score;
        bestPos = pos;
      }
    });
    
    return bestPos;
  }
  
  private static minimax(
    board: Board, 
    boardSize: number, 
    depth: number, 
    isMaximizing: boolean, 
    alpha: number, 
    beta: number
  ): { position: number; score: number } {
    const winner = checkWinner(board, boardSize);
    
    if (winner === 'O') return { position: -1, score: 100 - depth };
    if (winner === 'X') return { position: -1, score: depth - 100 };
    if (winner === 'draw' || depth === 0) {
      // Use heuristic evaluation for non-terminal positions
      const heuristic = HardAI.evaluatePosition(board, boardSize);
      return { position: -1, score: heuristic };
    }
    
    const emptyPositions = getEmptyPositions(board);
    
    if (isMaximizing) {
      let maxScore = -Infinity;
      let bestMove = -1;
      
      for (const pos of emptyPositions) {
        const testBoard = [...board];
        testBoard[pos] = 'O';
        
        const result = HardAI.minimax(testBoard, boardSize, depth - 1, false, alpha, beta);
        
        if (result.score > maxScore) {
          maxScore = result.score;
          bestMove = pos;
        }
        
        alpha = Math.max(alpha, result.score);
        if (beta <= alpha) break;
      }
      
      return { position: bestMove, score: maxScore };
    } else {
      let minScore = Infinity;
      let bestMove = -1;
      
      for (const pos of emptyPositions) {
        const testBoard = [...board];
        testBoard[pos] = 'X';
        
        const result = HardAI.minimax(testBoard, boardSize, depth - 1, true, alpha, beta);
        
        if (result.score < minScore) {
          minScore = result.score;
          bestMove = pos;
        }
        
        beta = Math.min(beta, result.score);
        if (beta <= alpha) break;
      }
      
      return { position: bestMove, score: minScore };
    }
  }
  
  private static evaluatePosition(board: Board, boardSize: number): number {
    let score = 0;
    const patterns = generateWinPatterns(boardSize);
    
    for (const pattern of patterns) {
      let oCount = 0;
      let xCount = 0;
      let emptyCount = 0;
      
      for (const pos of pattern) {
        if (board[pos] === 'O') oCount++;
        else if (board[pos] === 'X') xCount++;
        else emptyCount++;
      }
      
      // Score based on pattern potential
      if (xCount === 0) {
        score += Math.pow(10, oCount);
      }
      if (oCount === 0) {
        score -= Math.pow(10, xCount);
      }
    }
    
    return score;
  }
}

/**
 * AI Strategy factory
 */
export class AIStrategyFactory {
  static getStrategy(difficulty: AIDifficulty): { name: string; description: string; makeMove: (board: Board, boardSize: number) => Promise<number> } {
    switch (difficulty) {
      case 'easy':
        return {
          name: 'Easy',
          description: 'Makes random moves with occasional basic strategy',
          makeMove: EasyAI.makeMove
        };
      case 'medium':
        return {
          name: 'Medium',
          description: 'Uses strategic thinking and limited lookahead',
          makeMove: MediumAI.makeMove
        };
      case 'hard':
        return {
          name: 'Hard',
          description: 'Advanced strategy with deep analysis and forks',
          makeMove: HardAI.makeMove
        };
      default:
        return AIStrategyFactory.getStrategy('medium');
    }
  }
  
  static getAllStrategies() {
    return [
      AIStrategyFactory.getStrategy('easy'),
      AIStrategyFactory.getStrategy('medium'),
      AIStrategyFactory.getStrategy('hard')
    ];
  }
}
