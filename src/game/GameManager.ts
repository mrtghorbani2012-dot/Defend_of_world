import { GAME_CONFIG, REGION_NAMES } from './GameConfig';
import {
  DialogueNode,
  DialogueOption,
  Direction,
  GameHUDState,
  GameScreen,
  InteractableDef,
  InteriorPuzzleDef,
  InventorySlot,
  NPCDef,
  QuestionDef,
  RegionData,
  RegionId,
} from './data/types';
import { INITIAL_QUEST_ID, QUEST_MAP } from './data/quests';
import { QUESTIONS } from './data/questions';
import { ITEMS } from './data/items';
import { REGIONS } from './data/regions';
import { INTERIORS, InteriorInteractable } from '../game3d/data/interiors';
import { INTERIOR_PUZZLES } from '../game3d/data/puzzles3d';
import { TopDown2DEngine } from '../game2d/TopDown2DEngine';
import { DialogueSystem } from './systems/DialogueSystem';
import { InventorySystem } from './systems/InventorySystem';
import { EconomySystem } from './systems/EconomySystem';
import { QuestSystem } from './systems/QuestSystem';
import { SaveManager } from './SaveManager';
import { InputManager } from './InputManager';
import { AudioManager } from './AudioManager';
import { HelperSupportManager } from './HelperSupportManager';
import { RetryManager } from './RetryManager';

type Listener = (state: GameHUDState) => void;
const CELL = GAME_CONFIG.WORLD_CELL_METERS;

class GameManagerImpl {
  private engine: TopDown2DEngine | null = null;
  private listeners = new Set<Listener>();
  private helperMgr = new HelperSupportManager();
  private retryMgr = new RetryManager(GAME_CONFIG.DEFAULT_MAX_RETRIES);

  private toastCounter = 1;
  private bannerCounter = 1;
  private toastTimeout: number | null = null;
  private bannerTimeout: number | null = null;
  private timerInterval: number | null = null;
  private fadeOverlayEl: HTMLDivElement | null = null;

  // Core persistent state
  private screen: GameScreen = 'TITLE_MENU';
  private regionId: RegionId = 'residential';
  private currentInteriorId: string | null = null;
  private exteriorReturn: { regionId: RegionId; x: number; z: number; yaw: number } | null = null;
  private playerTileX = 3;
  private playerTileY = 12;
  private playerWorldX = 3 * CELL;
  private playerWorldZ = 12 * CELL;
  private playerYaw = -Math.PI / 2;
  private playerFacing: Direction = 'right';
  private hp = GAME_CONFIG.PLAYER_MAX_HP;
  private maxHp = GAME_CONFIG.PLAYER_MAX_HP;
  private shieldRemainingMs = 0;
  private decoyCooldownMs = 0;
  private coins = 30;
  private bagCapacity = 12;
  private mapUpgraded = false;
  private speedUpgraded = false;
  private inventory: InventorySlot[] = [
    { itemId: 'food_ration', quantity: 2 },
    { itemId: 'decoy_chime', quantity: 1 },
  ];
  private completedQuests: string[] = [];
  private activeQuestId: string = INITIAL_QUEST_ID;
  private flags: Record<string, boolean> = {};
  private collectedIds: string[] = [];
  private unlockedGates: string[] = [];
  private answeredQuestions: string[] = [];
  private discoveredHouses: string[] = [];
  private solvedPuzzles: string[] = [];
  private score = 0;

  // Settings
  private mouseSensitivity = 1.0;
  private defaultRetriesConfig = GAME_CONFIG.DEFAULT_MAX_RETRIES;

  // Transient UI state
  private nearbyPrompt: string | null = null;
  private mapWidth = 38;
  private mapHeight = 26;
  private infectedPositions: Array<{ x: number; y: number; alert: boolean }> = [];
  private npcPositions: Array<{ x: number; y: number; name: string }> = [];
  private interactableMarkers: Array<{ x: number; y: number; kind: string }> = [];
  private crouching = false;
  private sprinting = false;
  private flashlightOn = false;
  private pointerLocked = false;
  private radioMessage: string | null = null;
  private toast: { id: number; text: string; tone: 'info' | 'success' | 'warn' } | null = null;
  private regionBanner: { id: number; title: string; subtitle: string } | null = null;
  private activeDialogue: { node: DialogueNode; npcId?: string } | null = null;
  private activeQuestion: QuestionDef | null = null;
  private activeInteriorPuzzle: InteriorPuzzleDef | null = null;
  private activeHouseNote: { title: string; body: string } | null = null;
  private showShop = false;
  private showInventory = false;
  private showQuests = false;
  private showMinimap = true;
  private showHelp = false;
  private showSettings = false;
  private showElectricPuzzle = false;
  private pendingQuestionCallback?: () => void;

  constructor() {
    const s = SaveManager.loadSettings();
    AudioManager.setMuted(s.muted);
    AudioManager.setVolumes(s.soundVolume, s.musicVolume);
    this.mouseSensitivity = s.mouseSensitivity;
    this.defaultRetriesConfig = s.defaultRetries;
    this.retryMgr.reset(s.defaultRetries);
  }

  public mountGame(parent: HTMLElement) {
    if (this.engine) return;

    // Lightweight transition curtain for smooth interior/region fade transitions
    const curtain = document.createElement('div');
    curtain.style.position = 'absolute';
    curtain.style.inset = '0';
    curtain.style.backgroundColor = '#090d12';
    curtain.style.pointerEvents = 'none';
    curtain.style.opacity = '0';
    curtain.style.transition = 'opacity 200ms ease';
    curtain.style.zIndex = '25';
    parent.appendChild(curtain);
    this.fadeOverlayEl = curtain;

    this.engine = new TopDown2DEngine(parent, {
      isGameplayBlocked: () => this.isGameplayBlocked(),
      isPlaying: () => this.screen === 'PLAYING',
      isCollected: (id) => this.collectedIds.includes(id),
      isGateUnlocked: (id) => this.unlockedGates.includes(id),
      getFlags: () => this.flags,
      getHelperSupportUsed: () => this.helperMgr.getAllUsedMap(),
      isSpeedUpgraded: () => this.speedUpgraded,
      onTalkNPC: (npc) => this.talkToNPC(npc),
      onInteractWorld: (obj) => this.interactWithObject(obj),
      onInteractInterior: (obj) => this.interactInsideHouse(obj),
      onDamagePlayer: (amount) => this.damagePlayer(amount),
      onPromptChange: (prompt) => this.setNearbyPrompt(prompt),
      onSnapshot: (snap) => {
        this.playerWorldX = snap.x;
        this.playerWorldZ = snap.z;
        this.playerTileX = snap.tileX;
        this.playerTileY = snap.tileY;
        this.playerYaw = snap.yaw;
        this.playerFacing = snap.facing;
        this.mapWidth = snap.mapWidth;
        this.mapHeight = snap.mapHeight;
        this.infectedPositions = snap.infectedPositions;
        this.npcPositions = snap.npcPositions;
        this.interactableMarkers = snap.interactableMarkers;
        this.crouching = snap.crouching;
        this.sprinting = snap.sprinting;
        this.flashlightOn = snap.flashlightOn;
        this.pointerLocked = snap.pointerLocked;
        this.emit();
      },
      onToggleMap: () => this.toggleMinimap(),
      onToggleInventory: () => this.toggleInventory(),
      onToggleQuests: () => this.toggleQuests(),
      onToggleHelp: () => this.toggleHelp(),
      onTogglePause: () => this.handleEscape(),
      onToggleRadio: () => this.toggleRadio(),
      onToggleFlashlight: (on) => {
        this.flashlightOn = on;
        AudioManager.playUI();
        this.emit();
      },
      onUseDecoy: () => this.useItem('decoy_chime'),
      onDiscoverHouse: (interiorId) => {
        if (!this.discoveredHouses.includes(interiorId)) {
          this.discoveredHouses.push(interiorId);
        }
      },
      onFadeChange: (alpha) => {
        if (this.fadeOverlayEl) this.fadeOverlayEl.style.opacity = String(alpha);
      },
    });
    this.engine.setMouseSensitivity(this.mouseSensitivity);

    if (this.timerInterval === null) {
      this.timerInterval = window.setInterval(() => this.tickTimers(250), 250);
    }
  }

  public unmountGame() {
    if (this.timerInterval !== null) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    AudioManager.stopMusic();
    this.engine?.dispose();
    this.engine = null;
    if (this.fadeOverlayEl?.parentNode) {
      this.fadeOverlayEl.parentNode.removeChild(this.fadeOverlayEl);
    }
    this.fadeOverlayEl = null;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getHUDState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snap = this.getHUDState();
    this.listeners.forEach((fn) => fn(snap));
  }

  public getHUDState(): GameHUDState {
    const meta = REGION_NAMES[this.regionId];
    const activeQuest = QuestSystem.resolveActiveQuest(this.activeQuestId, this.completedQuests);
    const vols = AudioManager.getVolumes();
    const interiorMeta = this.currentInteriorId ? INTERIORS[this.currentInteriorId] : null;
    return {
      screen: this.screen,
      regionId: this.regionId,
      regionName: meta.title,
      regionIndex: meta.index,
      currentInteriorId: this.currentInteriorId,
      currentInteriorName: interiorMeta?.name ?? null,
      playerTileX: this.playerTileX,
      playerTileY: this.playerTileY,
      playerWorldX: this.playerWorldX,
      playerWorldZ: this.playerWorldZ,
      playerYaw: this.playerYaw,
      mapWidth: this.mapWidth,
      mapHeight: this.mapHeight,
      hp: this.hp,
      maxHp: this.maxHp,
      retriesLeft: this.retryMgr.getRetriesLeft(),
      maxRetries: this.retryMgr.getMaxRetries(),
      shieldRemaining: Math.ceil(this.shieldRemainingMs / 1000),
      flashlightOn: this.flashlightOn,
      crouching: this.crouching,
      sprinting: this.sprinting,
      pointerLocked: this.pointerLocked,
      radioMessage: this.radioMessage,
      coins: this.coins,
      bagCapacity: this.bagCapacity,
      mapUpgraded: this.mapUpgraded,
      speedUpgraded: this.speedUpgraded,
      inventory: this.inventory,
      activeQuest,
      completedQuests: this.completedQuests,
      allRegionQuests: QuestSystem.getRegionQuests(this.regionId),
      nearbyPrompt: this.nearbyPrompt,
      infectedPositions: this.infectedPositions,
      npcPositions: this.npcPositions,
      interactableMarkers: this.interactableMarkers,
      discoveredHouses: [...this.discoveredHouses],
      helperStatuses: this.helperMgr.getAllStatuses(),
      helperSupportUsed: this.helperMgr.getAllUsedMap(),
      toast: this.toast,
      muted: AudioManager.isMuted(),
      regionBanner: this.regionBanner,
      activeDialogue: this.activeDialogue,
      activeQuestion: this.activeQuestion,
      activeInteriorPuzzle: this.activeInteriorPuzzle,
      activeHouseNote: this.activeHouseNote,
      showShop: this.showShop,
      showInventory: this.showInventory,
      showQuests: this.showQuests,
      showMinimap: this.showMinimap,
      showHelp: this.showHelp,
      showSettings: this.showSettings,
      showElectricPuzzle: this.showElectricPuzzle,
      hasSave: SaveManager.hasSave(),
      score: this.score,
      stepDelayMs: this.speedUpgraded
        ? GAME_CONFIG.UPGRADED_STEP_DURATION_MS
        : GAME_CONFIG.BASE_STEP_DURATION_MS,
      flags: { ...this.flags },
      solvedPuzzles: [...this.solvedPuzzles],
      decoyCooldown: Math.ceil(this.decoyCooldownMs / 1000),
      soundVolume: vols.sfx,
      musicVolume: vols.music,
      mouseSensitivity: this.mouseSensitivity,
      defaultRetriesConfig: this.defaultRetriesConfig,
    };
  }

  public hasAnyModalOpen(): boolean {
    return Boolean(
      this.activeDialogue ||
        this.activeQuestion ||
        this.activeInteriorPuzzle ||
        this.activeHouseNote ||
        this.showShop ||
        this.showInventory ||
        this.showQuests ||
        this.showHelp ||
        this.showSettings ||
        this.showElectricPuzzle,
    );
  }

  public isGameplayBlocked(): boolean {
    return this.screen !== 'PLAYING' || this.hasAnyModalOpen();
  }

  private closeSubPanels(keep: string[]) {
    if (!keep.includes('dialogue')) this.activeDialogue = null;
    if (!keep.includes('question')) this.activeQuestion = null;
    if (!keep.includes('puzzle')) this.activeInteriorPuzzle = null;
    if (!keep.includes('note')) this.activeHouseNote = null;
    if (!keep.includes('shop')) this.showShop = false;
    if (!keep.includes('inventory')) this.showInventory = false;
    if (!keep.includes('quests')) this.showQuests = false;
    if (!keep.includes('help')) this.showHelp = false;
    if (!keep.includes('settings')) this.showSettings = false;
    if (!keep.includes('electric')) this.showElectricPuzzle = false;
    this.engine?.clearInputs();
  }

  private handleEscape() {
    if (this.screen === 'TITLE_MENU') {
      this.showHelp = false;
      this.showSettings = false;
      this.emit();
      return;
    }
    if (this.hasAnyModalOpen()) {
      this.closeSubPanels([]);
      this.emit();
      return;
    }
    if (this.screen === 'PLAYING') {
      AudioManager.playUI();
      this.screen = 'PAUSED';
      this.engine?.clearInputs();
      this.emit();
    } else if (this.screen === 'PAUSED') {
      AudioManager.playUI();
      this.screen = 'PLAYING';
      this.emit();
    }
  }

  // ===========================================================================
  // GAME LIFECYCLE
  // ===========================================================================
  public startNewGame() {
    AudioManager.unlock();
    AudioManager.playUI();
    SaveManager.clear();

    this.regionId = 'residential';
    this.currentInteriorId = null;
    this.exteriorReturn = null;
    this.playerTileX = REGIONS.residential.spawnTile.x;
    this.playerTileY = REGIONS.residential.spawnTile.y;
    this.playerWorldX = this.playerTileX * CELL;
    this.playerWorldZ = this.playerTileY * CELL;
    this.playerYaw = -Math.PI / 2;
    this.playerFacing = 'right';
    this.hp = GAME_CONFIG.PLAYER_MAX_HP;
    this.maxHp = GAME_CONFIG.PLAYER_MAX_HP;
    this.shieldRemainingMs = 0;
    this.decoyCooldownMs = 0;
    this.coins = 30;
    this.bagCapacity = 12;
    this.mapUpgraded = false;
    this.speedUpgraded = false;
    this.inventory = [
      { itemId: 'food_ration', quantity: 2 },
      { itemId: 'decoy_chime', quantity: 1 },
    ];
    this.completedQuests = [];
    this.activeQuestId = INITIAL_QUEST_ID;
    this.flags = {};
    this.collectedIds = [];
    this.unlockedGates = [];
    this.answeredQuestions = [];
    this.discoveredHouses = [];
    this.solvedPuzzles = [];
    this.radioMessage = null;
    this.score = 0;

    // Reset independent HelperSupportManager & RetryManager for fresh run
    this.helperMgr.reset();
    this.retryMgr.reset(this.defaultRetriesConfig);
    this.retryMgr.setCheckpoint({
      regionId: 'residential',
      interiorId: null,
      x: this.playerWorldX,
      z: this.playerWorldZ,
      yaw: this.playerYaw,
    });

    this.closeSubPanels([]);
    this.screen = 'PLAYING';
    this.engine?.loadRegion('residential', this.playerTileX, this.playerTileY, undefined, true);
    this.triggerRegionBanner(REGIONS.residential.name, REGIONS.residential.subtitle);
    this.saveGame(true);
    this.emit();
  }

  public continueGame() {
    const saved = SaveManager.load();
    if (!saved) {
      this.startNewGame();
      return;
    }
    AudioManager.unlock();
    AudioManager.playUI();

    this.regionId = saved.regionId;
    this.currentInteriorId = saved.currentInteriorId ?? null;
    this.exteriorReturn = saved.exteriorReturn ?? null;
    this.playerTileX = saved.playerTileX;
    this.playerTileY = saved.playerTileY;
    this.playerWorldX = saved.playerWorldX ?? saved.playerTileX * CELL;
    this.playerWorldZ = saved.playerWorldZ ?? saved.playerTileY * CELL;
    this.playerYaw = saved.playerYaw ?? -Math.PI / 2;
    this.playerFacing = saved.playerFacing;
    this.hp = saved.hp;
    this.maxHp = saved.maxHp;
    this.coins = saved.coins;
    this.bagCapacity = saved.bagCapacity;
    this.mapUpgraded = saved.mapUpgraded;
    this.speedUpgraded = saved.speedUpgraded;
    this.inventory = saved.inventory;
    this.completedQuests = saved.completedQuests;
    this.activeQuestId = saved.activeQuestId;
    this.flags = saved.flags;
    this.collectedIds = saved.collectedIds;
    this.unlockedGates = saved.unlockedGates;
    this.answeredQuestions = saved.answeredQuestions;
    this.discoveredHouses = saved.discoveredHouses ?? [];
    this.solvedPuzzles = saved.solvedPuzzles ?? [];
    this.score = saved.totalScore;

    // Restore persistent one-time helper states & retry checkpoint!
    this.helperMgr.reset(saved.helperSupportUsed);
    this.retryMgr.setState(
      saved.maxRetries ?? this.defaultRetriesConfig,
      saved.retriesLeft ?? this.defaultRetriesConfig,
      saved.checkpoint ?? {
        regionId: this.regionId,
        interiorId: null,
        x: REGIONS[this.regionId].spawnTile.x * CELL,
        z: REGIONS[this.regionId].spawnTile.y * CELL,
        yaw: -Math.PI / 2,
      },
    );

    this.closeSubPanels([]);
    this.screen = 'PLAYING';

    if (this.currentInteriorId && INTERIORS[this.currentInteriorId]) {
      this.engine?.loadInterior(this.currentInteriorId, true, {
        x: this.playerWorldX,
        z: this.playerWorldZ,
        yaw: this.playerYaw,
      });
    } else {
      this.engine?.loadRegion(
        this.regionId,
        this.playerTileX,
        this.playerTileY,
        { x: this.playerWorldX, z: this.playerWorldZ, yaw: this.playerYaw },
        true,
      );
    }

    this.showToast('بازی ذخیره‌شده با موفقیت بازیابی شد.', 'info');
    this.emit();
  }

  public saveGame(silent = false): boolean {
    const ok = SaveManager.save({
      version: 2,
      savedAt: new Date().toISOString(),
      regionId: this.regionId,
      playerTileX: this.playerTileX,
      playerTileY: this.playerTileY,
      playerFacing: this.playerFacing,
      playerWorldX: this.playerWorldX,
      playerWorldZ: this.playerWorldZ,
      playerYaw: this.playerYaw,
      currentInteriorId: this.currentInteriorId,
      exteriorReturn: this.exteriorReturn,
      hp: Math.max(1, this.hp),
      maxHp: this.maxHp,
      retriesLeft: this.retryMgr.getRetriesLeft(),
      maxRetries: this.retryMgr.getMaxRetries(),
      checkpoint: this.retryMgr.getCheckpoint(),
      coins: this.coins,
      bagCapacity: this.bagCapacity,
      mapUpgraded: this.mapUpgraded,
      speedUpgraded: this.speedUpgraded,
      inventory: this.inventory,
      completedQuests: this.completedQuests,
      activeQuestId: this.activeQuestId,
      flags: this.flags,
      collectedIds: this.collectedIds,
      unlockedGates: this.unlockedGates,
      answeredQuestions: this.answeredQuestions,
      helperSupportUsed: this.helperMgr.getAllUsedMap(),
      discoveredHouses: this.discoveredHouses,
      solvedPuzzles: this.solvedPuzzles,
      totalScore: this.score,
    });
    if (!silent) {
      this.showToast(
        ok ? 'پیشرفت بازی ذخیره شد.' : 'ذخیره‌سازی با خطا مواجه شد.',
        ok ? 'success' : 'warn',
      );
    }
    this.emit();
    return ok;
  }

  public returnToMenu() {
    AudioManager.playUI();
    AudioManager.stopMusic();
    this.engine?.releasePointerLock();
    this.closeSubPanels([]);
    this.screen = 'TITLE_MENU';
    this.emit();
  }

  public resumeGame() {
    AudioManager.playUI();
    this.closeSubPanels([]);
    this.screen = 'PLAYING';
    this.emit();
  }

  public pauseGame() {
    if (this.screen !== 'PLAYING') return;
    AudioManager.playUI();
    this.engine?.releasePointerLock();
    this.closeSubPanels([]);
    this.screen = 'PAUSED';
    this.emit();
  }

  /**
   * Called on HP=0 only after RetryManager verifies retriesLeft > 0 OR from OutcomeModal button.
   * Restores from checkpoint WITHOUT wiping quests, puzzles, key items, or consumed helper support!
   */
  public retryAfterDefeat() {
    const cp = this.retryMgr.getCheckpoint();
    this.hp = this.maxHp;
    this.shieldRemainingMs = 4000;
    this.closeSubPanels([]);
    this.screen = 'PLAYING';

    if (cp.interiorId && INTERIORS[cp.interiorId]) {
      this.currentInteriorId = cp.interiorId;
      this.engine?.loadInterior(cp.interiorId, true, { x: cp.x, z: cp.z, yaw: cp.yaw });
    } else {
      this.regionId = cp.regionId;
      this.currentInteriorId = null;
      this.engine?.loadRegion(cp.regionId, cp.x / CELL, cp.z / CELL, { x: cp.x, z: cp.z, yaw: cp.yaw }, true);
    }
    this.retryMgr.finishRecovery();
    this.saveGame(true);
    this.showToast(
      `بازگشت به نقطه امن · فرصت‌های باقی‌مانده: ${this.retryMgr.getRetriesLeft()} از ${this.retryMgr.getMaxRetries()}`,
      'info',
    );
    this.emit();
  }

  private triggerRegionBanner(title: string, subtitle: string) {
    if (this.bannerTimeout) window.clearTimeout(this.bannerTimeout);
    this.regionBanner = { id: this.bannerCounter++, title, subtitle };
    this.bannerTimeout = window.setTimeout(() => {
      this.regionBanner = null;
      this.emit();
    }, 2800);
  }

  public showToast(text: string, tone: 'info' | 'success' | 'warn' = 'info') {
    if (this.toastTimeout) window.clearTimeout(this.toastTimeout);
    this.toast = { id: this.toastCounter++, text, tone };
    this.emit();
    this.toastTimeout = window.setTimeout(() => {
      this.toast = null;
      this.emit();
    }, 3200);
  }

  public tickTimers(dtMs: number) {
    if (this.screen !== 'PLAYING' || this.hasAnyModalOpen()) return;
    const prevS = Math.ceil(this.shieldRemainingMs / 1000);
    const prevD = Math.ceil(this.decoyCooldownMs / 1000);
    if (this.shieldRemainingMs > 0) {
      this.shieldRemainingMs = Math.max(0, this.shieldRemainingMs - dtMs);
    }
    if (this.decoyCooldownMs > 0) {
      this.decoyCooldownMs = Math.max(0, this.decoyCooldownMs - dtMs);
    }
    if (
      prevS !== Math.ceil(this.shieldRemainingMs / 1000) ||
      prevD !== Math.ceil(this.decoyCooldownMs / 1000)
    ) {
      this.emit();
    }
  }

  public setNearbyPrompt(prompt: string | null) {
    if (this.nearbyPrompt === prompt) return;
    this.nearbyPrompt = prompt;
    this.emit();
  }

  public damagePlayer(amount: number) {
    if (this.shieldRemainingMs > 0 || this.screen !== 'PLAYING') return;
    this.hp = Math.max(0, this.hp - amount);
    AudioManager.playHurt();

    if (this.hp <= 0) {
      const outcome = this.retryMgr.consumeRetry();
      this.engine?.releasePointerLock();
      this.engine?.clearInputs();
      if (outcome.canRetry) {
        // Recover seamlessly from checkpoint with 1 retry consumed
        this.saveGame(true);
        this.retryAfterDefeat();
        return;
      } else {
        // Retries exhausted -> true Game Over!
        this.saveGame(true);
        this.screen = 'GAME_OVER';
      }
    } else {
      this.showToast('برخورد با مبتلا! با Ctrl خم شوید یا سریع‌تر فاصله بگیرید.', 'warn');
    }
    this.emit();
  }

  // ===========================================================================
  // INTERIORS & PUZZLES
  // ===========================================================================
  public enterInterior(interiorId: string) {
    if (!INTERIORS[interiorId] || !this.engine) return;
    AudioManager.playDoorOpen();
    this.exteriorReturn = {
      regionId: this.regionId,
      x: this.playerWorldX,
      z: this.playerWorldZ + 0.5,
      yaw: this.playerYaw,
    };
    this.currentInteriorId = interiorId;
    if (!this.discoveredHouses.includes(interiorId)) {
      this.discoveredHouses.push(interiorId);
    }
    this.engine.loadInterior(interiorId, true);
    this.triggerRegionBanner(INTERIORS[interiorId].name, INTERIORS[interiorId].subtitle);
    this.saveGame(true);
    this.emit();
  }

  public exitInterior() {
    if (!this.currentInteriorId || !this.engine) return;
    AudioManager.playDoorOpen();
    const ret = this.exteriorReturn ?? {
      regionId: this.regionId,
      x: REGIONS[this.regionId].spawnTile.x * CELL,
      z: REGIONS[this.regionId].spawnTile.y * CELL,
      yaw: -Math.PI / 2,
    };
    this.currentInteriorId = null;
    this.exteriorReturn = null;
    this.regionId = ret.regionId;
    this.engine.loadRegion(
      ret.regionId,
      ret.x / CELL,
      ret.z / CELL,
      { x: ret.x, z: ret.z, yaw: ret.yaw },
      true,
    );
    this.triggerRegionBanner(REGIONS[ret.regionId].name, 'بازگشت به محوطه اصلی');
    this.saveGame(true);
    this.emit();
  }

  private interactInsideHouse(obj: InteriorInteractable) {
    if (obj.kind === 'exit') {
      this.exitInterior();
      return;
    }
    if (obj.requireFlag && !this.flags[obj.requireFlag]) {
      AudioManager.playWrong();
      this.showToast('این بخش هنوز قفل است؛ ابتدا معمای اتاق را حل کنید.', 'warn');
      return;
    }
    if (obj.kind === 'note' || obj.kind === 'radio_clue') {
      AudioManager.playUI();
      if (obj.flagOnInteract) this.flags[obj.flagOnInteract] = true;
      this.engine?.releasePointerLock();
      this.activeHouseNote = {
        title: obj.title ?? obj.name,
        body: obj.body ?? '',
      };
      this.saveGame(true);
      this.emit();
      return;
    }
    if (obj.kind === 'puzzle' && obj.puzzleId) {
      const pDef = INTERIOR_PUZZLES[obj.puzzleId];
      if (!pDef) return;
      if (this.solvedPuzzles.includes(pDef.id)) {
        this.showToast('این معما قبلاً حل شده است.', 'info');
        return;
      }
      AudioManager.playUI();
      this.engine?.releasePointerLock();
      this.activeInteriorPuzzle = pDef;
      this.emit();
      return;
    }
    if (obj.kind === 'pickup') {
      if (this.collectedIds.includes(obj.id)) return;
      this.collectedIds.push(obj.id);
      if (obj.rewardCoins) {
        this.coins += obj.rewardCoins;
        this.score += obj.rewardCoins;
        AudioManager.playCoin();
      } else {
        AudioManager.playPickup();
      }
      if (obj.rewardItemId) {
        this.grantItem(obj.rewardItemId, obj.rewardItemQty ?? 1);
      }
      this.engine?.refreshCurrentScene();
      this.saveGame(true);
      this.emit();
    }
  }

  public solveInteriorPuzzle(
    puzzleId: string,
    answer: string | string[],
  ): { correct: boolean; message: string } {
    const pDef = INTERIOR_PUZZLES[puzzleId];
    if (!pDef) return { correct: false, message: 'معما یافت نشد.' };

    let correct = false;
    if (pDef.type === 'keypad') {
      correct = typeof answer === 'string' && answer.trim() === pDef.solution;
    } else if (pDef.type === 'timeline') {
      correct =
        Array.isArray(answer) &&
        answer.length === pDef.correctOrder.length &&
        answer.every((v, idx) => v === pDef.correctOrder[idx]);
    }

    if (correct) {
      AudioManager.playCorrect();
      if (!this.solvedPuzzles.includes(pDef.id)) {
        this.solvedPuzzles.push(pDef.id);
        this.flags[pDef.unlockFlag] = true;
        this.coins += pDef.rewardCoins;
        this.score += pDef.rewardCoins + 75;
        if (pDef.rewardItemId) {
          this.grantItem(pDef.rewardItemId, 1);
        }
      }
      this.engine?.refreshCurrentScene();
      this.saveGame(true);
      this.emit();
      return { correct: true, message: pDef.explanation };
    } else {
      AudioManager.playWrong();
      return {
        correct: false,
        message: 'پاسخ نادرست است. یادداشت‌های اتاق را دوباره بررسی کنید یا از راهنما کمک بگیرید.',
      };
    }
  }

  public closeInteriorPuzzle() {
    AudioManager.playUI();
    this.activeInteriorPuzzle = null;
    this.emit();
  }

  // ===========================================================================
  // NPC DIALOGUES & CENTRALIZED ONE-TIME HELPER SUPPORT
  // ===========================================================================
  public talkToNPC(npc: NPCDef) {
    AudioManager.playUI();
    this.engine?.releasePointerLock();
    const useAlt = npc.altDialogueId && npc.altDialogueFlag && this.flags[npc.altDialogueFlag];
    const node = DialogueSystem.getNode(useAlt ? npc.altDialogueId! : npc.dialogueId);
    if (!node) return;
    this.closeSubPanels([]);
    this.activeDialogue = { node, npcId: npc.id };
    this.emit();
  }

  private handleClaimHelperSupport(npcId: string) {
    const res = this.helperMgr.claimSupport(
      npcId,
      (cfg) => {
        if (cfg.fullHeal) {
          this.hp = this.maxHp;
        } else if (cfg.healAmount) {
          this.hp = Math.min(this.maxHp, this.hp + cfg.healAmount);
        }
        if (cfg.grantCoins) {
          this.coins += cfg.grantCoins;
          this.score += cfg.grantCoins;
        }
        if (cfg.grantItemId) {
          this.grantItem(cfg.grantItemId, cfg.grantItemQty ?? 1);
        }
        AudioManager.playPickup();
        this.showToast(`کمک یک‌بارمصرف ${cfg.name} دریافت شد!`, 'success');
      },
      () => {
        // Persist used=true BEFORE rewarding so reload/retry/double-click cannot duplicate!
        this.saveGame(true);
      },
    );

    if (!res.granted) {
      AudioManager.playWrong();
      this.showToast(res.reason ?? 'این کمک قبلاً استفاده شده است.', 'info');
    }
  }

  public selectDialogueOption(opt: DialogueOption) {
    AudioManager.playUI();
    if (opt.action) {
      const a = opt.action;
      if (a.type === 'close') {
        this.activeDialogue = null;
      } else if (a.type === 'open_shop') {
        this.activeDialogue = null;
        this.showShop = true;
      } else if (a.type === 'open_question') {
        this.activeDialogue = null;
        this.openQuestion(a.questionId);
      } else if (a.type === 'open_electric_puzzle') {
        this.activeDialogue = null;
        this.showElectricPuzzle = true;
      } else if (a.type === 'advance_quest') {
        this.completeQuest(a.questId);
        this.activeDialogue = null;
      } else if (a.type === 'give_item') {
        this.grantItem(a.itemId, a.qty);
        this.activeDialogue = null;
      } else if (a.type === 'set_flag') {
        this.flags[a.flag] = true;
        this.activeDialogue = null;
      } else if (a.type === 'claim_support') {
        this.handleClaimHelperSupport(a.npcId);
        this.activeDialogue = null;
      } else if (a.type === 'heal_full') {
        // Legacy safety route — ALWAYS gated by Dr. Rad's one-time HelperSupportManager!
        this.handleClaimHelperSupport('npc_doctor');
        this.activeDialogue = null;
      } else if (a.type === 'trigger_ending') {
        this.activeDialogue = null;
        this.completeQuest('q3_final');
        this.screen = 'VICTORY';
      }
      this.saveGame(true);
      this.emit();
      return;
    }

    if (opt.nextId) {
      const next = DialogueSystem.getNode(opt.nextId);
      if (next) {
        this.activeDialogue = { node: next, npcId: this.activeDialogue?.npcId };
      } else {
        this.activeDialogue = null;
      }
    } else {
      this.activeDialogue = null;
    }
    this.emit();
  }

  // ===========================================================================
  // WORLD OBJECT INTERACTION
  // ===========================================================================
  public interactWithObject(obj: InteractableDef) {
    if (obj.kind === 'house_door' && obj.interiorId) {
      this.enterInterior(obj.interiorId);
      return;
    }

    if (this.collectedIds.includes(obj.id) || this.unlockedGates.includes(obj.id)) return;

    if (obj.requireFlag && !this.flags[obj.requireFlag]) {
      AudioManager.playWrong();
      this.showToast(obj.lockedMessage ?? 'این بخش هنوز قفل است.', 'warn');
      return;
    }

    if (obj.requireItemId && !InventorySystem.hasItem(this.inventory, obj.requireItemId)) {
      AudioManager.playWrong();
      this.showToast(obj.lockedMessage ?? 'وسیله موردنیاز را همراه ندارید.', 'warn');
      return;
    }

    if (obj.isElectricPuzzle) {
      if (this.flags.generator_powered) {
        this.showToast('مدار برق فعال و ژنراتور روشن است.', 'info');
        return;
      }
      this.engine?.releasePointerLock();
      this.closeSubPanels([]);
      this.showElectricPuzzle = true;
      this.emit();
      return;
    }

    if (obj.questionId) {
      if (this.answeredQuestions.includes(obj.questionId)) {
        this.showToast('این چالش قبلاً با موفقیت حل شده است.', 'info');
        return;
      }
      this.engine?.releasePointerLock();
      this.openQuestion(obj.questionId, () => {
        if (obj.isFinalTerminal) {
          this.completeQuest('q3_final');
          this.screen = 'VICTORY';
          AudioManager.playQuestComplete();
          this.saveGame(true);
          this.emit();
        } else if (obj.kind === 'chest' || obj.kind === 'crate') {
          this.collectedIds.push(obj.id);
        }
        this.engine?.refreshCurrentScene();
      });
      return;
    }

    if (obj.kind === 'gate' && obj.targetRegionId && obj.targetSpawn) {
      AudioManager.playGateOpen();
      this.unlockedGates.push(obj.id);
      this.regionId = obj.targetRegionId;
      this.currentInteriorId = null;
      this.playerTileX = obj.targetSpawn.x;
      this.playerTileY = obj.targetSpawn.y;
      this.playerWorldX = obj.targetSpawn.x * CELL;
      this.playerWorldZ = obj.targetSpawn.y * CELL;
      this.retryMgr.setCheckpoint({
        regionId: obj.targetRegionId,
        interiorId: null,
        x: this.playerWorldX,
        z: this.playerWorldZ,
        yaw: -Math.PI / 2,
      });
      if (obj.targetRegionId === 'industrial' && !this.flags.entered_industrial) {
        this.flags.entered_industrial = true;
        this.completeQuest('q1_exit');
      } else if (obj.targetRegionId === 'medical' && !this.flags.entered_medical) {
        this.flags.entered_medical = true;
        this.completeQuest('q2_exit');
      }
      this.showToast(obj.openMessage ?? 'دروازه باز شد!', 'success');
      this.engine?.loadRegion(obj.targetRegionId, obj.targetSpawn.x, obj.targetSpawn.y, undefined, true);
      this.triggerRegionBanner(
        REGIONS[obj.targetRegionId].name,
        REGIONS[obj.targetRegionId].subtitle,
      );
      this.saveGame(true);
      this.emit();
      return;
    }

    if (obj.kind === 'door') {
      AudioManager.playDoorOpen();
      this.unlockedGates.push(obj.id);
      this.showToast(obj.openMessage ?? 'در باز شد!', 'success');
      this.engine?.refreshCurrentScene();
      this.saveGame(true);
      this.emit();
      return;
    }

    if (obj.kind === 'dossier' || obj.kind === 'pickup') {
      if (obj.rewardCoins) {
        this.coins += obj.rewardCoins;
        this.score += obj.rewardCoins;
        AudioManager.playCoin();
      } else {
        AudioManager.playPickup();
      }
      if (obj.rewardItemId) {
        this.grantItem(obj.rewardItemId, obj.rewardItemQty ?? 1);
      }
      if (obj.flagOnInteract) {
        this.flags[obj.flagOnInteract] = true;
      }
      this.collectedIds.push(obj.id);
      if (this.flags.got_dossier_1 && this.flags.got_dossier_2 && !this.flags.found_all_dossiers) {
        this.flags.found_all_dossiers = true;
        this.completeQuest('q3_dossiers');
      }
      if (obj.openMessage) {
        this.engine?.releasePointerLock();
        this.activeHouseNote = { title: obj.name, body: obj.openMessage };
      } else {
        this.showToast(`${obj.name} جمع‌آوری شد!`, 'success');
      }
      this.engine?.refreshCurrentScene();
      this.saveGame(true);
      this.emit();
      return;
    }

    if (obj.openMessage) {
      AudioManager.playUI();
      this.engine?.releasePointerLock();
      this.activeHouseNote = { title: obj.name, body: obj.openMessage };
      this.emit();
    }
  }

  public openQuestion(questionId: string, onSolved?: () => void) {
    const q = QUESTIONS[questionId];
    if (!q) return;
    this.pendingQuestionCallback = onSolved;
    this.closeSubPanels([]);
    this.activeQuestion = q;
    this.emit();
  }

  public submitQuestionAnswer(selectedIndex: number): { correct: boolean; explanation: string } {
    const q = this.activeQuestion;
    if (!q) return { correct: false, explanation: '' };
    const correct = selectedIndex === q.correctIndex;
    if (correct) {
      AudioManager.playCorrect();
      if (!this.answeredQuestions.includes(q.id)) {
        this.answeredQuestions.push(q.id);
        this.coins += q.rewardCoins;
        this.score += q.rewardCoins + 50;
        if (q.rewardItemId) {
          this.grantItem(q.rewardItemId, 1);
        }
        if (q.unlockFlag) {
          this.flags[q.unlockFlag] = true;
          if (q.unlockFlag === 'solved_elder_quiz') this.completeQuest('q1_elder');
          if (q.unlockFlag === 'solved_well_quiz') this.completeQuest('q1_parts');
          if (q.unlockFlag === 'solved_ind_fuse_quiz') this.completeQuest('q2_fuse');
          if (q.unlockFlag === 'got_access_card_quiz') this.completeQuest('q2_card');
          if (q.unlockFlag === 'solved_med_reception') this.completeQuest('q3_unlock');
          if (q.unlockFlag === 'solved_med_lab_quiz') this.completeQuest('q3_lab');
        }
      }
      this.saveGame(true);
    } else {
      AudioManager.playWrong();
    }
    this.emit();
    return { correct, explanation: q.explanation };
  }

  public closeQuestion(wasCorrect: boolean) {
    this.activeQuestion = null;
    if (wasCorrect && this.pendingQuestionCallback) {
      const cb = this.pendingQuestionCallback;
      this.pendingQuestionCallback = undefined;
      cb();
    } else {
      this.pendingQuestionCallback = undefined;
    }
    this.emit();
  }

  public solveElectricPuzzle() {
    this.showElectricPuzzle = false;
    this.flags.generator_powered = true;
    AudioManager.playGateOpen();
    this.completeQuest('q2_generator');
    this.showToast('مدار برق وصل شد! کنسول کارت دسترسی در شرق فعال است.', 'success');
    this.engine?.refreshCurrentScene();
    this.saveGame(true);
    this.emit();
  }

  private grantItem(itemId: string, qty = 1) {
    const res = InventorySystem.addItem(this.inventory, itemId, qty, this.bagCapacity);
    if (res.ok) {
      this.inventory = res.inventory;
      const name = ITEMS[itemId]?.name ?? itemId;
      this.showToast(`دریافت شد: ${name}`, 'success');
    } else {
      this.showToast(res.reason ?? 'فضای کیف کافی نیست.', 'warn');
    }
  }

  private completeQuest(questId: string) {
    if (this.completedQuests.includes(questId)) return;
    const q = QUEST_MAP[questId];
    if (!q) return;

    this.completedQuests.push(questId);
    this.flags[q.completionFlag] = true;
    this.coins += q.rewardCoins;
    this.score += q.rewardCoins + 100;
    if (q.rewardItemId) {
      this.grantItem(q.rewardItemId, 1);
    }
    if (q.nextQuestId) {
      this.activeQuestId = q.nextQuestId;
    }
    AudioManager.playQuestComplete();
    this.showToast(`مأموریت تکمیل شد: ${q.title} (+${q.rewardCoins} سکه)`, 'success');
    this.saveGame(true);
    this.emit();
  }

  public buyItem(itemId: string) {
    const res = EconomySystem.purchase(
      itemId,
      this.coins,
      this.inventory,
      this.bagCapacity,
      this.mapUpgraded,
      this.speedUpgraded,
    );
    if (!res.ok) {
      AudioManager.playWrong();
      this.showToast(res.reason ?? 'خرید انجام نشد.', 'warn');
      return;
    }
    this.coins = res.coins;
    this.inventory = res.inventory;
    this.bagCapacity = res.bagCapacity;
    this.mapUpgraded = res.mapUpgraded;
    this.speedUpgraded = res.speedUpgraded;
    AudioManager.playCoin();
    this.showToast(`خریداری شد: ${ITEMS[itemId]?.name}`, 'success');
    this.saveGame(true);
    this.emit();
  }

  public useItem(itemId: string) {
    const def = ITEMS[itemId];
    if (!def || !def.usable) return;
    if (!InventorySystem.hasItem(this.inventory, itemId)) {
      this.showToast('این وسیله در کیف شما موجود نیست.', 'warn');
      return;
    }

    if (def.healAmount) {
      if (this.hp >= this.maxHp) {
        this.showToast('سلامتی شما در حال حاضر کامل است.', 'info');
        return;
      }
      this.hp = Math.min(this.maxHp, this.hp + def.healAmount);
      this.inventory = InventorySystem.removeItem(this.inventory, itemId, 1);
      AudioManager.playPickup();
      this.showToast(`${def.name} استفاده شد (+${def.healAmount} سلامتی).`, 'success');
      this.emit();
      return;
    }

    if (def.shieldSeconds) {
      this.shieldRemainingMs = def.shieldSeconds * 1000;
      this.inventory = InventorySystem.removeItem(this.inventory, itemId, 1);
      AudioManager.playPickup();
      this.showToast('محافظ انرژی برای ۱۲ ثانیه فعال شد!', 'success');
      this.emit();
      return;
    }

    if (def.decoyRadius) {
      if (this.decoyCooldownMs > 0) {
        this.showToast('زنگوله هنوز در حال آماده‌سازی است.', 'info');
        return;
      }
      this.inventory = InventorySystem.removeItem(this.inventory, itemId, 1);
      this.decoyCooldownMs = GAME_CONFIG.DECOY_COOLDOWN_MS;
      this.engine?.deployDecoy();
      this.showToast('زنگوله حواس‌پرتی پرتاب شد! مبتلایان نزدیک منحرف می‌شوند.', 'success');
      this.emit();
    }
  }

  public toggleRadio() {
    AudioManager.playUI();
    if (this.radioMessage) {
      this.radioMessage = null;
    } else if (this.currentInteriorId) {
      this.radioMessage =
        'رادیو: درون ساختمان‌ها امن هستید؛ یادداشت‌ها را برای کشف رمز درهای قفل‌شده بررسی کنید.';
    } else if (this.regionId === 'residential') {
      this.radioMessage =
        'رادیو: درهای خانه‌های دارای فانوس طلایی قابل ورود هستند. با سارا و آقا بزرگمهر مشورت کنید.';
    } else if (this.regionId === 'industrial') {
      this.radioMessage =
        'رادیو: ابتدا فیوز انبار شمالی را بردارید، سپس از پل جنوبی به ژنراتور اصلی بروید.';
    } else {
      this.radioMessage =
        'رادیو: هر دو پرونده را در اتاق پزشک و بخش درمان پیدا کنید و کلید آزمایشگاه را از پذیرش بگیرید.';
    }
    this.emit();
  }

  public toggleFlashlight() {
    this.engine?.toggleFlashlight();
  }

  // UI toggles
  public toggleShop(open?: boolean) {
    AudioManager.playUI();
    this.engine?.releasePointerLock();
    this.closeSubPanels(['shop']);
    this.showShop = open ?? !this.showShop;
    this.emit();
  }
  public toggleInventory(open?: boolean) {
    AudioManager.playUI();
    this.engine?.releasePointerLock();
    this.closeSubPanels(['inventory']);
    this.showInventory = open ?? !this.showInventory;
    this.emit();
  }
  public toggleQuests(open?: boolean) {
    AudioManager.playUI();
    this.engine?.releasePointerLock();
    this.closeSubPanels(['quests']);
    this.showQuests = open ?? !this.showQuests;
    this.emit();
  }
  public toggleMinimap(open?: boolean) {
    AudioManager.playUI();
    this.showMinimap = open ?? !this.showMinimap;
    this.emit();
  }
  public toggleHelp(open?: boolean) {
    AudioManager.playUI();
    this.engine?.releasePointerLock();
    this.closeSubPanels(['help']);
    this.showHelp = open ?? !this.showHelp;
    this.emit();
  }
  public toggleSettings(open?: boolean) {
    AudioManager.playUI();
    this.engine?.releasePointerLock();
    this.closeSubPanels(['settings']);
    this.showSettings = open ?? !this.showSettings;
    this.emit();
  }
  public closeHouseNote() {
    AudioManager.playUI();
    this.activeHouseNote = null;
    this.emit();
  }
  public closeElectricPuzzle() {
    AudioManager.playUI();
    this.showElectricPuzzle = false;
    this.emit();
  }

  public toggleMute() {
    const next = !AudioManager.isMuted();
    AudioManager.setMuted(next);
    this.persistSettings(next);
    this.emit();
  }
  public setVolumes(sfx: number, music: number) {
    AudioManager.setVolumes(sfx, music);
    this.persistSettings(AudioManager.isMuted());
    this.emit();
  }
  public setMouseSensitivity(val: number) {
    this.mouseSensitivity = Math.max(0.4, Math.min(2.2, val));
    this.engine?.setMouseSensitivity(this.mouseSensitivity);
    this.persistSettings(AudioManager.isMuted());
    this.emit();
  }
  public setDefaultRetries(count: number) {
    this.defaultRetriesConfig = Math.max(1, Math.min(5, Math.round(count)));
    this.retryMgr.setMaxRetries(this.defaultRetriesConfig);
    this.persistSettings(AudioManager.isMuted());
    this.saveGame(true);
    this.emit();
  }

  private persistSettings(muted: boolean) {
    const vols = AudioManager.getVolumes();
    SaveManager.saveSettings({
      muted,
      soundVolume: vols.sfx,
      musicVolume: vols.music,
      mouseSensitivity: this.mouseSensitivity,
      defaultRetries: this.defaultRetriesConfig,
    });
  }

  // Legacy read-only compatibility accessors for preserved v1 2D backup (src/game/scenes/RegionScene.ts)
  private legacyInputMgr = new InputManager();
  public getRegionId(): RegionId {
    return this.regionId;
  }
  public getPlayerTile(): { x: number; y: number; facing: Direction } {
    return { x: this.playerTileX, y: this.playerTileY, facing: this.playerFacing };
  }
  public setPlayerTile(x: number, y: number, facing?: Direction) {
    this.playerTileX = x;
    this.playerTileY = y;
    if (facing) this.playerFacing = facing;
  }
  public getFlags(): Record<string, boolean> {
    return this.flags;
  }
  public getUnlockedGates(): string[] {
    return this.unlockedGates;
  }
  public isGateUnlocked(id: string): boolean {
    return this.unlockedGates.includes(id);
  }
  public isCollected(id: string): boolean {
    return this.collectedIds.includes(id);
  }
  public isShieldActive(): boolean {
    return this.shieldRemainingMs > 0;
  }
  public getStepDurationMs(): number {
    return this.speedUpgraded
      ? GAME_CONFIG.UPGRADED_STEP_DURATION_MS
      : GAME_CONFIG.BASE_STEP_DURATION_MS;
  }
  public getActiveQuest() {
    return QuestSystem.resolveActiveQuest(this.activeQuestId, this.completedQuests);
  }
  public getInputManager(): InputManager {
    return this.legacyInputMgr;
  }
  public registerSceneHooks(_hooks: {
    onDeployDecoy: () => void;
    onRefreshWorld: () => void;
    onRegionSwitch: (regionId: RegionId, spawnX: number, spawnY: number) => void;
    onResetPlayerPos: (x: number, y: number) => void;
  }) {
    // Active gameplay runs through FirstPersonEngine (v2 3D)
  }
  public onSceneEntered(_region: RegionData) {
    // Active gameplay runs through FirstPersonEngine (v2 3D)
  }
  public updateWorldSnapshot(_data: {
    mapWidth: number;
    mapHeight: number;
    infectedPositions: Array<{ x: number; y: number; alert: boolean }>;
    npcPositions: Array<{ x: number; y: number; name: string }>;
    interactableMarkers: Array<{ x: number; y: number; kind: string }>;
  }) {
    // Active gameplay runs through FirstPersonEngine (v2 3D)
  }
}

export const GameManager = new GameManagerImpl();
