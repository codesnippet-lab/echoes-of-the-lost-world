import type { CollectibleType, EnemyType, WorldId } from '../types';

export interface PlatformDef {
  x: number;
  y: number;
  width: number;
  height?: number;
  ice?: boolean;
  hiddenCover?: boolean;
}

export interface MovingPlatformDef {
  x: number;
  y: number;
  endX: number;
  endY: number;
  speed: number;
  width?: number;
  ice?: boolean;
}

export interface CollectibleDef {
  x: number;
  y: number;
  type: CollectibleType;
}

export interface EnemySpawnDef {
  x: number;
  y: number;
  type: EnemyType;
  patrolMinX: number;
  patrolMaxX: number;
  rangeY?: number;
}

export interface HazardDef {
  x: number;
  y: number;
  count?: number;
}

export interface HiddenZoneDef {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export interface LevelLayout {
  worldId: WorldId;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  portal: { x: number; y: number };
  checkpoints: Array<{ x: number; y: number; name: string }>;
  grounds: PlatformDef[];
  platforms: PlatformDef[];
  movingPlatforms: MovingPlatformDef[];
  hazards: HazardDef[];
  enemies: EnemySpawnDef[];
  collectibles: CollectibleDef[];
  hiddenZones: HiddenZoneDef[];
  bossArenaX?: number;
  skyTop: number;
  skyBottom: number;
  ambientColor: number;
  tileKey: string;
  platKey: string;
  propKey: string;
}

export const LEVELS: Record<WorldId, LevelLayout> = {
  // WORLD 1: THE MYSTIC FOREST
  1: {
    worldId: 1,
    width: 4400,
    height: 760,
    spawn: { x: 120, y: 510 },
    portal: { x: 4200, y: 492 },
    skyTop: 0x06201f,
    skyBottom: 0x164e3e,
    ambientColor: 0x6ee7b7,
    tileKey: 'tile_w1',
    platKey: 'plat_w1',
    propKey: 'bg_tree',
    checkpoints: [
      { x: 1460, y: 544, name: 'Whispering Clearing' },
      { x: 2880, y: 496, name: 'Canopy Shrine' },
    ],
    grounds: [
      { x: 0, y: 600, width: 920, height: 160 },
      { x: 1080, y: 600, width: 620, height: 160 },
      { x: 1860, y: 600, width: 520, height: 160 },
      { x: 2660, y: 552, width: 620, height: 208 },
      { x: 3480, y: 600, width: 920, height: 160 },
    ],
    platforms: [
      { x: 340, y: 490, width: 192 },
      { x: 620, y: 390, width: 160 },
      // High hidden tree-top bonus alcove!
      { x: 640, y: 210, width: 220 },
      { x: 1180, y: 470, width: 160 },
      { x: 1580, y: 440, width: 192 },
      { x: 2020, y: 470, width: 180 },
      { x: 2260, y: 360, width: 160 },
      { x: 2980, y: 430, width: 180 },
      { x: 3180, y: 310, width: 192 },
      { x: 3620, y: 460, width: 180 },
      { x: 3860, y: 370, width: 180 },
    ],
    movingPlatforms: [
      { x: 930, y: 540, endX: 1040, endY: 540, speed: 65, width: 110 },
      { x: 1715, y: 500, endX: 1810, endY: 420, speed: 75, width: 110 },
      { x: 2430, y: 520, endX: 2560, endY: 460, speed: 80, width: 110 },
      { x: 3310, y: 520, endX: 3430, endY: 440, speed: 85, width: 110 },
    ],
    hazards: [
      { x: 740, y: 576, count: 2 },
      { x: 1930, y: 576, count: 2 },
      { x: 2820, y: 528, count: 2 },
      { x: 3760, y: 576, count: 3 },
    ],
    enemies: [
      { x: 520, y: 568, type: 'slime', patrolMinX: 360, patrolMaxX: 690 },
      { x: 1240, y: 568, type: 'slime', patrolMinX: 1120, patrolMaxX: 1410 },
      { x: 1650, y: 320, type: 'bat', patrolMinX: 1520, patrolMaxX: 1840, rangeY: 36 },
      { x: 2140, y: 568, type: 'slime', patrolMinX: 2020, patrolMaxX: 2340 },
      { x: 2520, y: 310, type: 'bat', patrolMinX: 2350, patrolMaxX: 2680, rangeY: 42 },
      { x: 3060, y: 520, type: 'slime', patrolMinX: 2940, patrolMaxX: 3220 },
      { x: 3680, y: 568, type: 'slime', patrolMinX: 3520, patrolMaxX: 3740 },
      { x: 3940, y: 260, type: 'bat', patrolMinX: 3760, patrolMaxX: 4120, rangeY: 35 },
    ],
    hiddenZones: [
      { x: 640, y: 120, width: 220, height: 110, label: 'Hidden Treetop Alcove' },
    ],
    collectibles: [
      // Intro trail
      { x: 260, y: 550, type: 'coin' },
      { x: 310, y: 550, type: 'coin' },
      { x: 436, y: 440, type: 'crystal' },
      { x: 695, y: 340, type: 'crystal' },
      { x: 760, y: 340, type: 'coin' },
      // Hidden treetop stash
      { x: 700, y: 165, type: 'crystal' },
      { x: 750, y: 165, type: 'magnet' },
      { x: 800, y: 165, type: 'coin' },
      // Section 2
      { x: 1160, y: 550, type: 'coin' },
      { x: 1260, y: 420, type: 'crystal' },
      { x: 1350, y: 550, type: 'speed' },
      { x: 1676, y: 390, type: 'crystal' },
      // Section 3
      { x: 1990, y: 550, type: 'coin' },
      { x: 2110, y: 420, type: 'coin' },
      { x: 2340, y: 310, type: 'crystal' },
      { x: 2260, y: 550, type: 'health' },
      // Section 4
      { x: 2740, y: 500, type: 'coin' },
      { x: 3060, y: 380, type: 'coin' },
      { x: 3270, y: 260, type: 'crystal' },
      { x: 3200, y: 500, type: 'shield' },
      // Final climb
      { x: 3710, y: 410, type: 'coin' },
      { x: 3950, y: 320, type: 'crystal' },
      { x: 4070, y: 550, type: 'coin' },
      { x: 4120, y: 550, type: 'coin' },
    ],
  },

  // WORLD 2: THE FROZEN KINGDOM
  2: {
    worldId: 2,
    width: 4800,
    height: 760,
    spawn: { x: 120, y: 510 },
    portal: { x: 4580, y: 492 },
    skyTop: 0x081a30,
    skyBottom: 0x1e4e79,
    ambientColor: 0xbae6fd,
    tileKey: 'tile_w2',
    platKey: 'plat_w2',
    propKey: 'bg_pine',
    checkpoints: [
      { x: 1580, y: 544, name: 'Glacier Arch' },
      { x: 3200, y: 496, name: 'Frostbound Spire' },
    ],
    grounds: [
      { x: 0, y: 600, width: 780, height: 160, ice: true },
      { x: 1000, y: 600, width: 740, height: 160, ice: true },
      { x: 2040, y: 600, width: 640, height: 160, ice: true },
      { x: 2980, y: 552, width: 680, height: 208, ice: true },
      { x: 3920, y: 600, width: 880, height: 160, ice: true },
    ],
    platforms: [
      { x: 320, y: 470, width: 170, ice: true },
      { x: 560, y: 350, width: 170, ice: true },
      { x: 1120, y: 460, width: 180, ice: true },
      { x: 1380, y: 340, width: 160, ice: true },
      // Hidden glacial ledge
      { x: 1460, y: 180, width: 220, ice: true },
      { x: 2180, y: 450, width: 180, ice: true },
      { x: 2420, y: 330, width: 160, ice: true },
      { x: 3120, y: 400, width: 170, ice: true },
      { x: 3420, y: 290, width: 170, ice: true },
      { x: 4080, y: 440, width: 180, ice: true },
      { x: 4320, y: 330, width: 170, ice: true },
    ],
    movingPlatforms: [
      { x: 800, y: 520, endX: 930, endY: 460, speed: 90, width: 110, ice: true },
      { x: 1780, y: 500, endX: 1960, endY: 400, speed: 95, width: 110, ice: true },
      { x: 2710, y: 510, endX: 2900, endY: 420, speed: 105, width: 110, ice: true },
      { x: 3690, y: 500, endX: 3860, endY: 390, speed: 110, width: 110, ice: true },
    ],
    hazards: [
      { x: 640, y: 576, count: 2 },
      { x: 1280, y: 576, count: 2 },
      { x: 2260, y: 576, count: 3 },
      { x: 3340, y: 528, count: 2 },
      { x: 4160, y: 576, count: 3 },
    ],
    enemies: [
      { x: 480, y: 560, type: 'ice', patrolMinX: 300, patrolMaxX: 600 },
      { x: 1180, y: 560, type: 'ice', patrolMinX: 1040, patrolMaxX: 1260 },
      { x: 1460, y: 560, type: 'slime', patrolMinX: 1360, patrolMaxX: 1620 },
      { x: 1850, y: 290, type: 'bat', patrolMinX: 1680, patrolMaxX: 2040, rangeY: 42 },
      { x: 2140, y: 560, type: 'ice', patrolMinX: 2060, patrolMaxX: 2230 },
      { x: 2540, y: 560, type: 'ice', patrolMinX: 2400, patrolMaxX: 2640 },
      { x: 2820, y: 280, type: 'bat', patrolMinX: 2650, patrolMaxX: 2980, rangeY: 45 },
      { x: 3180, y: 512, type: 'ice', patrolMinX: 3020, patrolMaxX: 3300 },
      { x: 3560, y: 512, type: 'ice', patrolMinX: 3440, patrolMaxX: 3630 },
      { x: 4060, y: 560, type: 'ice', patrolMinX: 3940, patrolMaxX: 4130 },
      { x: 4380, y: 230, type: 'bat', patrolMinX: 4180, patrolMaxX: 4540, rangeY: 40 },
    ],
    hiddenZones: [
      { x: 1460, y: 90, width: 220, height: 110, label: 'Hidden Crystal Spire' },
    ],
    collectibles: [
      { x: 250, y: 550, type: 'coin' },
      { x: 405, y: 420, type: 'crystal' },
      { x: 645, y: 300, type: 'crystal' },
      { x: 520, y: 550, type: 'coin' },
      { x: 1200, y: 410, type: 'crystal' },
      { x: 1460, y: 290, type: 'coin' },
      // Hidden spire rewards
      { x: 1520, y: 135, type: 'crystal' },
      { x: 1575, y: 135, type: 'shield' },
      { x: 1630, y: 135, type: 'coin' },
      // Mid sections
      { x: 1870, y: 350, type: 'crystal' },
      { x: 2270, y: 400, type: 'coin' },
      { x: 2500, y: 280, type: 'crystal' },
      { x: 2480, y: 550, type: 'speed' },
      { x: 2600, y: 550, type: 'health' },
      { x: 2810, y: 370, type: 'crystal' },
      { x: 3205, y: 350, type: 'coin' },
      { x: 3500, y: 240, type: 'crystal' },
      { x: 3480, y: 500, type: 'magnet' },
      { x: 3775, y: 340, type: 'crystal' },
      { x: 4170, y: 390, type: 'coin' },
      { x: 4405, y: 280, type: 'crystal' },
      { x: 4480, y: 550, type: 'coin' },
      { x: 4520, y: 550, type: 'coin' },
    ],
  },

  // WORLD 3: THE ANCIENT RUINS + FINAL BOSS
  3: {
    worldId: 3,
    width: 5200,
    height: 760,
    spawn: { x: 120, y: 510 },
    portal: { x: 5010, y: 492 },
    bossArenaX: 4040,
    skyTop: 0x181024,
    skyBottom: 0x451a36,
    ambientColor: 0xfbbf24,
    tileKey: 'tile_w3',
    platKey: 'plat_w3',
    propKey: 'bg_pillar',
    checkpoints: [
      { x: 1840, y: 544, name: 'Hall of Echoes' },
      { x: 3820, y: 544, name: 'Sanctum Gate' },
    ],
    grounds: [
      { x: 0, y: 600, width: 920, height: 160 },
      { x: 1120, y: 600, width: 880, height: 160 },
      { x: 2220, y: 600, width: 720, height: 160 },
      { x: 3160, y: 600, width: 2040, height: 160 }, // Wide temple floor leading straight into the Boss Arena!
    ],
    platforms: [
      { x: 320, y: 470, width: 170 },
      { x: 580, y: 350, width: 160 },
      { x: 1260, y: 460, width: 180 },
      { x: 1560, y: 350, width: 180 },
      // Hidden vault high above Hall of Echoes
      { x: 1680, y: 180, width: 240 },
      { x: 2380, y: 460, width: 180 },
      { x: 2660, y: 340, width: 160 },
      { x: 3360, y: 450, width: 180 },
      // Boss Arena flanking ledges for dodging shockwaves & jumping onto core!
      { x: 4080, y: 450, width: 150 },
      { x: 4440, y: 390, width: 150 },
      { x: 4800, y: 450, width: 150 },
    ],
    movingPlatforms: [
      { x: 940, y: 520, endX: 1080, endY: 440, speed: 95, width: 110 },
      { x: 2030, y: 520, endX: 2170, endY: 410, speed: 105, width: 110 },
      { x: 2960, y: 500, endX: 3110, endY: 400, speed: 100, width: 110 },
    ],
    hazards: [
      { x: 700, y: 576, count: 3 },
      { x: 1460, y: 576, count: 3 },
      { x: 2540, y: 576, count: 3 },
      { x: 3420, y: 576, count: 3 },
    ],
    enemies: [
      { x: 520, y: 544, type: 'guardian', patrolMinX: 360, patrolMaxX: 660 },
      { x: 1280, y: 544, type: 'guardian', patrolMinX: 1150, patrolMaxX: 1420 },
      { x: 1640, y: 260, type: 'bat', patrolMinX: 1480, patrolMaxX: 1880, rangeY: 40 },
      { x: 2340, y: 544, type: 'guardian', patrolMinX: 2240, patrolMaxX: 2500 },
      { x: 2740, y: 560, type: 'ice', patrolMinX: 2680, patrolMaxX: 2900 },
      { x: 3040, y: 290, type: 'bat', patrolMinX: 2880, patrolMaxX: 3200, rangeY: 40 },
      { x: 3640, y: 544, type: 'guardian', patrolMinX: 3560, patrolMaxX: 3760 },
    ],
    hiddenZones: [
      { x: 1680, y: 90, width: 240, height: 110, label: 'Hidden Relic Vault' },
    ],
    collectibles: [
      { x: 240, y: 550, type: 'coin' },
      { x: 405, y: 420, type: 'crystal' },
      { x: 660, y: 300, type: 'crystal' },
      { x: 1350, y: 410, type: 'crystal' },
      { x: 1650, y: 300, type: 'coin' },
      // Hidden vault stash
      { x: 1740, y: 135, type: 'crystal' },
      { x: 1800, y: 135, type: 'shield' },
      { x: 1860, y: 135, type: 'coin' },
      // Pre-sanctum
      { x: 2100, y: 360, type: 'crystal' },
      { x: 2470, y: 410, type: 'coin' },
      { x: 2740, y: 290, type: 'crystal' },
      { x: 2400, y: 550, type: 'speed' },
      { x: 3035, y: 350, type: 'crystal' },
      { x: 3450, y: 400, type: 'crystal' },
      { x: 3700, y: 550, type: 'health' },
      // Boss Arena supply orbs
      { x: 4155, y: 400, type: 'crystal' },
      { x: 4515, y: 340, type: 'health' },
      { x: 4875, y: 400, type: 'crystal' },
      { x: 4320, y: 550, type: 'shield' },
      { x: 4680, y: 550, type: 'coin' },
      { x: 4720, y: 550, type: 'coin' },
    ],
  },
};
