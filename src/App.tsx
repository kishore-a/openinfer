import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import { GameState, AIDifficulty } from './types';
import { checkWinner, isValidMove, createEmptyBoard } from './gameLogic';
import { makeAIMove, ollamaService } from './aiService';
import { AIStrategyFactory } from './aiStrategies';
import { SaveGameModal } from './SaveGameModal';
import { GamePersistenceService } from './gamePersistence';

function App() {
  const [gameState, setGameState] = useState<GameState>({
    board: createEmptyBoard(3),
    boardSize: 3,
    currentPlayer: 'X',
    winner: null,
    scores: {
      X: 0,
      O: 0,
      draws: 0,
    },
    gameConfig: {
      boardSize: 3,
      minSize: 3,
      maxSize: 8,
      aiDifficulty: 'medium',
    },
  });

  const [isAIThinking, setIsAIThinking] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'connected' | 'disconnected'>('unknown');
  const [error, setError] = useState<string | null>(null);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);

  const makeMove = useCallback(async (index: number) => {
    try {
      // Validate move
      if (!isValidMove(gameState.board, index, gameState.boardSize) || gameState.winner) {
        console.warn('Invalid move attempted:', index);
        return;
      }

      // Clear any previous errors
      setError(null);

      const newBoard = [...gameState.board];
      newBoard[index] = gameState.currentPlayer;

      const winner = checkWinner(newBoard, gameState.boardSize);
      
      setGameState(prev => ({
        ...prev,
        board: newBoard,
        winner,
        currentPlayer: winner ? prev.currentPlayer : (prev.currentPlayer === 'X' ? 'O' : 'X'),
        scores: winner ? {
          ...prev.scores,
          [winner === 'draw' ? 'draws' : winner]: prev.scores[winner === 'draw' ? 'draws' : winner] + 1
        } : prev.scores,
      }));
    } catch (error) {
      console.error('Error making move:', error);
      setError('Failed to make move. Please try again.');
    }
  }, [gameState.board, gameState.winner, gameState.currentPlayer, gameState.boardSize]);

  const handleAIMove = useCallback(async () => {
    if (gameState.winner || gameState.currentPlayer !== 'O') return;

    try {
      setIsAIThinking(true);
      setError(null);

      const aiMove = await makeAIMove(
        gameState.board, 
        gameState.boardSize, 
        gameState.gameConfig.aiDifficulty,
        connectionStatus === 'connected'
      );
      
      if (aiMove !== -1) {
        await makeMove(aiMove);
        // Don't update connection status during gameplay
      } else {
        console.warn('AI could not make a move');
        setError('AI is unable to make a move');
      }
    } catch (error) {
      console.error('Error in AI move:', error);
      setError('AI is temporarily unavailable');
      setConnectionStatus('disconnected');
    } finally {
      setIsAIThinking(false);
    }
  }, [gameState.board, gameState.currentPlayer, gameState.winner, gameState.boardSize, makeMove]);

  useEffect(() => {
    if (gameState.currentPlayer === 'O' && !gameState.winner && !isAIThinking) {
      const timer = setTimeout(() => {
        handleAIMove();
      }, 1000); // Add a small delay for better UX
      return () => clearTimeout(timer);
    }
  }, [gameState.currentPlayer, gameState.winner, handleAIMove, isAIThinking]);

  // Check Ollama connection on component mount
  useEffect(() => {
    const checkConnection = async () => {
      try {
        console.log('Checking Ollama connection...');
        const ollamaConnected = await ollamaService.testConnection();
        console.log('Ollama connection result:', ollamaConnected);
        setConnectionStatus(ollamaConnected ? 'connected' : 'disconnected');
        
        if (ollamaConnected) {
          const modelAvailable = await ollamaService.isModelAvailable();
          console.log('Model available:', modelAvailable);
          if (!modelAvailable) {
            setError('Model "qwen3:8b" not found. Please ensure it is installed.');
          }
        }
      } catch (error) {
        console.error('Error checking Ollama connection:', error);
        setConnectionStatus('disconnected');
      }
    };

    // Add a small delay to ensure the app is fully loaded
    const timer = setTimeout(checkConnection, 1000);
    return () => clearTimeout(timer);
  }, []);

  const changeBoardSize = useCallback((newSize: number) => {
    try {
      const { minSize, maxSize } = gameState.gameConfig;
      const validSize = Math.max(minSize, Math.min(maxSize, newSize));
      
      setGameState(prev => ({
        ...prev,
        board: createEmptyBoard(validSize),
        boardSize: validSize,
        currentPlayer: 'X',
        winner: null,
        gameConfig: {
          ...prev.gameConfig,
          boardSize: validSize,
        },
      }));
      setError(null);
      setIsAIThinking(false);
    } catch (error) {
      console.error('Error changing board size:', error);
      setError('Failed to change board size');
    }
  }, [gameState.gameConfig]);

  const changeDifficulty = useCallback((newDifficulty: AIDifficulty) => {
    try {
      setGameState(prev => ({
        ...prev,
        gameConfig: {
          ...prev.gameConfig,
          aiDifficulty: newDifficulty,
        },
      }));
      setError(null);
    } catch (error) {
      console.error('Error changing difficulty:', error);
      setError('Failed to change difficulty');
    }
  }, []);

  const newGame = useCallback(() => {
    try {
      setGameState(prev => ({
        ...prev,
        board: createEmptyBoard(prev.boardSize),
        currentPlayer: 'X',
        winner: null,
      }));
      setError(null);
      setIsAIThinking(false);
    } catch (error) {
      console.error('Error starting new game:', error);
      setError('Failed to start new game');
    }
  }, []);

  const resetScores = useCallback(() => {
    try {
      setGameState(prev => ({
        ...prev,
        scores: { X: 0, O: 0, draws: 0 },
      }));
      setError(null);
    } catch (error) {
      console.error('Error resetting scores:', error);
      setError('Failed to reset scores');
    }
  }, []);

  const handleSaveGame = useCallback(async (gameName?: string): Promise<boolean> => {
    try {
      const success = await GamePersistenceService.saveGame(gameState, gameName);
      if (success) {
        setError(null);
      } else {
        setError('Failed to save game. Please try again.');
      }
      return success;
    } catch (error) {
      console.error('Error saving game:', error);
      setError('Error saving game. Please try again.');
      return false;
    }
  }, [gameState]);

  const handleLoadGame = useCallback((loadedGameState: GameState) => {
    try {
      setGameState(loadedGameState);
      setError(null);
      setIsAIThinking(false);
    } catch (error) {
      console.error('Error loading game:', error);
      setError('Failed to load game. Please try again.');
    }
  }, []);

  const dismissError = useCallback(() => {
    setError(null);
  }, []);

  const renderCell = (index: number) => (
    <button
      key={index}
      className="cell"
      onClick={() => gameState.currentPlayer === 'X' && makeMove(index)}
      disabled={gameState.board[index] !== null || gameState.winner !== null || gameState.currentPlayer !== 'X'}
    >
      {gameState.board[index]}
    </button>
  );

  return (
    <div className="app">
      <div className="game-container">
        <h1>Tic Tac Toe</h1>
        <p className="subtitle">Challenge your friends to a classic game</p>
        
        {error && (
          <div className="error-message">
            <span>{error}</span>
            <button onClick={dismissError} className="dismiss-error">×</button>
          </div>
        )}

        <div className="game-status">
          {gameState.winner 
            ? gameState.winner === 'draw' 
              ? "It's a Draw!" 
              : `Player ${gameState.winner} Wins!`
            : isAIThinking && gameState.currentPlayer === 'O'
              ? "AI is thinking..."
              : `Player ${gameState.currentPlayer}'s Turn`
          }
        </div>

        {connectionStatus !== 'unknown' && (
          <div className={`connection-status ${connectionStatus}`}>
            <span className="status-dot"></span>
            {connectionStatus === 'connected' ? 'AI Connected' : 'AI Offline (Using Local AI)'}
            <button 
              className="test-connection-btn" 
              onClick={async () => {
                setConnectionStatus('unknown');
                setError(null);
                try {
                  console.log('Manual connection test...');
                  const ollamaConnected = await ollamaService.testConnection();
                  console.log('Manual test result:', ollamaConnected);
                  setConnectionStatus(ollamaConnected ? 'connected' : 'disconnected');
                  if (!ollamaConnected) {
                    setError('Cannot connect to AI service. Please check your backend.');
                  }
                } catch (error) {
                  console.error('Manual connection test failed:', error);
                  setConnectionStatus('disconnected');
                  setError('Connection test failed. Please check your backend.');
                }
              }}
              title="Test AI connection"
            >
              🔄
            </button>
          </div>
        )}

        <div className="game-controls-section">
          <div className="board-size-controls">
            <label htmlFor="boardSize">Board Size:</label>
            <input
              id="boardSize"
              type="range"
              min={gameState.gameConfig.minSize}
              max={gameState.gameConfig.maxSize}
              value={gameState.boardSize}
              onChange={(e) => changeBoardSize(parseInt(e.target.value))}
              disabled={gameState.board.some(cell => cell !== null)}
            />
            <span className="board-size-display">{gameState.boardSize}x{gameState.boardSize}</span>
          </div>

          <div className="difficulty-controls">
            <label htmlFor="aiDifficulty">AI Difficulty:</label>
            <select
              id="aiDifficulty"
              value={gameState.gameConfig.aiDifficulty}
              onChange={(e) => changeDifficulty(e.target.value as AIDifficulty)}
              className="difficulty-select"
            >
              {AIStrategyFactory.getAllStrategies().map((strategy) => (
                <option key={strategy.name.toLowerCase()} value={strategy.name.toLowerCase()}>
                  {strategy.name}
                </option>
              ))}
            </select>
            <span className="difficulty-description">
              {AIStrategyFactory.getStrategy(gameState.gameConfig.aiDifficulty).description}
            </span>
          </div>
        </div>

        <div 
          className="board" 
          style={{
            gridTemplateColumns: `repeat(${gameState.boardSize}, 1fr)`,
            maxWidth: `${Math.min(500, gameState.boardSize * 60)}px`,
          }}
        >
          {gameState.board.map((_, index) => renderCell(index))}
        </div>

        <div className="scoreboard">
          <div className="score-section">
            <div className="player-score x">
              <div className="player-symbol">X</div>
              <div className="player-name">Player X</div>
              <div className="score">{gameState.scores.X}</div>
            </div>
            
            <div className="score-section">
              <div className="draws-title">DRAWS</div>
              <div className="ties-subtitle">Ties</div>
              <div className="score">{gameState.scores.draws}</div>
            </div>
            
            <div className="player-score o">
              <div className="player-symbol">O</div>
              <div className="player-name">Player O</div>
              <div className="score">{gameState.scores.O}</div>
            </div>
          </div>
        </div>

        <div className="game-controls">
          <button className="new-game-btn" onClick={newGame}>
            New Game
          </button>
          <button className="reset-scores-btn" onClick={resetScores}>
            Reset Scores
          </button>
          <button 
            className="save-load-btn" 
            onClick={() => setIsSaveModalOpen(true)}
            title="Save or load games"
          >
            💾 Save/Load
          </button>
        </div>
      </div>

      <SaveGameModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        onSave={handleSaveGame}
        onLoad={handleLoadGame}
        currentGameState={gameState}
      />
    </div>
  );
}

export default App;
