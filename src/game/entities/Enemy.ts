import Phaser from 'phaser';
import type { EnemyType } from '../types';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  public enemyType: EnemyType;
  public hp: number;
  public maxHp: number;
  public isDead = false;

  private patrolMinX: number;
  private patrolMaxX: number;
  private baseSpeed: number;
  private aggroRange: number;
  private baseY: number;
  private rangeY: number;
  private dir = 1;
  private hurtTimer = 0;
  private hpBar: Phaser.GameObjects.Graphics | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    type: EnemyType,
    patrolMinX: number,
    patrolMaxX: number,
    rangeY = 30
  ) {
    const texMap: Record<EnemyType, string> = {
      slime: 'enemy_slime_raw',
      bat: 'enemy_bat_raw',
      ice: 'enemy_ice_raw',
      guardian: 'enemy_guardian_raw',
    };
    const animMap: Record<EnemyType, string> = {
      slime: 'slime_move',
      bat: 'bat_fly',
      ice: 'ice_move',
      guardian: 'guardian_walk',
    };

    super(scene, x, y, texMap[type], 0);
    this.enemyType = type;
    this.patrolMinX = patrolMinX;
    this.patrolMaxX = patrolMaxX;
    this.baseY = y;
    this.rangeY = rangeY;

    this.maxHp = type === 'guardian' ? 2 : 1;
    this.hp = this.maxHp;
    this.baseSpeed = type === 'ice' ? 128 : type === 'bat' ? 105 : type === 'guardian' ? 88 : 72;
    this.aggroRange = type === 'bat' ? 260 : type === 'guardian' ? 240 : 190;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (type === 'bat') {
      body.setAllowGravity(false);
      body.setSize(34, 22);
      body.setOffset(7, 6);
    } else if (type === 'slime') {
      body.setSize(28, 22);
      body.setOffset(6, 8);
    } else if (type === 'ice') {
      body.setSize(30, 30);
      body.setOffset(7, 8);
    } else {
      body.setSize(34, 46);
      body.setOffset(9, 8);
    }

    body.setCollideWorldBounds(true);
    this.setDepth(15);
    this.play(animMap[type]);

    if (this.maxHp > 1) {
      this.hpBar = scene.add.graphics().setDepth(16);
    }
  }

  public takeStompDamage(): boolean {
    if (this.isDead) return false;
    this.hp -= 1;
    this.hurtTimer = 260;

    if (this.hp <= 0) {
      this.die();
      return true;
    } else {
      this.setTint(0xffffff);
      this.scene.time.delayedCall(150, () => {
        if (this.active) this.clearTint();
      });
      this.scene.tweens.add({
        targets: this,
        scaleX: 1.22,
        scaleY: 0.72,
        duration: 100,
        yoyo: true,
      });
      return false;
    }
  }

  private die(): void {
    this.isDead = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setEnable(false);
    this.hpBar?.destroy();
    this.hpBar = null;

    const color =
      this.enemyType === 'slime'
        ? 0x34d399
        : this.enemyType === 'bat'
          ? 0x818cf8
          : this.enemyType === 'ice'
            ? 0x38bdf8
            : 0xfbbf24;

    const burst = this.scene.add.particles(this.x, this.y, 'pt_spark', {
      speed: { min: 70, max: 210 },
      scale: { start: 1.3, end: 0 },
      lifespan: 420,
      tint: color,
      emitting: false,
    });
    burst.setDepth(26);
    burst.explode(16);
    this.scene.time.delayedCall(460, () => burst.destroy());

    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 1.3,
      scaleY: 0.3,
      duration: 180,
      onComplete: () => this.destroy(),
    });
  }

  public updateEnemy(delta: number, playerX: number, playerY: number, time: number): void {
    if (this.isDead || !this.active) return;

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.hurtTimer > 0) this.hurtTimer -= delta;

    const dist = Phaser.Math.Distance.Between(this.x, this.y, playerX, playerY);
    let speed = this.baseSpeed;

    if (dist < this.aggroRange && Math.abs(playerY - this.y) < 120) {
      this.dir = playerX >= this.x ? 1 : -1;
      speed = this.baseSpeed * 1.28;
    } else {
      if (this.x <= this.patrolMinX) this.dir = 1;
      if (this.x >= this.patrolMaxX) this.dir = -1;
    }

    // Clamp to patrol bounds so enemies don't walk off cliffs unfairly
    if (this.x <= this.patrolMinX && this.dir < 0) {
      body.setVelocityX(0);
    } else if (this.x >= this.patrolMaxX && this.dir > 0) {
      body.setVelocityX(0);
    } else {
      body.setVelocityX(this.dir * speed);
    }

    this.setFlipX(this.dir < 0);

    if (this.enemyType === 'bat') {
      const targetY = this.baseY + Math.sin(time * 0.0032 + this.patrolMinX) * this.rangeY;
      body.setVelocityY((targetY - this.y) * 4);
    }

    if (this.hpBar) {
      this.hpBar.clear();
      if (this.hp < this.maxHp) {
        const bw = 38;
        this.hpBar.fillStyle(0x0f172a, 0.85);
        this.hpBar.fillRect(this.x - bw / 2, this.y - 38, bw, 6);
        this.hpBar.fillStyle(0xf59e0b, 1);
        this.hpBar.fillRect(this.x - bw / 2 + 1, this.y - 37, (bw - 2) * (this.hp / this.maxHp), 4);
      }
    }
  }

  public override destroy(fromScene?: boolean): void {
    this.hpBar?.destroy();
    super.destroy(fromScene);
  }
}
