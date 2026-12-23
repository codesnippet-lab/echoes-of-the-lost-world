import Phaser from 'phaser';
import type { CollectibleType } from '../types';

const TEX_MAP: Record<CollectibleType, string> = {
  crystal: 'col_crystal',
  coin: 'col_coin',
  health: 'col_health',
  speed: 'col_speed',
  shield: 'col_shield',
  magnet: 'col_magnet',
};

const GLOW_COLOR: Record<CollectibleType, number> = {
  crystal: 0x38bdf8,
  coin: 0xfde047,
  health: 0xf43f5e,
  speed: 0x7dd3fc,
  shield: 0xfbbf24,
  magnet: 0xc084fc,
};

export class Collectible extends Phaser.Physics.Arcade.Sprite {
  public readonly itemType: CollectibleType;
  public collected = false;
  private glowCircle: Phaser.GameObjects.Arc;
  private baseY: number;
  private phaseOffset: number;

  constructor(scene: Phaser.Scene, x: number, y: number, type: CollectibleType) {
    super(scene, x, y, TEX_MAP[type]);
    this.itemType = type;
    this.baseY = y;
    this.phaseOffset = x * 0.02 + y * 0.01;

    this.glowCircle = scene.add.circle(x, y, type === 'crystal' ? 22 : 16, GLOW_COLOR[type], 0.18);
    this.glowCircle.setDepth(11);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    this.setDepth(12);
  }

  public updateCollectible(time: number, playerX: number, playerY: number, magnetActive: boolean): void {
    if (this.collected || !this.active) return;

    const bob = Math.sin(time * 0.004 + this.phaseOffset) * 5;

    if (magnetActive && (this.itemType === 'coin' || this.itemType === 'crystal')) {
      const dist = Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY);
      if (dist < 280) {
        const ang = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
        const speed = 380;
        this.x += Math.cos(ang) * speed * 0.016;
        this.y += Math.sin(ang) * speed * 0.016;
        this.baseY = this.y;
      } else {
        this.y = this.baseY + bob;
      }
    } else {
      this.y = this.baseY + bob;
    }

    this.glowCircle.setPosition(this.x, this.y);
    const pulse = 0.92 + Math.sin(time * 0.006 + this.phaseOffset) * 0.18;
    this.glowCircle.setScale(pulse);
  }

  public collect(): void {
    if (this.collected) return;
    this.collected = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setEnable(false);

    const emitter = this.scene.add.particles(this.x, this.y, 'pt_star', {
      speed: { min: 45, max: 165 },
      scale: { start: 1.0, end: 0 },
      lifespan: 360,
      tint: GLOW_COLOR[this.itemType],
      emitting: false,
    });
    emitter.setDepth(26);
    emitter.explode(this.itemType === 'crystal' ? 14 : 9);
    this.scene.time.delayedCall(400, () => emitter.destroy());

    this.glowCircle.destroy();
    this.destroy();
  }

  public override destroy(fromScene?: boolean): void {
    this.glowCircle?.destroy();
    super.destroy(fromScene);
  }
}
