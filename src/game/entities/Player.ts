import Phaser from 'phaser';
import { CHARACTERS, PHYSICS, POWERUP_DURATIONS_MS } from '../config';
import { audioManager } from '../systems/AudioManager';
import type { ActivePowerUpHUD, CharacterDef, CharacterId, PowerUpType } from '../types';

export class Player extends Phaser.Physics.Arcade.Sprite {
  public charId: CharacterId;
  public charDef: CharacterDef;
  public hp: number;
  public maxHp: number;
  public isHurt = false;
  public isVictory = false;
  public onIce = false;

  private jumpsRemaining = 2;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private invulnTimer = 0;
  private hurtAnimTimer = 0;
  private wasOnGround = false;

  private powerUps = new Map<PowerUpType, number>();
  private shieldGfx: Phaser.GameObjects.Graphics;
  private magnetGfx: Phaser.GameObjects.Graphics;
  private trailTimer = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, charId: CharacterId) {
    super(scene, x, y, `hero_${charId}_raw`, 0);
    this.charId = charId;
    this.charDef = CHARACTERS[charId];
    this.maxHp = this.charDef.maxHealth;
    this.hp = this.maxHp;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(26, 52);
    body.setOffset(11, 10);
    body.setMaxVelocity(520, 900);
    body.setCollideWorldBounds(true);

    this.setDepth(20);
    this.play(`${charId}_idle`);

    this.shieldGfx = scene.add.graphics().setDepth(21);
    this.magnetGfx = scene.add.graphics().setDepth(19);
  }

  public grantPowerUp(type: PowerUpType): void {
    const baseDur = POWERUP_DURATIONS_MS[type];
    const extra = type === 'shield' ? this.charDef.shieldDurationBonus : 0;
    this.powerUps.set(type, baseDur + extra);
    audioManager.playPowerUp();
  }

  public hasPowerUp(type: PowerUpType): boolean {
    return (this.powerUps.get(type) ?? 0) > 0;
  }

  public getActivePowerUps(): ActivePowerUpHUD[] {
    const list: ActivePowerUpHUD[] = [];
    this.powerUps.forEach((remainingMs, type) => {
      if (remainingMs > 0) {
        const extra = type === 'shield' ? this.charDef.shieldDurationBonus : 0;
        list.push({
          type,
          remainingMs,
          durationMs: POWERUP_DURATIONS_MS[type] + extra,
        });
      }
    });
    return list;
  }

  public heal(amount = 1): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public bounce(velocity = PHYSICS.BOUNCE_VELOCITY): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityY(velocity);
    this.jumpsRemaining = 1; // reward stomp with a fresh air jump
    this.setScale(0.88, 1.15);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 140,
      ease: 'Back.Out',
    });
  }

  public takeDamage(sourceX: number, amount = 1): boolean {
    if (this.invulnTimer > 0 || this.isVictory) return false;

    // Shield absorbs hit completely
    if (this.hasPowerUp('shield')) {
      this.powerUps.delete('shield');
      this.invulnTimer = 850;
      const body = this.body as Phaser.Physics.Arcade.Body;
      const dir = this.x < sourceX ? -1 : 1;
      body.setVelocity(dir * 240, -260);
      audioManager.playBossHit();
      this.emitBurst(0xfbbf24, 14);
      this.scene.cameras.main.shake(120, 0.006);
      return false;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = PHYSICS.INVULN_DURATION_MS;
    this.hurtAnimTimer = 340;
    this.isHurt = true;

    const body = this.body as Phaser.Physics.Arcade.Body;
    const dir = this.x < sourceX ? -1 : 1;
    body.setVelocity(dir * 260, -320);

    audioManager.playHurt();
    this.scene.cameras.main.shake(180, 0.01);
    this.emitBurst(0xf43f5e, 14);
    this.setTint(0xff6b81);
    this.scene.time.delayedCall(180, () => {
      if (this.active) this.clearTint();
    });

    return true;
  }

  public setVictoryPose(): void {
    this.isVictory = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, body.velocity.y);
    body.setAccelerationX(0);
    this.play(`${this.charId}_win`, true);
  }

  private emitBurst(color: number, count: number): void {
    const emitter = this.scene.add.particles(this.x, this.y, 'pt_spark', {
      speed: { min: 60, max: 220 },
      scale: { start: 1.2, end: 0 },
      lifespan: 380,
      tint: color,
      quantity: count,
      emitting: false,
    });
    emitter.setDepth(25);
    emitter.explode(count);
    this.scene.time.delayedCall(450, () => emitter.destroy());
  }

  public updatePlayer(
    delta: number,
    input: { left: boolean; right: boolean; jumpJustPressed: boolean; jumpHeld: boolean }
  ): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Power-up timers
    this.powerUps.forEach((ms, type) => {
      const next = ms - delta;
      if (next <= 0) this.powerUps.delete(type);
      else this.powerUps.set(type, next);
    });

    // Visual auras
    this.shieldGfx.clear();
    if (this.hasPowerUp('shield')) {
      const pulse = 0.55 + Math.sin(this.scene.time.now * 0.01) * 0.2;
      this.shieldGfx.lineStyle(3, 0xfbbf24, pulse);
      this.shieldGfx.strokeCircle(this.x, this.y + 2, 34 + Math.sin(this.scene.time.now * 0.008) * 3);
      this.shieldGfx.fillStyle(0xfbbf24, 0.08);
      this.shieldGfx.fillCircle(this.x, this.y + 2, 34);
    }

    this.magnetGfx.clear();
    if (this.hasPowerUp('magnet')) {
      const r = 42 + ((this.scene.time.now * 0.09) % 45);
      const a = Math.max(0, 0.5 - (r - 42) / 90);
      this.magnetGfx.lineStyle(2, 0xc084fc, a);
      this.magnetGfx.strokeCircle(this.x, this.y, r);
    }

    if (this.isVictory) return;

    // Invulnerability blink
    if (this.invulnTimer > 0) {
      this.invulnTimer -= delta;
      this.setAlpha(Math.floor(this.invulnTimer / 80) % 2 === 0 ? 0.45 : 1);
      if (this.invulnTimer <= 0) {
        this.setAlpha(1);
      }
    }

    if (this.hurtAnimTimer > 0) {
      this.hurtAnimTimer -= delta;
      if (this.hurtAnimTimer <= 0) this.isHurt = false;
    }

    const onGround = body.blocked.down || body.touching.down;

    if (onGround && !this.wasOnGround) {
      // Landing squash
      this.setScale(1.16, 0.84);
      this.scene.tweens.add({
        targets: this,
        scaleX: 1,
        scaleY: 1,
        duration: 120,
        ease: 'Quad.Out',
      });
      // Landing dust
      const dust = this.scene.add.particles(this.x, this.y + 28, 'pt_dust', {
        speedX: { min: -70, max: 70 },
        speedY: { min: -40, max: -10 },
        scale: { start: 0.7, end: 0 },
        alpha: { start: 0.6, end: 0 },
        lifespan: 240,
        emitting: false,
      });
      dust.explode(5);
      this.scene.time.delayedCall(280, () => dust.destroy());
    }

    if (onGround) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME_MS;
      this.jumpsRemaining = 2;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
    }

    if (input.jumpJustPressed) {
      this.jumpBufferTimer = PHYSICS.JUMP_BUFFER_MS;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
    }

    // Horizontal movement
    const speedBoost = this.hasPowerUp('speed') ? 1.32 : 1;
    const maxSpeed = this.charDef.speed * speedBoost;
    const accel = this.onIce && onGround ? PHYSICS.ICE_ACCELERATION : PHYSICS.PLAYER_ACCELERATION;
    const drag = this.onIce && onGround ? PHYSICS.ICE_DRAG : PHYSICS.PLAYER_DRAG;

    if (this.hurtAnimTimer <= 120) {
      if (input.left) {
        body.setAccelerationX(-accel);
        this.setFlipX(true);
      } else if (input.right) {
        body.setAccelerationX(accel);
        this.setFlipX(false);
      } else {
        body.setAccelerationX(0);
        body.setDragX(drag);
      }
      if (Math.abs(body.velocity.x) > maxSpeed) {
        body.setVelocityX(Math.sign(body.velocity.x) * maxSpeed);
      }
    } else {
      body.setAccelerationX(0);
    }

    // Speed trail particles
    if (this.hasPowerUp('speed') && Math.abs(body.velocity.x) > 120) {
      this.trailTimer += delta;
      if (this.trailTimer >= 60) {
        this.trailTimer = 0;
        const ghost = this.scene.add.image(this.x, this.y, this.texture.key, this.frame.name);
        ghost.setFlipX(this.flipX);
        ghost.setTint(0x38bdf8);
        ghost.setAlpha(0.35);
        ghost.setDepth(18);
        this.scene.tweens.add({
          targets: ghost,
          alpha: 0,
          duration: 180,
          onComplete: () => ghost.destroy(),
        });
      }
    }

    // Jump / Double Jump with Coyote Time & Jump Buffer
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        body.setVelocityY(this.charDef.jumpForce);
        this.jumpsRemaining = 1;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        audioManager.playJump(false);
        this.setScale(0.86, 1.16);
        this.scene.tweens.add({ targets: this, scaleX: 1, scaleY: 1, duration: 150 });
      } else if (this.jumpsRemaining > 0) {
        body.setVelocityY(this.charDef.doubleJumpForce);
        this.jumpsRemaining = 0;
        this.jumpBufferTimer = 0;
        audioManager.playJump(true);
        this.emitBurst(0x7dd3fc, 8);
        this.setScale(0.84, 1.18);
        this.scene.tweens.add({ targets: this, scaleX: 1, scaleY: 1, duration: 150 });
      }
    }

    // Variable jump height cut when jump key released early
    if (!input.jumpHeld && body.velocity.y < -180) {
      body.setVelocityY(body.velocity.y * 0.92);
    }

    // Animations
    if (this.hurtAnimTimer > 0) {
      this.play(`${this.charId}_hurt`, true);
    } else if (!onGround) {
      if (body.velocity.y < 0) {
        this.play(`${this.charId}_jump`, true);
      } else {
        this.play(`${this.charId}_fall`, true);
      }
    } else if (Math.abs(body.velocity.x) > 20) {
      this.play(`${this.charId}_run`, true);
    } else {
      this.play(`${this.charId}_idle`, true);
    }

    this.wasOnGround = onGround;
    this.onIce = false; // reset each frame; collider sets true when touching ice
  }

  public override destroy(fromScene?: boolean): void {
    this.shieldGfx?.destroy();
    this.magnetGfx?.destroy();
    super.destroy(fromScene);
  }
}
