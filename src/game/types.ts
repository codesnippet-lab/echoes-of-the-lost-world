export type CharacterId = 'explorer' | 'shadow' | 'guardian';

export type ScreenMode =
  | 'BOOT'
  | 'MENU'
  | 'CHARACTER'
  | 'LEVEL_SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'GAME_OVER'
  | 'VICTORY';

export type PowerUpType = 'speed' | 'shield' | 'magnet';

export type CollectibleType = 'crystal' | 'coin' | 'health' | PowerUpType;

export type EnemyType = 'slime' | 'bat' | 'ice' | 'guardian';

export type WorldId = 1 | 2 | 3;

export interface CharacterDef {
  id: CharacterId;
  name: string;
  role: string;
  description: string;
  speed: number;
  jumpForce: number;
  doubleJumpForce: number;
  maxHealth: number;
  shieldDurationBonus: number;
  accent: string;
  primaryColor: string;
  secondaryColor: string;
  capeColor: string;
  stats: {
    speed: number;
    jump: number;
    defense: number;
  };
}

export interface WorldMeta {
  id: WorldId;
  name: string;
  subtitle: string;
  storyIntro: string;
  storyOutro: string;
  themeColor: string;
  crystalTarget: number;
  width: number;
  height: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: 'crystal' | 'coin' | 'sword' | 'compass' | 'crown';
}

export interface GameSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  showTouchControls: 'auto' | 'always' | 'off';
}

export interface SaveData {
  bestScore: number;
  selectedCharacter: CharacterId;
  unlockedWorlds: number; // highest unlocked world (1..3)
  completedWorlds: number[];
  worldBestCrystals: Record<number, number>;
  worldBestScores: Record<number, number>;
  totalCoins: number;
  totalCrystals: number;
  totalEnemiesDefeated: number;
  hiddenAreasFound: number;
  achievements: string[];
  settings: GameSettings;
}

export interface ActivePowerUpHUD {
  type: PowerUpType;
  remainingMs: number;
  durationMs: number;
}

export interface BossHUD {
  name: string;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  vulnerable: boolean;
}

export interface HudSnapshot {
  worldId: WorldId;
  worldName: string;
  characterId: CharacterId;
  hp: number;
  maxHp: number;
  score: number;
  crystals: number;
  crystalTarget: number;
  coins: number;
  enemiesDefeated: number;
  progress: number; // 0..1
  elapsedMs: number;
  activePowerUps: ActivePowerUpHUD[];
  boss: BossHUD | null;
  storyBanner: { title: string; text: string } | null;
  checkpointNotice: string | null;
  achievementToast: AchievementDef | null;
  isBossArena: boolean;
  hasShield: boolean;
}

export interface EndSummary {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  crystals: number;
  totalCrystals: number;
  coins: number;
  enemiesDefeated: number;
  levelsCompleted: number;
  elapsedMs: number;
  worldId: WorldId;
  unlockedAchievements: AchievementDef[];
  hiddenFound: number;
}

export interface TouchInputState {
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
}

export interface LevelSummaryData {
  worldId: WorldId;
  score: number;
  crystals: number;
  crystalTarget: number;
  coins: number;
  enemiesDefeated: number;
  hiddenFound: number;
  elapsedMs: number;
}
