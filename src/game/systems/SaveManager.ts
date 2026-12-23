import { ACHIEVEMENTS } from '../config';
import type { AchievementDef, CharacterId, GameSettings, SaveData, WorldId } from '../types';

const STORAGE_KEY = 'echoes_lost_world_save_v1';

const DEFAULT_SAVE: SaveData = {
  bestScore: 0,
  selectedCharacter: 'explorer',
  unlockedWorlds: 1,
  completedWorlds: [],
  worldBestCrystals: {},
  worldBestScores: {},
  totalCoins: 0,
  totalCrystals: 0,
  totalEnemiesDefeated: 0,
  hiddenAreasFound: 0,
  achievements: [],
  settings: {
    muted: false,
    musicVolume: 0.45,
    sfxVolume: 0.75,
    showTouchControls: 'auto',
  },
};

export class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        ...structuredClone(DEFAULT_SAVE),
        ...parsed,
        settings: {
          ...DEFAULT_SAVE.settings,
          ...(parsed.settings ?? {}),
        },
        worldBestCrystals: parsed.worldBestCrystals ?? {},
        worldBestScores: parsed.worldBestScores ?? {},
        completedWorlds: Array.isArray(parsed.completedWorlds) ? parsed.completedWorlds : [],
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  private persist(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / privacy mode errors gracefully
    }
  }

  getData(): SaveData {
    return this.data;
  }

  setCharacter(id: CharacterId): void {
    this.data.selectedCharacter = id;
    this.persist();
  }

  updateSettings(partial: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...partial };
    this.persist();
  }

  recordBestScore(score: number, worldId?: WorldId): boolean {
    let isNewBest = false;
    if (score > this.data.bestScore) {
      this.data.bestScore = score;
      isNewBest = true;
    }
    if (worldId !== undefined) {
      const prev = this.data.worldBestScores[worldId] ?? 0;
      if (score > prev) {
        this.data.worldBestScores[worldId] = score;
      }
    }
    this.persist();
    return isNewBest;
  }

  recordWorldComplete(worldId: WorldId, crystals: number, score: number): void {
    if (!this.data.completedWorlds.includes(worldId)) {
      this.data.completedWorlds.push(worldId);
    }
    const nextWorld = Math.min(3, worldId + 1);
    if (nextWorld > this.data.unlockedWorlds) {
      this.data.unlockedWorlds = nextWorld;
    }
    const prevCrystals = this.data.worldBestCrystals[worldId] ?? 0;
    if (crystals > prevCrystals) {
      this.data.worldBestCrystals[worldId] = crystals;
    }
    this.recordBestScore(score, worldId);
    this.persist();
  }

  addStats(stats: { coins?: number; crystals?: number; enemies?: number; hidden?: number }): AchievementDef[] {
    this.data.totalCoins += stats.coins ?? 0;
    this.data.totalCrystals += stats.crystals ?? 0;
    this.data.totalEnemiesDefeated += stats.enemies ?? 0;
    this.data.hiddenAreasFound += stats.hidden ?? 0;

    const unlocked: AchievementDef[] = [];
    if (this.data.totalCrystals >= 1) {
      const a = this.unlockAchievement('first_crystal');
      if (a) unlocked.push(a);
    }
    if (this.data.totalCoins >= 20) {
      const a = this.unlockAchievement('coin_collector');
      if (a) unlocked.push(a);
    }
    if (this.data.totalEnemiesDefeated >= 5) {
      const a = this.unlockAchievement('enemy_hunter');
      if (a) unlocked.push(a);
    }
    if (this.data.hiddenAreasFound >= 1) {
      const a = this.unlockAchievement('explorer');
      if (a) unlocked.push(a);
    }

    this.persist();
    return unlocked;
  }

  unlockAchievement(id: string): AchievementDef | null {
    if (this.data.achievements.includes(id)) return null;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return null;
    this.data.achievements.push(id);
    this.persist();
    return def;
  }

  resetProgress(): void {
    const keepSettings = this.data.settings;
    this.data = {
      ...structuredClone(DEFAULT_SAVE),
      settings: keepSettings,
    };
    this.persist();
  }
}

export const saveManager = new SaveManager();
