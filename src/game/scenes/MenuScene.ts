import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { audioManager } from '../systems/AudioManager';
import { gameBus, gameEvents } from '../systems/EventBus';
import { saveManager } from '../systems/SaveManager';

export class MenuScene extends Phaser.Scene {
  private heroSprite?: Phaser.GameObjects.Sprite;
  private clouds: Phaser.GameObjects.Rectangle[] = [];
  private unsubChar?: () => void;

  constructor() {
    super('MenuScene');
  }

  create(): void {
    this.clouds = [];
    audioManager.playMusic('menu');

    // Atmospheric twilight sky gradient
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x06101f, 0x06101f, 0x103547, 0x103547, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Stars
    for (let i = 0; i < 65; i++) {
      const sx = Phaser.Math.Between(0, GAME_WIDTH);
      const sy = Phaser.Math.Between(0, 380);
      const r = Phaser.Math.FloatBetween(1, 2.2);
      const star = this.add.circle(sx, sy, r, 0xe0f2fe, Phaser.Math.FloatBetween(0.35, 0.9));
      this.tweens.add({
        targets: star,
        alpha: Phaser.Math.FloatBetween(0.15, 0.45),
        duration: Phaser.Math.Between(1400, 3200),
        yoyo: true,
        repeat: -1,
      });
    }

    // Glowing moon behind distant peaks
    this.add.circle(GAME_WIDTH * 0.78, 155, 86, 0x38bdf8, 0.1);
    this.add.circle(GAME_WIDTH * 0.78, 155, 58, 0xe0f2fe, 0.2);
    this.add.circle(GAME_WIDTH * 0.78, 155, 44, 0xf0f9ff, 0.92);

    // Drifting clouds
    for (let i = 0; i < 6; i++) {
      const cw = Phaser.Math.Between(140, 260);
      const ch = Phaser.Math.Between(18, 28);
      const cloud = this.add.rectangle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(70, 240),
        cw,
        ch,
        0x93c5fd,
        0.12
      );
      cloud.setData('speed', Phaser.Math.FloatBetween(10, 24));
      this.clouds.push(cloud);
    }

    // Distant mountain range
    const mFar = this.add.graphics();
    mFar.fillStyle(0x0b2533, 1);
    mFar.beginPath();
    mFar.moveTo(0, GAME_HEIGHT);
    const farPts = [
      [0, 500],
      [180, 390],
      [360, 465],
      [560, 340],
      [780, 455],
      [1010, 320],
      [1190, 430],
      [GAME_WIDTH, 390],
    ];
    farPts.forEach(([x, y]) => mFar.lineTo(x, y));
    mFar.lineTo(GAME_WIDTH, GAME_HEIGHT);
    mFar.closePath();
    mFar.fillPath();

    // Closer pine ridge
    const mNear = this.add.graphics();
    mNear.fillStyle(0x091d24, 1);
    mNear.beginPath();
    mNear.moveTo(0, GAME_HEIGHT);
    const nearPts = [
      [0, 540],
      [220, 480],
      [440, 530],
      [690, 460],
      [940, 520],
      [1160, 470],
      [GAME_WIDTH, 510],
    ];
    nearPts.forEach(([x, y]) => mNear.lineTo(x, y));
    mNear.lineTo(GAME_WIDTH, GAME_HEIGHT);
    mNear.closePath();
    mNear.fillPath();

    // Trees along bottom foreground
    [80, 200, 1080, 1190].forEach((tx, idx) => {
      const t = this.add.image(tx, 545 + (idx % 2) * 14, 'bg_tree');
      t.setScale(1.15);
      t.setAlpha(0.85);
    });

    // Sanctuary ground ledge
    for (let x = 0; x < GAME_WIDTH; x += 48) {
      this.add.image(x + 24, 648, 'tile_w1');
      this.add.image(x + 24, 696, 'tile_w1');
    }

    // Floating Ancient Crystal Shrine on the right
    this.add.circle(GAME_WIDTH * 0.78, 525, 64, 0x38bdf8, 0.14);
    const shrineCrystal = this.add.image(GAME_WIDTH * 0.78, 525, 'col_crystal').setScale(2.4);
    this.tweens.add({
      targets: shrineCrystal,
      y: 505,
      duration: 2100,
      ease: 'Sine.InOut',
      yoyo: true,
      repeat: -1,
    });

    // Selected Hero standing on left ledge
    const charId = saveManager.getData().selectedCharacter;
    this.heroSprite = this.add.sprite(GAME_WIDTH * 0.2, 594, `hero_${charId}_raw`, 0).setScale(1.65);
    this.heroSprite.play(`${charId}_idle`);

    // Listen for character updates from Character Select screen
    this.unsubChar = gameBus.on(gameEvents.CHARACTER_CHANGED, (id) => {
      const cid = id as string;
      if (this.heroSprite && this.heroSprite.active) {
        this.heroSprite.play(`${cid}_idle`, true);
      }
    });

    // Floating firefly / magic crystal particles
    this.add.particles(0, 0, 'pt_spark', {
      x: { min: 0, max: GAME_WIDTH },
      y: { min: 220, max: 620 },
      lifespan: { min: 2600, max: 4800 },
      speedY: { min: -28, max: -8 },
      speedX: { min: -16, max: 16 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.85, end: 0 },
      tint: [0x38bdf8, 0x6ee7b7, 0xfde047],
      frequency: 140,
      quantity: 1,
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubChar?.();
    });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    this.clouds.forEach((c) => {
      const spd = c.getData('speed') as number;
      c.x += spd * dt;
      if (c.x - c.width / 2 > GAME_WIDTH) {
        c.x = -c.width / 2;
      }
    });
  }
}
