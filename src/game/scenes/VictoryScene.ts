import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { gameBus, gameEvents, type EndSummary } from '../systems/EventBus';

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('VictoryScene');
  }

  create(summary: EndSummary): void {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x0b1f33, 0x0b1f33, 0x173e4c, 0x173e4c, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Radiant golden-blue reunited crystal in background
    this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, 190, 0x38bdf8, 0.12);
    this.add.circle(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, 115, 0xfde047, 0.15);
    const crystal = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, 'col_crystal').setScale(3.6).setAlpha(0.35);
    this.tweens.add({
      targets: crystal,
      y: GAME_HEIGHT / 2 - 58,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    // Celebratory particle fountain
    this.add.particles(GAME_WIDTH / 2, GAME_HEIGHT + 20, 'pt_star', {
      x: { min: -GAME_WIDTH / 2, max: GAME_WIDTH / 2 },
      lifespan: 3600,
      speedY: { min: -280, max: -120 },
      speedX: { min: -80, max: 80 },
      gravityY: 160,
      scale: { start: 1.25, end: 0 },
      tint: [0x38bdf8, 0xfde047, 0x34d399, 0xf472b6],
      frequency: 65,
      quantity: 2,
    });

    this.cameras.main.fadeIn(450, 12, 24, 36);
    gameBus.emit(gameEvents.END_SUMMARY, summary);
    gameBus.emit(gameEvents.SCREEN_CHANGED, { mode: 'VICTORY', worldId: summary.worldId });
  }
}
