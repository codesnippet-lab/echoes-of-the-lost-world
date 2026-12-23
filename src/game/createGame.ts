import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { BootScene } from './scenes/BootScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { PreloadScene } from './scenes/PreloadScene';
import { VictoryScene } from './scenes/VictoryScene';
import { audioManager } from './systems/AudioManager';
import { gameBus, gameEvents, type StartWorldPayload } from './systems/EventBus';

export function createPhaserGame(container: HTMLElement): () => void {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#081018',
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 1180 },
        debug: false,
      },
    },
    scene: [BootScene, PreloadScene, MenuScene, GameScene, PauseScene, GameOverScene, VictoryScene],
  });

  const stopActiveScenes = (keep?: string) => {
    const names = ['MenuScene', 'GameScene', 'PauseScene', 'GameOverScene', 'VictoryScene'];
    names.forEach((n) => {
      if (n !== keep && game.scene.isActive(n)) {
        game.scene.stop(n);
      }
      if (n !== keep && game.scene.isPaused(n)) {
        game.scene.stop(n);
      }
    });
  };

  const unsubs = [
    gameBus.on<StartWorldPayload>(gameEvents.START_WORLD, (payload) => {
      audioManager.unlock();
      stopActiveScenes();
      game.scene.start('GameScene', payload);
    }),
    gameBus.on(gameEvents.PAUSE_GAME, () => {
      if (game.scene.isActive('GameScene')) {
        const gs = game.scene.getScene('GameScene') as GameScene;
        gs.pauseGame();
      }
    }),
    gameBus.on(gameEvents.RESUME_GAME, () => {
      if (game.scene.isActive('PauseScene')) {
        const ps = game.scene.getScene('PauseScene') as PauseScene;
        ps.resumeGame();
      } else if (game.scene.isPaused('GameScene')) {
        game.scene.resume('GameScene');
      }
    }),
    gameBus.on<StartWorldPayload>(gameEvents.RESTART_LEVEL, (payload) => {
      audioManager.unlock();
      stopActiveScenes();
      game.scene.start('GameScene', payload);
    }),
    gameBus.on(gameEvents.RETURN_TO_MENU, () => {
      audioManager.playMenuClick();
      stopActiveScenes();
      game.scene.start('MenuScene');
      gameBus.emit(gameEvents.SCREEN_CHANGED, { mode: 'MENU' });
    }),
    gameBus.on(gameEvents.SETTINGS_CHANGED, () => {
      audioManager.applyVolumes();
    }),
  ];

  // Unlock Web Audio on first user gesture anywhere in canvas
  const handleUnlock = () => audioManager.unlock();
  window.addEventListener('pointerdown', handleUnlock, { once: true });
  window.addEventListener('keydown', handleUnlock, { once: true });

  return () => {
    unsubs.forEach((fn) => fn());
    window.removeEventListener('pointerdown', handleUnlock);
    window.removeEventListener('keydown', handleUnlock);
    audioManager.stopMusic();
    game.destroy(true);
  };
}
