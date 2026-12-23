import Phaser from 'phaser';
import { gameBus, gameEvents } from '../systems/EventBus';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  create(): void {
    const kb = this.input.keyboard;
    kb?.once('keydown-ESC', () => {
      this.resumeGame();
    });
  }

  public resumeGame(): void {
    this.scene.stop('PauseScene');
    this.scene.resume('GameScene');
    const gs = this.scene.get('GameScene') as Phaser.Scene & { worldId?: number };
    gameBus.emit(gameEvents.SCREEN_CHANGED, { mode: 'PLAYING', worldId: gs?.worldId ?? 1 });
  }
}
