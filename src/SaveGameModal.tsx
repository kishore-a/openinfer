import React, { useState, useEffect } from 'react';
import { SavedGame, GameState } from './types';
import { GamePersistenceService } from './gamePersistence';
import './SaveGameModal.css';

interface SaveGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (gameName?: string) => Promise<boolean>;
  onLoad: (gameState: GameState) => void;
  currentGameState: GameState;
}

export const SaveGameModal: React.FC<SaveGameModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onLoad,
  currentGameState,
}) => {
  const [savedGames, setSavedGames] = useState<SavedGame[]>([]);
  const [gameName, setGameName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'save' | 'load'>('save');

  useEffect(() => {
    if (isOpen) {
      loadSavedGames();
      setGameName('');
      setSaveMessage('');
    }
  }, [isOpen]);

  const loadSavedGames = () => {
    const games = GamePersistenceService.getSavedGames();
    setSavedGames(games);
  };

  const handleSave = async () => {
    if (!gameName.trim()) {
      setSaveMessage('Please enter a game name');
      return;
    }

    setIsSaving(true);
    setSaveMessage('');

    try {
      const success = await onSave(gameName.trim());
      if (success) {
        setSaveMessage('Game saved successfully!');
        setGameName('');
        loadSavedGames(); // Refresh the list
        setTimeout(() => {
          setSaveMessage('');
        }, 2000);
      } else {
        setSaveMessage('Failed to save game. Please try again.');
      }
    } catch (error) {
      setSaveMessage('Error saving game. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoad = async (gameId: string) => {
    try {
      const gameState = await GamePersistenceService.loadGame(gameId);
      if (gameState) {
        onLoad(gameState);
        onClose();
      }
    } catch (error) {
      console.error('Error loading game:', error);
    }
  };

  const handleDelete = async (gameId: string) => {
    if (window.confirm('Are you sure you want to delete this saved game?')) {
      try {
        await GamePersistenceService.deleteGame(gameId);
        loadSavedGames(); // Refresh the list
      } catch (error) {
        console.error('Error deleting game:', error);
      }
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to delete all saved games? This action cannot be undone.')) {
      try {
        await GamePersistenceService.clearAllGames();
        loadSavedGames();
      } catch (error) {
        console.error('Error clearing games:', error);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Save & Load Games</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="modal-tabs">
          <button
            className={`tab-button ${activeTab === 'save' ? 'active' : ''}`}
            onClick={() => setActiveTab('save')}
          >
            Save Game
          </button>
          <button
            className={`tab-button ${activeTab === 'load' ? 'active' : ''}`}
            onClick={() => setActiveTab('load')}
          >
            Load Game ({savedGames.length})
          </button>
        </div>

        {activeTab === 'save' && (
          <div className="save-tab">
            <div className="save-form">
              <label htmlFor="gameName">Game Name:</label>
              <input
                id="gameName"
                type="text"
                value={gameName}
                onChange={(e) => setGameName(e.target.value)}
                placeholder="Enter a name for this game..."
                maxLength={50}
              />
              <button
                className="save-button"
                onClick={handleSave}
                disabled={isSaving || !gameName.trim()}
              >
                {isSaving ? 'Saving...' : 'Save Game'}
              </button>
              {saveMessage && (
                <div className={`save-message ${saveMessage.includes('successfully') ? 'success' : 'error'}`}>
                  {saveMessage}
                </div>
              )}
            </div>

            <div className="current-game-info">
              <h3>Current Game Info</h3>
              <p>Board Size: {currentGameState.boardSize}x{currentGameState.boardSize}</p>
              <p>Moves Made: {currentGameState.board.filter(cell => cell !== null).length}</p>
              <p>Status: {currentGameState.winner ? 
                (currentGameState.winner === 'draw' ? 'Draw' : `Winner: ${currentGameState.winner}`) : 
                'In Progress'
              }</p>
            </div>
          </div>
        )}

        {activeTab === 'load' && (
          <div className="load-tab">
            {savedGames.length === 0 ? (
              <div className="no-saved-games">
                <p>No saved games found.</p>
                <p>Save a game to see it here!</p>
              </div>
            ) : (
              <>
                <div className="saved-games-list">
                  {savedGames.map((game) => (
                    <div key={game.id} className="saved-game-item">
                      <div className="game-info">
                        <h4>{game.gameName}</h4>
                        <p className="game-summary">
                          {GamePersistenceService.getGameSummary(game.gameState)}
                        </p>
                        <p className="game-timestamp">
                          {GamePersistenceService.formatTimestamp(game.timestamp)}
                        </p>
                      </div>
                      <div className="game-actions">
                        <button
                          className="load-button"
                          onClick={() => handleLoad(game.id)}
                        >
                          Load
                        </button>
                        <button
                          className="delete-button"
                          onClick={() => handleDelete(game.id)}
                          title="Delete saved game"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="clear-all-section">
                  <button
                    className="clear-all-button"
                    onClick={handleClearAll}
                  >
                    Clear All Saved Games
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
