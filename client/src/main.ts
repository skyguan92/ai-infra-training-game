import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { OfficeScene } from './scenes/OfficeScene';
import { GAME_WIDTH, GAME_HEIGHT } from './config';
import { mountReactOverlay } from './ui/ReactOverlay';
import { gameState } from './services/gameState';
import './index.css';

function createGame() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    pixelArt: true,
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [BootScene, OfficeScene],
  });

  mountReactOverlay();

  return game;
}

// Initialize game state first, then start Phaser
gameState.init().then(() => {
  createGame();
}).catch(err => {
  console.error('Failed to initialize game state:', err);
  // Still start the game even if backend is down
  createGame();
});
