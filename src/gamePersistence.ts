import { GameState, SavedGame } from './types';

const STORAGE_KEY = 'tic-tac-toe-saved-games';
const MAX_SAVED_GAMES = 10;

export class GamePersistenceService {
  /**
   * Save the current game state
   * @param gameState - Current game state
   * @param gameName - Optional name for the saved game
   * @returns Promise<boolean> - True if save was successful
   */
  static async saveGame(gameState: GameState, gameName?: string): Promise<boolean> {
    try {
      const savedGames = this.getSavedGames();
      
      // Create new saved game
      const savedGame: SavedGame = {
        id: this.generateId(),
        timestamp: Date.now(),
        gameState: { ...gameState }, // Deep copy to avoid reference issues
        gameName: gameName || this.generateDefaultName(gameState),
      };

      // Add to beginning of array (most recent first)
      savedGames.unshift(savedGame);

      // Keep only the most recent games
      if (savedGames.length > MAX_SAVED_GAMES) {
        savedGames.splice(MAX_SAVED_GAMES);
      }

      // Save to localStorage
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedGames));
      
      console.log('Game saved successfully:', savedGame.id);
      return true;
    } catch (error) {
      console.error('Error saving game:', error);
      return false;
    }
  }

  /**
   * Load a saved game by ID
   * @param gameId - ID of the saved game
   * @returns Promise<GameState | null> - Game state if found, null otherwise
   */
  static async loadGame(gameId: string): Promise<GameState | null> {
    try {
      const savedGames = this.getSavedGames();
      const savedGame = savedGames.find(game => game.id === gameId);
      
      if (savedGame) {
        console.log('Game loaded successfully:', gameId);
        return savedGame.gameState;
      }
      
      console.warn('Game not found:', gameId);
      return null;
    } catch (error) {
      console.error('Error loading game:', error);
      return null;
    }
  }

  /**
   * Get all saved games
   * @returns SavedGame[] - Array of saved games
   */
  static getSavedGames(): SavedGame[] {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Error reading saved games:', error);
      return [];
    }
  }

  /**
   * Delete a saved game
   * @param gameId - ID of the game to delete
   * @returns Promise<boolean> - True if deletion was successful
   */
  static async deleteGame(gameId: string): Promise<boolean> {
    try {
      const savedGames = this.getSavedGames();
      const filteredGames = savedGames.filter(game => game.id !== gameId);
      
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredGames));
      
      console.log('Game deleted successfully:', gameId);
      return true;
    } catch (error) {
      console.error('Error deleting game:', error);
      return false;
    }
  }

  /**
   * Clear all saved games
   * @returns Promise<boolean> - True if clearing was successful
   */
  static async clearAllGames(): Promise<boolean> {
    try {
      localStorage.removeItem(STORAGE_KEY);
      console.log('All saved games cleared');
      return true;
    } catch (error) {
      console.error('Error clearing saved games:', error);
      return false;
    }
  }

  /**
   * Check if there are any saved games
   * @returns boolean - True if there are saved games
   */
  static hasSavedGames(): boolean {
    return this.getSavedGames().length > 0;
  }

  /**
   * Generate a unique ID for saved games
   * @returns string - Unique ID
   */
  private static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /**
   * Generate a default name for saved games
   * @param gameState - Current game state
   * @returns string - Default game name
   */
  private static generateDefaultName(gameState: GameState): string {
    const date = new Date().toLocaleDateString();
    const time = new Date().toLocaleTimeString();
    const boardSize = gameState.boardSize;
    const moveCount = gameState.board.filter(cell => cell !== null).length;
    
    return `${boardSize}x${boardSize} Game - ${moveCount} moves - ${date} ${time}`;
  }

  /**
   * Format timestamp for display
   * @param timestamp - Unix timestamp
   * @returns string - Formatted date string
   */
  static formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else if (diffInHours < 168) { // 7 days
      return `${Math.floor(diffInHours / 24)}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  }

  /**
   * Get game summary for display
   * @param gameState - Game state
   * @returns string - Game summary
   */
  static getGameSummary(gameState: GameState): string {
    const moveCount = gameState.board.filter(cell => cell !== null).length;
    const totalCells = gameState.boardSize * gameState.boardSize;
    const progress = Math.round((moveCount / totalCells) * 100);
    
    if (gameState.winner) {
      return gameState.winner === 'draw' 
        ? `Draw (${progress}% complete)`
        : `Winner: ${gameState.winner} (${progress}% complete)`;
    } else {
      return `In Progress (${progress}% complete)`;
    }
  }
}
