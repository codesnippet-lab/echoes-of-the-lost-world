import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { gameBus, gameEvents, type EndSummary } from '../systems/EventBus';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create(summary: EndSummary): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x160a14, 0x160a14, 0x090f1d, 0x090f1d, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add.particles(0, 0, 'pt_spark', {
      x: { min: 0, max: GAME_WIDTH },
      y: { min: 0, max: GAME_HEIGHT },
      lifespan: 3000,
      speedY: { min: -25, max: 15 },
      scale: { start: 0.65, end: 0 },
      tint: [0xf43f5e, 0x94a3b8],
      frequency: 180,
      quantity: 1,
    });

    this.cameras.main.fadeIn(380, 8, 10, 18);
    gameBus.emit(gameEvents.END_SUMMARY, summary);
    gameBus.emit(gameEvents.SCREEN_CHANGED, { mode: 'GAME_OVER', worldId: summary.worldId });
  }
}
