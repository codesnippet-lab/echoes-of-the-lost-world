import Phaser from 'phaser';
import { gameBus, gameEvents } from '../systems/EventBus';
import { generateAllTextures } from '../utils/TextureGenerator';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  create(): void {
    generateAllTextures(this);
    gameBus.emit(gameEvents.ASSETS_READY);
    this.scene.start('MenuScene');
  }
}
