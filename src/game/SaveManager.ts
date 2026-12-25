import { GAME_CONFIG } from './GameConfig';
import { SaveData } from './data/types';
import { INITIAL_QUEST_ID } from './data/quests';

export interface GameSettings {
  muted: boolean;
  soundVolume: number;
  musicVolume: number;
  mouseSensitivity: number;
  defaultRetries: number;
}

export class SaveManager {
  public static hasSave(): boolean {
    try {
      const raw = window.localStorage.getItem(GAME_CONFIG.SAVE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return Boolean(parsed && parsed.regionId && typeof parsed.hp === 'number');
    } catch {
      return false;
    }
  }

  public static save(data: SaveData): boolean {
    try {
      const payload: SaveData = {
        ...data,
        version: 2,
        savedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(GAME_CONFIG.SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      console.error('Save failed:', err);
      return false;
    }
  }

  public static load(): SaveData | null {
    try {
      const raw = window.localStorage.getItem(GAME_CONFIG.SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (!parsed || typeof parsed !== 'object') return null;
      const regionId =
        parsed.regionId === 'residential' ||
        parsed.regionId === 'industrial' ||
        parsed.regionId === 'medical'
          ? parsed.regionId
          : 'residential';

      const maxRetries =
        typeof parsed.maxRetries === 'number'
          ? Math.max(1, Math.min(5, parsed.maxRetries))
          : GAME_CONFIG.DEFAULT_MAX_RETRIES;

      return {
        version: 2,
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
        regionId,
        playerTileX: Number.isInteger(parsed.playerTileX) ? parsed.playerTileX! : 3,
        playerTileY: Number.isInteger(parsed.playerTileY) ? parsed.playerTileY! : 12,
        playerFacing:
          parsed.playerFacing === 'up' ||
          parsed.playerFacing === 'down' ||
          parsed.playerFacing === 'left' ||
          parsed.playerFacing === 'right'
            ? parsed.playerFacing
            : 'right',
        playerWorldX: typeof parsed.playerWorldX === 'number' ? parsed.playerWorldX : undefined,
        playerWorldZ: typeof parsed.playerWorldZ === 'number' ? parsed.playerWorldZ : undefined,
        playerYaw: typeof parsed.playerYaw === 'number' ? parsed.playerYaw : undefined,
        currentInteriorId:
          typeof parsed.currentInteriorId === 'string' ? parsed.currentInteriorId : null,
        exteriorReturn: parsed.exteriorReturn ?? null,
        hp:
          typeof parsed.hp === 'number'
            ? Math.max(1, Math.min(parsed.maxHp ?? GAME_CONFIG.PLAYER_MAX_HP, parsed.hp))
            : GAME_CONFIG.PLAYER_MAX_HP,
        maxHp: typeof parsed.maxHp === 'number' ? parsed.maxHp : GAME_CONFIG.PLAYER_MAX_HP,
        retriesLeft:
          typeof parsed.retriesLeft === 'number'
            ? Math.max(0, Math.min(maxRetries, parsed.retriesLeft))
            : maxRetries,
        maxRetries,
        checkpoint: parsed.checkpoint,
        coins: typeof parsed.coins === 'number' ? Math.max(0, parsed.coins) : 30,
        bagCapacity: typeof parsed.bagCapacity === 'number' ? parsed.bagCapacity : 12,
        mapUpgraded: Boolean(parsed.mapUpgraded),
        speedUpgraded: Boolean(parsed.speedUpgraded),
        inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
        completedQuests: Array.isArray(parsed.completedQuests) ? parsed.completedQuests : [],
        activeQuestId:
          typeof parsed.activeQuestId === 'string' ? parsed.activeQuestId : INITIAL_QUEST_ID,
        flags: parsed.flags && typeof parsed.flags === 'object' ? parsed.flags : {},
        collectedIds: Array.isArray(parsed.collectedIds) ? parsed.collectedIds : [],
        unlockedGates: Array.isArray(parsed.unlockedGates) ? parsed.unlockedGates : [],
        answeredQuestions: Array.isArray(parsed.answeredQuestions) ? parsed.answeredQuestions : [],
        helperSupportUsed:
          parsed.helperSupportUsed && typeof parsed.helperSupportUsed === 'object'
            ? parsed.helperSupportUsed
            : {},
        discoveredHouses: Array.isArray(parsed.discoveredHouses) ? parsed.discoveredHouses : [],
        solvedPuzzles: Array.isArray(parsed.solvedPuzzles) ? parsed.solvedPuzzles : [],
        totalScore: typeof parsed.totalScore === 'number' ? parsed.totalScore : 0,
      };
    } catch {
      return null;
    }
  }

  public static clear(): void {
    try {
      window.localStorage.removeItem(GAME_CONFIG.SAVE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  public static saveSettings(s: GameSettings) {
    try {
      window.localStorage.setItem(GAME_CONFIG.SETTINGS_KEY, JSON.stringify(s));
    } catch {
      // ignore
    }
  }

  public static loadSettings(): GameSettings {
    try {
      const raw = window.localStorage.getItem(GAME_CONFIG.SETTINGS_KEY);
      if (!raw) {
        return {
          muted: false,
          soundVolume: 0.45,
          musicVolume: 0.14,
          mouseSensitivity: 1.0,
          defaultRetries: GAME_CONFIG.DEFAULT_MAX_RETRIES,
        };
      }
      const p = JSON.parse(raw);
      return {
        muted: Boolean(p.muted),
        soundVolume: typeof p.soundVolume === 'number' ? p.soundVolume : 0.45,
        musicVolume: typeof p.musicVolume === 'number' ? p.musicVolume : 0.14,
        mouseSensitivity:
          typeof p.mouseSensitivity === 'number'
            ? Math.max(0.4, Math.min(2.2, p.mouseSensitivity))
            : 1.0,
        defaultRetries:
          typeof p.defaultRetries === 'number'
            ? Math.max(1, Math.min(5, Math.round(p.defaultRetries)))
            : GAME_CONFIG.DEFAULT_MAX_RETRIES,
      };
    } catch {
      return {
        muted: false,
        soundVolume: 0.45,
        musicVolume: 0.14,
        mouseSensitivity: 1.0,
        defaultRetries: GAME_CONFIG.DEFAULT_MAX_RETRIES,
      };
    }
  }
}
