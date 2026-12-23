import Phaser from 'phaser';
import { audioManager } from '../systems/AudioManager';
import type { BossHUD } from '../types';

type BossState = 'dormant' | 'idle' | 'telegraph' | 'volley' | 'slam' | 'dash' | 'vulnerable' | 'defeated';

export class Boss extends Phaser.Physics.Arcade.Sprite {
  public readonly bossName = 'The Crystal Destroyer';
  public maxHp = 9;
  public hp = 9;
  public phase: 1 | 2 | 3 = 1;
  public state: BossState = 'dormant';
  public projectiles: Phaser.Physics.Arcade.Group;

  private arenaMinX: number;
  private arenaMaxX: number;
  private arenaFloorY: number;
  private stateTimer = 0;
  private attackCounter = 0;
  private telegraphGfx: Phaser.GameObjects.Graphics;
  private coreGlowGfx: Phaser.GameObjects.Graphics;
  private hurtCooldown = 0;
  private onDefeatedCallback: () => void;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    arenaMinX: number,
    arenaMaxX: number,
    arenaFloorY: number,
    onDefeated: () => void
  ) {
    super(scene, x, y, 'boss_destroyer_raw', 0);
    this.arenaMinX = arenaMinX;
    this.arenaMaxX = arenaMaxX;
    this.arenaFloorY = arenaFloorY;
    this.onDefeatedCallback = onDefeated;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(86, 102);
    body.setOffset(21, 18);
    body.setImmovable(true);

    this.setDepth(18);
    this.play('boss_idle');

    this.projectiles = scene.physics.add.group({ allowGravity: false });
    this.telegraphGfx = scene.add.graphics().setDepth(17);
    this.coreGlowGfx = scene.add.graphics().setDepth(19);
  }

  public activate(): void {
    if (this.state !== 'dormant') return;
    this.state = 'idle';
    this.stateTimer = 1100;
    audioManager.playBossTelegraph();
    this.scene.cameras.main.shake(260, 0.008);
  }

  public isVulnerable(): boolean {
    return this.state === 'vulnerable';
  }

  public getHudState(): BossHUD | null {
    if (this.state === 'dormant' || this.state === 'defeated') return null;
    return {
      name: this.bossName,
      hp: this.hp,
      maxHp: this.maxHp,
      phase: this.phase,
      vulnerable: this.state === 'vulnerable',
    };
  }

  public takeDamageFromStomp(): boolean {
    if (this.state !== 'vulnerable' || this.hurtCooldown > 0) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.hurtCooldown = 450;

    audioManager.playBossHit();
    this.scene.cameras.main.shake(220, 0.012);
    this.setTint(0xffffff);
    this.scene.time.delayedCall(160, () => {
      if (this.active) this.clearTint();
    });

    const burst = this.scene.add.particles(this.x, this.y, 'pt_star', {
      speed: { min: 100, max: 280 },
      scale: { start: 1.4, end: 0 },
      lifespan: 480,
      tint: [0x38bdf8, 0xfbbf24, 0xf43f5e],
      emitting: false,
    });
    burst.setDepth(28);
    burst.explode(22);
    this.scene.time.delayedCall(520, () => burst.destroy());

    // Update phase
    if (this.hp <= 3) this.phase = 3;
    else if (this.hp <= 6) this.phase = 2;

    if (this.hp <= 0) {
      this.defeat();
      return true;
    }

    // End vulnerable window immediately after a clean hit so boss responds dynamically
    this.state = 'idle';
    this.stateTimer = this.phase === 3 ? 650 : 900;
    this.clearTint();
    if (this.phase === 3) {
      this.setFrame(2);
    }
    return true;
  }

  private defeat(): void {
    this.state = 'defeated';
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setEnable(false);
    this.telegraphGfx.clear();
    this.coreGlowGfx.clear();
    this.projectiles.clear(true, true);

    this.scene.cameras.main.shake(600, 0.016);
    for (let i = 0; i < 4; i++) {
      this.scene.time.delayedCall(i * 180, () => {
        if (!this.scene) return;
        const bx = this.x + Phaser.Math.Between(-50, 50);
        const by = this.y + Phaser.Math.Between(-50, 50);
        const e = this.scene.add.particles(bx, by, 'pt_star', {
          speed: { min: 90, max: 320 },
          scale: { start: 1.8, end: 0 },
          lifespan: 650,
          tint: [0x38bdf8, 0xfde047, 0xf43f5e, 0xffffff],
          emitting: false,
        });
        e.setDepth(30);
        e.explode(24);
        audioManager.playBossSlam();
        this.scene.time.delayedCall(700, () => e.destroy());
      });
    }

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: 850,
      ease: 'Cubic.Out',
      onComplete: () => {
        this.onDefeatedCallback();
        this.destroy();
      },
    });
  }

  private fireOrb(x: number, y: number, vx: number, vy: number): void {
    const orb = this.projectiles.create(x, y, 'boss_orb') as Phaser.Physics.Arcade.Sprite;
    orb.setDepth(22);
    (orb.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    orb.setVelocity(vx, vy);
    this.scene.tweens.add({
      targets: orb,
      angle: 360,
      duration: 600,
      repeat: -1,
    });
    this.scene.time.delayedCall(3400, () => {
      if (orb.active) orb.destroy();
    });
  }

  private fireShockwave(dir: -1 | 1): void {
    const wave = this.projectiles.create(this.x + dir * 30, this.arenaFloorY - 14, 'boss_wave') as Phaser.Physics.Arcade.Sprite;
    wave.setDepth(22);
    (wave.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    wave.setFlipX(dir < 0);
    wave.setVelocityX(dir * (this.phase === 3 ? 340 : 270));
    this.scene.time.delayedCall(2600, () => {
      if (wave.active) wave.destroy();
    });
  }

  public updateBoss(delta: number, playerX: number, playerY: number, time: number): void {
    if (this.state === 'dormant' || this.state === 'defeated' || !this.active) return;

    if (this.hurtCooldown > 0) this.hurtCooldown -= delta;
    this.stateTimer -= delta;

    const body = this.body as Phaser.Physics.Arcade.Body;
    this.telegraphGfx.clear();
    this.coreGlowGfx.clear();

    const hoverY = this.arenaFloorY - 195 + Math.sin(time * 0.004) * 18;

    if (this.state === 'idle') {
      body.setVelocityY((hoverY - this.y) * 4);
      const targetX = Phaser.Math.Clamp(playerX + (this.x < playerX ? -220 : 220), this.arenaMinX + 90, this.arenaMaxX - 90);
      body.setVelocityX(Phaser.Math.Clamp((targetX - this.x) * 1.4, -140, 140));

      if (this.stateTimer <= 0) {
        this.attackCounter++;
        const nextType = this.attackCounter % 3;
        this.state = 'telegraph';
        this.stateTimer = this.phase === 3 ? 520 : 720;
        this.setData('nextAttack', nextType === 0 ? 'volley' : nextType === 1 ? 'slam' : 'dash');
        audioManager.playBossTelegraph();
      }
    } else if (this.state === 'telegraph') {
      body.setVelocity(0, 0);
      const next = this.getData('nextAttack') as string;
      const pulse = 0.45 + Math.sin(time * 0.03) * 0.35;
      if (next === 'slam') {
        this.telegraphGfx.fillStyle(0xf43f5e, pulse * 0.3);
        this.telegraphGfx.fillRect(this.x - 70, this.y + 40, 140, this.arenaFloorY - (this.y + 40));
        this.telegraphGfx.lineStyle(3, 0xfda4af, pulse);
        this.telegraphGfx.strokeRect(this.x - 70, this.arenaFloorY - 14, 140, 14);
      } else if (next === 'dash') {
        const dir = playerX >= this.x ? 1 : -1;
        this.telegraphGfx.lineStyle(4, 0xfbbf24, pulse);
        this.telegraphGfx.lineBetween(this.x, this.y + 20, this.x + dir * 420, this.y + 20);
      } else {
        this.telegraphGfx.lineStyle(4, 0xf43f5e, pulse);
        this.telegraphGfx.strokeCircle(this.x, this.y, 76);
      }

      if (this.stateTimer <= 0) {
        if (next === 'volley') {
          this.state = 'volley';
          this.stateTimer = 500;
          const count = this.phase === 3 ? 5 : this.phase === 2 ? 4 : 3;
          const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, playerX, playerY);
          const spread = 0.24;
          for (let i = 0; i < count; i++) {
            const ang = baseAngle + (i - (count - 1) / 2) * spread;
            const spd = this.phase === 3 ? 310 : 250;
            this.fireOrb(this.x, this.y + 10, Math.cos(ang) * spd, Math.sin(ang) * spd);
          }
        } else if (next === 'slam') {
          this.state = 'slam';
          this.stateTimer = 700;
          body.setVelocity(0, 620);
        } else {
          this.state = 'dash';
          this.stateTimer = 780;
          const dir = playerX >= this.x ? 1 : -1;
          body.setVelocity(dir * (this.phase === 3 ? 420 : 340), 0);
        }
      }
    } else if (this.state === 'volley') {
      body.setVelocity(0, 0);
      if (this.stateTimer <= 0) {
        this.enterVulnerable();
      }
    } else if (this.state === 'slam') {
      if (this.y >= this.arenaFloorY - 62) {
        this.y = this.arenaFloorY - 62;
        body.setVelocity(0, 0);
        if (!this.getData('slammed')) {
          this.setData('slammed', true);
          audioManager.playBossSlam();
          this.scene.cameras.main.shake(260, 0.014);
          this.fireShockwave(-1);
          this.fireShockwave(1);
          this.stateTimer = 420;
        }
      }
      if (this.stateTimer <= 0) {
        this.setData('slammed', false);
        this.enterVulnerable();
      }
    } else if (this.state === 'dash') {
      if (this.x < this.arenaMinX + 70 || this.x > this.arenaMaxX - 70) {
        body.setVelocityX(0);
      }
      if (this.stateTimer <= 0) {
        body.setVelocityX(0);
        this.enterVulnerable();
      }
    } else if (this.state === 'vulnerable') {
      // Drop low so player can easily stomp the exposed core!
      const stunY = this.arenaFloorY - 78;
      body.setVelocity(0, (stunY - this.y) * 5);

      const pulse = 0.55 + Math.sin(time * 0.02) * 0.35;
      this.coreGlowGfx.lineStyle(4, 0xfde047, pulse);
      this.coreGlowGfx.strokeCircle(this.x, this.y - 42, 26);
      this.coreGlowGfx.fillStyle(0xfde047, 0.2);
      this.coreGlowGfx.fillCircle(this.x, this.y - 42, 24);

      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = this.phase === 3 ? 650 : 950;
      }
    }

    // Keep inside arena bounds
    this.x = Phaser.Math.Clamp(this.x, this.arenaMinX + 64, this.arenaMaxX - 64);

    // Clean up stray projectiles outside arena
    this.projectiles.getChildren().forEach((child) => {
      const s = child as Phaser.Physics.Arcade.Sprite;
      if (s.x < this.arenaMinX - 180 || s.x > this.arenaMaxX + 180 || s.y > this.arenaFloorY + 60 || s.y < -60) {
        s.destroy();
      }
    });
  }

  private enterVulnerable(): void {
    this.state = 'vulnerable';
    this.stateTimer = this.phase === 3 ? 2300 : 2800;
  }

  public override destroy(fromScene?: boolean): void {
    this.telegraphGfx?.destroy();
    this.coreGlowGfx?.destroy();
    this.projectiles?.clear(true, true);
    super.destroy(fromScene);
  }
}
