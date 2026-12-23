import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, PHYSICS, SCORES, WORLD_BY_ID } from '../config';
import { LEVELS, type LevelLayout } from '../data/levels';
import { Boss } from '../entities/Boss';
import { Collectible } from '../entities/Collectible';
import { Enemy } from '../entities/Enemy';
import { Player } from '../entities/Player';
import { audioManager } from '../systems/AudioManager';
import {
  gameBus,
  gameEvents,
  sharedTouchInput,
  type StartWorldPayload,
} from '../systems/EventBus';
import { saveManager } from '../systems/SaveManager';
import type { AchievementDef, CharacterId, EndSummary, WorldId } from '../types';

interface MovingPlatEntry {
  sprite: Phaser.Physics.Arcade.Image;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  speed: number;
  t: number;
  dir: number;
  prevX: number;
  prevY: number;
  ice: boolean;
}

interface CheckpointEntry {
  x: number;
  y: number;
  name: string;
  activated: boolean;
  sprite: Phaser.GameObjects.Image;
}

export class GameScene extends Phaser.Scene {
  private worldId: WorldId = 1;
  private charId: CharacterId = 'explorer';
  private level!: LevelLayout;
  private player!: Player;
  private enemies: Enemy[] = [];
  private collectibles: Collectible[] = [];
  private movingPlats: MovingPlatEntry[] = [];
  private checkpoints: CheckpointEntry[] = [];
  private boss: Boss | null = null;
  private bossGate: Phaser.Physics.Arcade.StaticGroup | null = null;
  private bossGateSprite: Phaser.GameObjects.Rectangle | null = null;
  private bossActivated = false;
  private bossDefeated = false;
  private exitPortal!: Phaser.Physics.Arcade.Sprite;

  private solidGroup!: Phaser.Physics.Arcade.StaticGroup;
  private iceGroup!: Phaser.Physics.Arcade.StaticGroup;
  private hazardGroup!: Phaser.Physics.Arcade.StaticGroup;
  private movingGroup!: Phaser.Physics.Arcade.Group;
  private hiddenTriggered = new Set<number>();

  private spawnPoint = { x: 120, y: 510 };
  private score = 0;
  private crystals = 0;
  private coins = 0;
  private enemiesDefeated = 0;
  private hiddenFound = 0;
  private elapsedMs = 0;
  private sessionAchievements: AchievementDef[] = [];
  private levelCompleteTriggered = false;
  private isGameOver = false;

  private storyBanner: { title: string; text: string } | null = null;
  private storyTimer = 0;
  private checkpointNotice: string | null = null;
  private checkpointTimer = 0;
  private achievementToast: AchievementDef | null = null;
  private achievementTimer = 0;

  private keys!: {
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    w: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };
  private jumpWasDown = false;
  private hudEmitTimer = 0;

  constructor() {
    super('GameScene');
  }

  init(data: StartWorldPayload): void {
    this.worldId = data?.worldId ?? 1;
    this.charId = data?.characterId ?? saveManager.getData().selectedCharacter;
    this.score = data?.carryScore ?? 0;
    this.crystals = data?.carryCrystals ?? 0;
    this.coins = data?.carryCoins ?? 0;
    this.enemiesDefeated = data?.carryEnemies ?? 0;
    this.hiddenFound = data?.carryHidden ?? 0;
    this.elapsedMs = data?.carryTimeMs ?? 0;

    this.enemies = [];
    this.collectibles = [];
    this.movingPlats = [];
    this.checkpoints = [];
    this.boss = null;
    this.bossGate = null;
    this.bossGateSprite = null;
    this.bossActivated = false;
    this.bossDefeated = false;
    this.hiddenTriggered.clear();
    this.sessionAchievements = [];
    this.levelCompleteTriggered = false;
    this.isGameOver = false;
    this.storyBanner = null;
    this.checkpointNotice = null;
    this.achievementToast = null;
    this.jumpWasDown = false;
  }

  create(): void {
    this.level = LEVELS[this.worldId];
    this.spawnPoint = { ...this.level.spawn };

    this.physics.world.gravity.y = PHYSICS.GRAVITY;
    this.physics.world.setBounds(0, 0, this.level.width, this.level.height + 140);

    audioManager.playMusic(`world${this.worldId}` as 'world1' | 'world2' | 'world3');
    gameBus.emit(gameEvents.SCREEN_CHANGED, { mode: 'PLAYING', worldId: this.worldId });

    this.buildBackground();
    this.buildTerrain();
    this.buildCheckpointsAndPortal();
    this.buildEnemiesAndCollectibles();

    if (this.worldId === 3 && this.level.bossArenaX) {
      this.buildBossArena();
    }

    this.player = new Player(this, this.spawnPoint.x, this.spawnPoint.y, this.charId);
    this.setupCollisions();
    this.setupCamera();
    this.setupControls();

    // Intro story banner
    const meta = WORLD_BY_ID[this.worldId];
    this.showStoryBanner(`${meta.subtitle}: ${meta.name}`, meta.storyIntro, 4400);

    this.cameras.main.fadeIn(350, 8, 16, 24);
    this.emitHud();
  }

  private buildBackground(): void {
    // Fixed sky backdrop with vertical gradient
    const sky = this.add.graphics().setScrollFactor(0).setDepth(-20);
    sky.fillGradientStyle(this.level.skyTop, this.level.skyTop, this.level.skyBottom, this.level.skyBottom, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Distant celestial orb
    const orbColor = this.worldId === 1 ? 0x6ee7b7 : this.worldId === 2 ? 0xe0f2fe : 0xfbbf24;
    this.add.circle(980, 140, 88, orbColor, 0.1).setScrollFactor(0).setDepth(-19);
    this.add.circle(980, 140, 50, orbColor, 0.28).setScrollFactor(0).setDepth(-19);
    this.add.circle(980, 140, 34, 0xf8fafc, 0.88).setScrollFactor(0).setDepth(-19);

    // Subtle stars
    for (let i = 0; i < 45; i++) {
      this.add
        .circle(
          Phaser.Math.Between(0, GAME_WIDTH),
          Phaser.Math.Between(0, 320),
          Phaser.Math.FloatBetween(1, 2),
          0xffffff,
          Phaser.Math.FloatBetween(0.25, 0.75)
        )
        .setScrollFactor(0.05)
        .setDepth(-18);
    }

    // Parallax clouds
    for (let i = 0; i < 12; i++) {
      const cloud = this.add.rectangle(
        i * 220 + Phaser.Math.Between(0, 90),
        Phaser.Math.Between(65, 220),
        Phaser.Math.Between(120, 220),
        Phaser.Math.Between(16, 26),
        this.worldId === 3 ? 0xc084fc : 0xbae6fd,
        0.1
      );
      cloud.setScrollFactor(0.16).setDepth(-16);
    }

    // Far parallax ridge
    const ridgeColor = this.worldId === 1 ? 0x0b2c26 : this.worldId === 2 ? 0x102a46 : 0x24132e;
    const ridge = this.add.graphics().setScrollFactor(0.24).setDepth(-14);
    ridge.fillStyle(ridgeColor, 1);
    ridge.beginPath();
    ridge.moveTo(0, GAME_HEIGHT);
    for (let x = 0; x <= 2400; x += 200) {
      ridge.lineTo(x, 380 + Math.sin(x * 0.008) * 75);
    }
    ridge.lineTo(2400, GAME_HEIGHT);
    ridge.closePath();
    ridge.fillPath();

    // Mid-ground world props (trees / snow pines / temple pillars)
    for (let x = 140; x < this.level.width; x += 260) {
      const prop = this.add.image(x + Phaser.Math.Between(-30, 30), 535, this.level.propKey);
      prop.setScale(Phaser.Math.FloatBetween(0.95, 1.35));
      prop.setAlpha(0.5);
      prop.setDepth(-6);
    }

    // Ambient floating weather particles
    if (this.worldId === 1) {
      this.add
        .particles(0, 0, 'pt_spark', {
          x: { min: 0, max: GAME_WIDTH },
          y: { min: 150, max: GAME_HEIGHT },
          lifespan: { min: 2500, max: 4500 },
          speedY: { min: -25, max: -5 },
          speedX: { min: -18, max: 18 },
          scale: { start: 0.7, end: 0 },
          tint: [0x6ee7b7, 0xfde047],
          frequency: 210,
          quantity: 1,
        })
        .setScrollFactor(0)
        .setDepth(5);
    } else if (this.worldId === 2) {
      this.add
        .particles(0, 0, 'pt_spark', {
          x: { min: 0, max: GAME_WIDTH },
          y: -10,
          lifespan: 4800,
          speedY: { min: 55, max: 115 },
          speedX: { min: -45, max: -10 },
          scale: { min: 0.45, max: 0.9 },
          alpha: { start: 0.85, end: 0.1 },
          tint: 0xf0f9ff,
          frequency: 75,
          quantity: 1,
        })
        .setScrollFactor(0)
        .setDepth(28);
    } else {
      this.add
        .particles(0, 0, 'pt_spark', {
          x: { min: 0, max: GAME_WIDTH },
          y: GAME_HEIGHT + 10,
          lifespan: 3600,
          speedY: { min: -75, max: -30 },
          speedX: { min: -18, max: 18 },
          scale: { start: 0.8, end: 0 },
          tint: [0xf59e0b, 0xf43f5e],
          frequency: 170,
          quantity: 1,
        })
        .setScrollFactor(0)
        .setDepth(5);
    }
  }

  private buildTerrain(): void {
    this.solidGroup = this.physics.add.staticGroup();
    this.iceGroup = this.physics.add.staticGroup();
    this.hazardGroup = this.physics.add.staticGroup();
    this.movingGroup = this.physics.add.group({ allowGravity: false, immovable: true });

    const ts = 48;

    // Ground blocks
    this.level.grounds.forEach((g) => {
      const cols = Math.ceil(g.width / ts);
      const rows = Math.ceil((g.height ?? 160) / ts);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tx = g.x + c * ts + ts / 2;
          const ty = g.y + r * ts + ts / 2;
          const group = g.ice ? this.iceGroup : this.solidGroup;
          const tile = group.create(tx, ty, this.level.tileKey) as Phaser.Physics.Arcade.Sprite;
          tile.setDepth(4);
          if (r > 0) tile.setTint(0x9ca3af);
          tile.refreshBody();
        }
      }
    });

    // Elevated platforms
    this.level.platforms.forEach((p) => {
      const plat = (p.ice ? this.iceGroup : this.solidGroup).create(
        p.x + p.width / 2,
        p.y + 11,
        this.level.platKey
      ) as Phaser.Physics.Arcade.Sprite;
      plat.setDisplaySize(p.width, 22);
      plat.setDepth(6);
      plat.refreshBody();
    });

    // Moving platforms
    this.level.movingPlatforms.forEach((mp) => {
      const w = mp.width ?? 110;
      const sprite = this.physics.add.image(mp.x + w / 2, mp.y + 11, this.level.platKey);
      sprite.setDisplaySize(w, 22);
      sprite.setDepth(7);
      const body = sprite.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(false);
      body.setImmovable(true);
      this.movingGroup.add(sprite);

      this.movingPlats.push({
        sprite,
        startX: mp.x + w / 2,
        startY: mp.y + 11,
        endX: mp.endX + w / 2,
        endY: mp.endY + 11,
        speed: mp.speed,
        t: 0,
        dir: 1,
        prevX: mp.x + w / 2,
        prevY: mp.y + 11,
        ice: Boolean(mp.ice),
      });
    });

    // Spikes / hazards
    this.level.hazards.forEach((h) => {
      const count = h.count ?? 2;
      for (let i = 0; i < count; i++) {
        const s = this.hazardGroup.create(h.x + i * 36 + 18, h.y + 12, 'hazard_spike') as Phaser.Physics.Arcade.Sprite;
        s.setDepth(8);
        s.refreshBody();
        s.body!.setSize(28, 16);
        s.body!.setOffset(4, 8);
      }
    });

    // Subtle shimmering signifier for hidden bonus areas
    this.level.hiddenZones.forEach((hz) => {
      this.add
        .rectangle(hz.x + hz.width / 2, hz.y + hz.height / 2, hz.width, hz.height, 0xfde047, 0.06)
        .setDepth(2);
      this.add
        .particles(hz.x + hz.width / 2, hz.y + hz.height / 2, 'pt_star', {
          x: { min: -hz.width / 2, max: hz.width / 2 },
          y: { min: -hz.height / 2, max: hz.height / 2 },
          lifespan: 1500,
          scale: { start: 0.65, end: 0 },
          tint: 0xfde047,
          frequency: 360,
          quantity: 1,
        })
        .setDepth(3);
    });
  }

  private buildCheckpointsAndPortal(): void {
    this.level.checkpoints.forEach((cp) => {
      const sprite = this.add.image(cp.x, cp.y + 28, 'checkpoint_off').setDepth(9);
      this.checkpoints.push({
        x: cp.x,
        y: cp.y,
        name: cp.name,
        activated: false,
        sprite,
      });
    });

    // Glowing aura behind exit portal
    this.add.circle(this.level.portal.x, this.level.portal.y + 52, 74, 0x38bdf8, 0.16).setDepth(7);
    this.exitPortal = this.physics.add.staticSprite(this.level.portal.x, this.level.portal.y + 52, 'exit_portal');
    this.exitPortal.setDepth(8);
    this.exitPortal.refreshBody();

    this.tweens.add({
      targets: this.exitPortal,
      scaleX: 1.04,
      scaleY: 1.03,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  private buildEnemiesAndCollectibles(): void {
    this.level.enemies.forEach((e) => {
      const enemy = new Enemy(this, e.x, e.y, e.type, e.patrolMinX, e.patrolMaxX, e.rangeY);
      this.enemies.push(enemy);
    });

    this.level.collectibles.forEach((c) => {
      const item = new Collectible(this, c.x, c.y, c.type);
      this.collectibles.push(item);
    });
  }

  private buildBossArena(): void {
    const arenaStart = this.level.bossArenaX!;
    this.bossGate = this.physics.add.staticGroup();

    // Hide portal softly until boss falls
    this.exitPortal.setAlpha(0.28);

    this.boss = new Boss(this, arenaStart + 680, 410, arenaStart + 30, this.level.width - 100, 600, () => {
      this.onBossDefeated();
    });

    // Warning title banner pedestal
    this.add.image(arenaStart + 60, 510, 'bg_pillar').setDepth(2).setAlpha(0.9);
  }

  private lockBossArena(): void {
    if (this.bossActivated || !this.level.bossArenaX || !this.boss) return;
    this.bossActivated = true;
    audioManager.playMusic('boss');

    const gx = this.level.bossArenaX - 24;
    this.bossGateSprite = this.add.rectangle(gx, 360, 24, 520, 0xf43f5e, 0.55).setDepth(14);
    const body = this.physics.add.staticImage(gx, 360, 'pt_spark').setVisible(false);
    body.setDisplaySize(24, 520).refreshBody();
    this.bossGate!.add(body);
    this.physics.add.collider(this.player, this.bossGate!);

    this.boss.activate();
    this.showStoryBanner('Boss Battle', 'The Crystal Destroyer awakens! Dodge its attacks and stomp the golden core when stunned.', 3800);
  }

  private onBossDefeated(): void {
    this.bossDefeated = true;
    this.score += SCORES.BOSS_DEFEAT;
    this.exitPortal.setAlpha(1);
    this.bossGate?.clear(true, true);
    this.bossGateSprite?.destroy();
    this.bossGateSprite = null;

    const ach = saveManager.unlockAchievement('world_saver');
    if (ach) this.queueAchievementToast(ach);

    this.showStoryBanner('The Core Restored!', 'The Crystal Destroyer is defeated. Enter the glowing portal to save the Lost World!', 4500);
    audioManager.playLevelComplete();
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.solidGroup);
    this.physics.add.collider(this.player, this.iceGroup, () => {
      this.player.onIce = true;
    });
    this.physics.add.collider(this.player, this.movingGroup, (_p, platObj) => {
      const plat = platObj as Phaser.Physics.Arcade.Image;
      const entry = this.movingPlats.find((m) => m.sprite === plat);
      if (entry) {
        if (entry.ice) this.player.onIce = true;
        const pBody = this.player.body as Phaser.Physics.Arcade.Body;
        if (pBody.touching.down) {
          this.player.x += plat.x - entry.prevX;
        }
      }
    });

    // Enemy terrain collisions
    this.enemies.forEach((enemy) => {
      if (enemy.enemyType !== 'bat') {
        this.physics.add.collider(enemy, this.solidGroup);
        this.physics.add.collider(enemy, this.iceGroup);
      }
    });

    // Player vs Hazards
    this.physics.add.overlap(this.player, this.hazardGroup, (_p, haz) => {
      const h = haz as Phaser.Physics.Arcade.Sprite;
      const hurt = this.player.takeDamage(h.x, 1);
      if (hurt && this.player.hp <= 0) {
        this.triggerGameOver();
      }
    });

    // Player vs Enemies
    this.physics.add.overlap(this.player, this.enemies, (_p, eObj) => {
      const enemy = eObj as Enemy;
      if (enemy.isDead || this.levelCompleteTriggered || this.isGameOver) return;

      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      const isStomp = pBody.velocity.y > 40 && this.player.y < enemy.y - 8;

      if (isStomp) {
        const died = enemy.takeStompDamage();
        this.player.bounce();
        audioManager.playStomp();
        if (died) {
          this.enemiesDefeated++;
          this.score += SCORES.ENEMY;
          this.spawnPopup(enemy.x, enemy.y - 24, `+${SCORES.ENEMY}`, '#34d399');
          const unlocked = saveManager.addStats({ enemies: 1 });
          if (unlocked.length) this.queueAchievementToast(unlocked[0]);
        } else {
          this.spawnPopup(enemy.x, enemy.y - 32, 'Crack!', '#fbbf24');
        }
      } else {
        const hurt = this.player.takeDamage(enemy.x, 1);
        if (hurt && this.player.hp <= 0) {
          this.triggerGameOver();
        }
      }
    });

    // Player vs Boss & Boss Projectiles
    if (this.boss) {
      this.physics.add.overlap(this.player, this.boss, () => {
        if (!this.boss || this.boss.state === 'defeated' || this.boss.state === 'dormant') return;
        const pBody = this.player.body as Phaser.Physics.Arcade.Body;
        if (this.boss.isVulnerable() && pBody.velocity.y > 10 && this.player.y < this.boss.y - 12) {
          if (this.boss.takeDamageFromStomp()) {
            this.player.bounce(-510);
            this.spawnPopup(this.boss.x, this.boss.y - 70, 'CORE HIT!', '#fde047');
          }
        } else if (!this.boss.isVulnerable()) {
          const hurt = this.player.takeDamage(this.boss.x, 1);
          if (hurt && this.player.hp <= 0) this.triggerGameOver();
        }
      });

      this.physics.add.overlap(this.player, this.boss.projectiles, (_p, projObj) => {
        const proj = projObj as Phaser.Physics.Arcade.Sprite;
        if (!proj.active) return;
        const hurt = this.player.takeDamage(proj.x, 1);
        proj.destroy();
        if (hurt && this.player.hp <= 0) this.triggerGameOver();
      });
    }

    // Player vs Collectibles
    this.physics.add.overlap(this.player, this.collectibles, (_p, cObj) => {
      const item = cObj as Collectible;
      if (item.collected) return;
      item.collect();

      if (item.itemType === 'coin') {
        this.coins++;
        this.score += SCORES.COIN;
        audioManager.playCoin();
        this.spawnPopup(item.x, item.y - 16, `+${SCORES.COIN}`, '#fde047');
        const unlocked = saveManager.addStats({ coins: 1 });
        if (unlocked.length) this.queueAchievementToast(unlocked[0]);
      } else if (item.itemType === 'crystal') {
        this.crystals++;
        this.score += SCORES.CRYSTAL;
        audioManager.playCrystal();
        this.spawnPopup(item.x, item.y - 20, `+${SCORES.CRYSTAL}`, '#38bdf8');
        const unlocked = saveManager.addStats({ crystals: 1 });
        if (unlocked.length) this.queueAchievementToast(unlocked[0]);
      } else if (item.itemType === 'health') {
        this.player.heal(1);
        audioManager.playHealth();
        this.spawnPopup(item.x, item.y - 20, '+1 HP', '#fb7185');
      } else {
        this.player.grantPowerUp(item.itemType);
        const label =
          item.itemType === 'speed' ? 'SPEED BOOST' : item.itemType === 'shield' ? 'SHIELD ON' : 'MAGNET ON';
        this.spawnPopup(item.x, item.y - 24, label, '#e0f2fe');
      }
    });

    // Player vs Exit Portal
    this.physics.add.overlap(this.player, this.exitPortal, () => {
      if (this.levelCompleteTriggered || this.isGameOver) return;
      if (this.worldId === 3 && !this.bossDefeated) {
        return;
      }
      this.triggerLevelComplete();
    });
  }

  private setupCamera(): void {
    this.cameras.main.setBounds(0, 0, this.level.width, this.level.height);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.08);
    this.cameras.main.setDeadzone(110, 80);
  }

  private setupControls(): void {
    const kb = this.input.keyboard!;
    this.keys = {
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };

    kb.on('keydown-ESC', () => {
      if (!this.levelCompleteTriggered && !this.isGameOver) {
        this.pauseGame();
      }
    });
  }

  public pauseGame(): void {
    if (this.scene.isPaused('GameScene')) return;
    audioManager.playMenuClick();
    this.scene.pause('GameScene');
    this.scene.launch('PauseScene');
    gameBus.emit(gameEvents.SCREEN_CHANGED, { mode: 'PAUSED', worldId: this.worldId });
  }

  private triggerLevelComplete(): void {
    this.levelCompleteTriggered = true;
    this.player.setVictoryPose();
    this.score += SCORES.LEVEL_COMPLETE;
    saveManager.recordWorldComplete(this.worldId, this.crystals, this.score);

    const burst = this.add.particles(this.exitPortal.x, this.exitPortal.y, 'pt_star', {
      speed: { min: 80, max: 280 },
      scale: { start: 1.5, end: 0 },
      lifespan: 700,
      tint: [0x38bdf8, 0xfde047, 0x6ee7b7],
      emitting: false,
    });
    burst.setDepth(30);
    burst.explode(34);

    if (this.worldId < 3) {
      audioManager.playLevelComplete();
      const meta = WORLD_BY_ID[this.worldId];
      this.showStoryBanner(`${meta.name} Restored!`, meta.storyOutro, 2600);
      this.time.delayedCall(2000, () => {
        this.cameras.main.fadeOut(380, 8, 16, 24);
        this.time.delayedCall(400, () => {
          this.scene.start('GameScene', {
            worldId: (this.worldId + 1) as WorldId,
            characterId: this.charId,
            carryScore: this.score,
            carryCrystals: this.crystals,
            carryCoins: this.coins,
            carryEnemies: this.enemiesDefeated,
            carryHidden: this.hiddenFound,
            carryTimeMs: this.elapsedMs,
          });
        });
      });
    } else {
      audioManager.playVictory();
      const isNewBest = saveManager.recordBestScore(this.score, this.worldId);
      const summary: EndSummary = {
        score: this.score,
        bestScore: saveManager.getData().bestScore,
        isNewBest,
        crystals: this.crystals,
        totalCrystals: saveManager.getData().totalCrystals,
        coins: this.coins,
        enemiesDefeated: this.enemiesDefeated,
        levelsCompleted: 3,
        elapsedMs: this.elapsedMs,
        worldId: this.worldId,
        unlockedAchievements: this.sessionAchievements,
        hiddenFound: this.hiddenFound,
      };
      this.time.delayedCall(1200, () => {
        this.scene.start('VictoryScene', summary);
      });
    }
  }

  private triggerGameOver(): void {
    if (this.isGameOver) return;
    this.isGameOver = true;
    audioManager.playGameOver();
    const isNewBest = saveManager.recordBestScore(this.score, this.worldId);
    const summary: EndSummary = {
      score: this.score,
      bestScore: saveManager.getData().bestScore,
      isNewBest,
      crystals: this.crystals,
      totalCrystals: saveManager.getData().totalCrystals,
      coins: this.coins,
      enemiesDefeated: this.enemiesDefeated,
      levelsCompleted: Math.max(0, this.worldId - 1),
      elapsedMs: this.elapsedMs,
      worldId: this.worldId,
      unlockedAchievements: this.sessionAchievements,
      hiddenFound: this.hiddenFound,
    };
    this.cameras.main.fadeOut(450, 8, 10, 18);
    this.time.delayedCall(480, () => {
      this.scene.start('GameOverScene', summary);
    });
  }

  private showStoryBanner(title: string, text: string, durationMs: number): void {
    this.storyBanner = { title, text };
    this.storyTimer = durationMs;
  }

  private queueAchievementToast(ach: AchievementDef): void {
    this.sessionAchievements.push(ach);
    this.achievementToast = ach;
    this.achievementTimer = 3200;
  }

  private spawnPopup(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Outfit, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color,
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(32);
    this.tweens.add({
      targets: label,
      y: y - 42,
      alpha: 0,
      duration: 720,
      ease: 'Cubic.Out',
      onComplete: () => label.destroy(),
    });
  }

  private emitHud(): void {
    const meta = WORLD_BY_ID[this.worldId];
    const progress = Phaser.Math.Clamp(this.player.x / Math.max(1, this.level.portal.x), 0, 1);
    gameBus.emit(gameEvents.HUD_UPDATED, {
      worldId: this.worldId,
      worldName: meta.name,
      characterId: this.charId,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      score: this.score,
      crystals: this.crystals,
      crystalTarget: meta.crystalTarget,
      coins: this.coins,
      enemiesDefeated: this.enemiesDefeated,
      progress,
      elapsedMs: this.elapsedMs,
      activePowerUps: this.player.getActivePowerUps(),
      boss: this.boss ? this.boss.getHudState() : null,
      storyBanner: this.storyBanner,
      checkpointNotice: this.checkpointNotice,
      achievementToast: this.achievementToast,
      isBossArena: this.bossActivated && !this.bossDefeated,
      hasShield: this.player.hasPowerUp('shield'),
    });
  }

  update(time: number, delta: number): void {
    if (this.isGameOver) return;

    const dt = delta / 1000;
    if (!this.levelCompleteTriggered) {
      this.elapsedMs += delta;
    }

    // Banner timers
    if (this.storyTimer > 0) {
      this.storyTimer -= delta;
      if (this.storyTimer <= 0) this.storyBanner = null;
    }
    if (this.checkpointTimer > 0) {
      this.checkpointTimer -= delta;
      if (this.checkpointTimer <= 0) this.checkpointNotice = null;
    }
    if (this.achievementTimer > 0) {
      this.achievementTimer -= delta;
      if (this.achievementTimer <= 0) this.achievementToast = null;
    }

    // Move platforms smoothly
    this.movingPlats.forEach((mp) => {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;
      const dist = Math.max(1, Phaser.Math.Distance.Between(mp.startX, mp.startY, mp.endX, mp.endY));
      mp.t += (mp.speed * dt * mp.dir) / dist;
      if (mp.t >= 1) {
        mp.t = 1;
        mp.dir = -1;
      } else if (mp.t <= 0) {
        mp.t = 0;
        mp.dir = 1;
      }
      const nx = Phaser.Math.Linear(mp.startX, mp.endX, mp.t);
      const ny = Phaser.Math.Linear(mp.startY, mp.endY, mp.t);
      const body = mp.sprite.body as Phaser.Physics.Arcade.Body;
      body.setVelocity((nx - mp.sprite.x) / Math.max(0.008, dt), (ny - mp.sprite.y) / Math.max(0.008, dt));
      mp.sprite.setPosition(nx, ny);
    });

    // Combine Keyboard + Touch Controls
    const left = this.keys.left.isDown || this.keys.a.isDown || sharedTouchInput.left;
    const right = this.keys.right.isDown || this.keys.d.isDown || sharedTouchInput.right;
    const jumpHeld =
      this.keys.up.isDown || this.keys.w.isDown || this.keys.space.isDown || sharedTouchInput.jumpHeld;
    const jumpJustPressed = (jumpHeld && !this.jumpWasDown) || sharedTouchInput.jumpPressed;
    sharedTouchInput.jumpPressed = false;
    this.jumpWasDown = jumpHeld;

    this.player.updatePlayer(delta, { left, right, jumpJustPressed, jumpHeld });

    // Fall into chasm handling -> damage & respawn at last checkpoint
    if (this.player.y > this.level.height + 60) {
      const died = this.player.hp <= 1 && !this.player.hasPowerUp('shield');
      this.player.takeDamage(this.player.x, 1);
      if (died || this.player.hp <= 0) {
        this.triggerGameOver();
        return;
      } else {
        this.player.setPosition(this.spawnPoint.x, this.spawnPoint.y - 16);
        (this.player.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
      }
    }

    // Checkpoints activation
    this.checkpoints.forEach((cp) => {
      if (!cp.activated && Math.abs(this.player.x - cp.x) < 42 && Math.abs(this.player.y - cp.y) < 76) {
        cp.activated = true;
        cp.sprite.setTexture('checkpoint_on');
        this.spawnPoint = { x: cp.x, y: cp.y - 24 };
        this.checkpointNotice = `Checkpoint saved: ${cp.name}`;
        this.checkpointTimer = 2600;
        audioManager.playCheckpoint();
        const burst = this.add.particles(cp.x, cp.y, 'pt_star', {
          speed: { min: 40, max: 140 },
          scale: { start: 1, end: 0 },
          lifespan: 450,
          tint: 0x38bdf8,
          emitting: false,
        });
        burst.explode(14);
        this.time.delayedCall(500, () => burst.destroy());
      }
    });

    // Hidden Bonus Areas discovery
    this.level.hiddenZones.forEach((hz, idx) => {
      if (this.hiddenTriggered.has(idx)) return;
      if (
        this.player.x >= hz.x &&
        this.player.x <= hz.x + hz.width &&
        this.player.y >= hz.y &&
        this.player.y <= hz.y + hz.height
      ) {
        this.hiddenTriggered.add(idx);
        this.hiddenFound++;
        this.score += SCORES.HIDDEN_AREA;
        audioManager.playHiddenArea();
        this.spawnPopup(this.player.x, this.player.y - 44, `HIDDEN AREA +${SCORES.HIDDEN_AREA}`, '#fde047');
        const unlocked = saveManager.addStats({ hidden: 1 });
        if (unlocked.length) this.queueAchievementToast(unlocked[0]);
      }
    });

    // Update enemies
    this.enemies.forEach((e) => {
      e.updateEnemy(delta, this.player.x, this.player.y, time);
    });

    // Update collectibles
    const magnetOn = this.player.hasPowerUp('magnet');
    this.collectibles.forEach((c) => {
      c.updateCollectible(time, this.player.x, this.player.y, magnetOn);
    });

    // Boss arena entry & update
    if (this.level.bossArenaX && !this.bossActivated && this.player.x > this.level.bossArenaX + 60) {
      this.lockBossArena();
    }
    if (this.boss && this.bossActivated) {
      this.boss.updateBoss(delta, this.player.x, this.player.y, time);
    }

    // Throttle React HUD snapshot updates (~18 fps for silky smooth gauges with zero React overhead)
    this.hudEmitTimer += delta;
    if (this.hudEmitTimer >= 55) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }
}
