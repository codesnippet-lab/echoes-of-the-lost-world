import type {
  CharacterId,
  EndSummary,
  GameSettings,
  HudSnapshot,
  LevelSummaryData,
  ScreenMode,
  TouchInputState,
  WorldId,
} from '../types';

type Listener<T = unknown> = (payload: T) => void;

class SimpleEmitter {
  private map = new Map<string, Set<Listener>>();

  on<T = unknown>(event: string, listener: Listener<T>): () => void {
    let set = this.map.get(event);
    if (!set) {
      set = new Set();
      this.map.set(event, set);
    }
    set.add(listener as Listener);
    return () => {
      set?.delete(listener as Listener);
    };
  }

  emit<T = unknown>(event: string, payload?: T): void {
    const set = this.map.get(event);
    if (!set) return;
    set.forEach((fn) => fn(payload));
  }
}

export const gameBus = new SimpleEmitter();

export const sharedTouchInput: TouchInputState = {
  left: false,
  right: false,
  jumpPressed: false,
  jumpHeld: false,
};

export const gameEvents = {
  // Phaser -> React
  SCREEN_CHANGED: 'screen-changed',
  HUD_UPDATED: 'hud-updated',
  END_SUMMARY: 'end-summary',
  LEVEL_COMPLETE_BANNER: 'level-complete-banner',
  ASSETS_READY: 'assets-ready',
  SAVE_UPDATED: 'save-updated',

  // React -> Phaser
  START_WORLD: 'start-world',
  SET_MENU_SCENE: 'set-menu-scene',
  PAUSE_GAME: 'pause-game',
  RESUME_GAME: 'resume-game',
  RESTART_LEVEL: 'restart-level',
  NEXT_WORLD: 'next-world',
  RETURN_TO_MENU: 'return-to-menu',
  SETTINGS_CHANGED: 'settings-changed',
  CHARACTER_CHANGED: 'character-changed',
} as const;

export interface StartWorldPayload {
  worldId: WorldId;
  characterId: CharacterId;
  carryScore?: number;
  carryCrystals?: number;
  carryCoins?: number;
  carryEnemies?: number;
  carryHidden?: number;
  carryTimeMs?: number;
}

export interface ScreenChangedPayload {
  mode: ScreenMode;
  worldId?: WorldId;
}

export type { EndSummary, GameSettings, HudSnapshot, LevelSummaryData };
