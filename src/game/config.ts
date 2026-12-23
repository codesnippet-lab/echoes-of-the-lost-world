import type { AchievementDef, CharacterDef, CharacterId, WorldId, WorldMeta } from './types';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const PHYSICS = {
  GRAVITY: 1180,
  PLAYER_ACCELERATION: 1650,
  PLAYER_DRAG: 1500,
  ICE_ACCELERATION: 780,
  ICE_DRAG: 220,
  COYOTE_TIME_MS: 115,
  JUMP_BUFFER_MS: 130,
  INVULN_DURATION_MS: 1450,
  BOUNCE_VELOCITY: -440,
};

export const SCORES = {
  COIN: 10,
  CRYSTAL: 50,
  ENEMY: 25,
  HIDDEN_AREA: 150,
  LEVEL_COMPLETE: 100,
  BOSS_DEFEAT: 400,
};

export const POWERUP_DURATIONS_MS = {
  speed: 8000,
  shield: 9000,
  magnet: 10000,
};

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  explorer: {
    id: 'explorer',
    name: 'Explorer',
    role: 'Balanced Adventurer',
    description: 'Steady speed, reliable double jump, and keen eye for ancient relics.',
    speed: 285,
    jumpForce: -535,
    doubleJumpForce: -495,
    maxHealth: 3,
    shieldDurationBonus: 0,
    accent: '#38bdf8',
    primaryColor: '#0ea5e9',
    secondaryColor: '#fde68a',
    capeColor: '#d97706',
    stats: { speed: 7, jump: 7, defense: 7 },
  },
  shadow: {
    id: 'shadow',
    name: 'Shadow',
    role: 'Swift Scout',
    description: 'High agility with faster sprint speed and a soaring second leap.',
    speed: 335,
    jumpForce: -550,
    doubleJumpForce: -535,
    maxHealth: 3,
    shieldDurationBonus: 0,
    accent: '#a78bfa',
    primaryColor: '#6d28d9',
    secondaryColor: '#c4b5fd',
    capeColor: '#312e81',
    stats: { speed: 10, jump: 9, defense: 5 },
  },
  guardian: {
    id: 'guardian',
    name: 'Guardian',
    role: 'Shield Bearer',
    description: 'Begins with 4 health hearts and longer-lasting protective shields.',
    speed: 255,
    jumpForce: -520,
    doubleJumpForce: -480,
    maxHealth: 4,
    shieldDurationBonus: 3000,
    accent: '#fbbf24',
    primaryColor: '#d97706',
    secondaryColor: '#fef3c7',
    capeColor: '#991b1b',
    stats: { speed: 6, jump: 6, defense: 10 },
  },
};

export const WORLD_LIST: WorldMeta[] = [
  {
    id: 1,
    name: 'The Mystic Forest',
    subtitle: 'World 1',
    storyIntro:
      'Long ago, the Heart Crystal shattered across three realms. Follow its faint emerald glow through the overgrown forest.',
    storyOutro:
      'The forest awakens with ancient light. Far to the north, a frozen pulse calls from the mountain peaks.',
    themeColor: '#34d399',
    crystalTarget: 8,
    width: 4400,
    height: 760,
  },
  {
    id: 2,
    name: 'The Frozen Kingdom',
    subtitle: 'World 2',
    storyIntro:
      'Bitter winds guard the crystalline spires. Keep your footing on slippery ice ledges and leap over glacial chasms.',
    storyOutro:
      'Warmth returns to the glacier shrines. Only the Ancient Ruins remain—where the Crystal Destroyer waits.',
    themeColor: '#38bdf8',
    crystalTarget: 10,
    width: 4800,
    height: 760,
  },
  {
    id: 3,
    name: 'The Ancient Ruins',
    subtitle: 'World 3',
    storyIntro:
      'Step through the silent temple halls. Uncover hidden chambers, brave ancient traps, and face the Crystal Destroyer.',
    storyOutro:
      'The shattered shards reunite above the sanctuary. Light flows back across the Lost World.',
    themeColor: '#f59e0b',
    crystalTarget: 10,
    width: 5200,
    height: 760,
  },
];

export const WORLD_BY_ID: Record<WorldId, WorldMeta> = {
  1: WORLD_LIST[0],
  2: WORLD_LIST[1],
  3: WORLD_LIST[2],
};

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_crystal',
    title: 'First Crystal',
    description: 'Collect your very first ancient energy crystal.',
    icon: 'crystal',
  },
  {
    id: 'coin_collector',
    title: 'Coin Collector',
    description: 'Gather 20 golden coins across your journey.',
    icon: 'coin',
  },
  {
    id: 'enemy_hunter',
    title: 'Enemy Hunter',
    description: 'Defeat 5 creatures standing in your way.',
    icon: 'sword',
  },
  {
    id: 'explorer',
    title: 'Explorer',
    description: 'Discover a hidden bonus area.',
    icon: 'compass',
  },
  {
    id: 'world_saver',
    title: 'World Saver',
    description: 'Defeat the Crystal Destroyer and restore the world.',
    icon: 'crown',
  },
];
