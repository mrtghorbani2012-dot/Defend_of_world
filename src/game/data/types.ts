export type Direction = 'down' | 'left' | 'right' | 'up';

export type RegionId = 'residential' | 'industrial' | 'medical';

export type GameScreen = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';

export type InfectedVariant = 'normal' | 'fast' | 'tank' | 'special';

export type AIState = 'IDLE' | 'WANDER' | 'DETECT' | 'CHASE' | 'SEARCH' | 'RETURN';

export type NPCKind = 'doctor' | 'merchant' | 'mechanic' | 'elder' | 'survivor' | 'staff';

export type ItemCategory = 'consumable' | 'utility' | 'upgrade' | 'quest' | 'document';

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  price: number;
  maxStack: number;
  iconKey: string;
  healAmount?: number;
  shieldSeconds?: number;
  decoyRadius?: number;
  shopAvailable?: boolean;
  usable?: boolean;
}

export interface InventorySlot {
  itemId: string;
  quantity: number;
}

export interface QuestionDef {
  id: string;
  subject: 'ریاضی' | 'علوم' | 'ادبیات' | 'منطق' | 'اطلاعات عمومی';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  rewardCoins: number;
  rewardItemId?: string;
  unlockFlag?: string;
}

export interface DialogueOption {
  label: string;
  nextId?: string;
  action?:
    | { type: 'close' }
    | { type: 'open_shop' }
    | { type: 'open_question'; questionId: string }
    | { type: 'open_electric_puzzle' }
    | { type: 'advance_quest'; questId: string }
    | { type: 'give_item'; itemId: string; qty: number }
    | { type: 'set_flag'; flag: string }
    | { type: 'claim_support'; npcId: string }
    | { type: 'heal_full' }
    | { type: 'trigger_ending' };
  requireFlag?: string;
  hideIfFlag?: string;
  requireItem?: string;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  portraitKey?: 'player' | 'doctor' | 'merchant' | 'elder' | 'infected' | 'mechanic' | 'survivor' | 'staff';
  text: string;
  options: DialogueOption[];
}

export type QuestType = 'main' | 'side' | 'gather' | 'puzzle' | 'dialogue' | 'quiz' | 'explore';

export interface QuestDef {
  id: string;
  regionId: RegionId;
  title: string;
  description: string;
  objectiveText: string;
  type: QuestType;
  rewardCoins: number;
  rewardItemId?: string;
  nextQuestId?: string;
  completionFlag: string;
  requiresQuestId?: string;
  targetMarker?: { x: number; y: number };
}

export interface NPCDef {
  id: string;
  name: string;
  role: string;
  gender: 'male' | 'female';
  kind: NPCKind;
  portraitKey: 'doctor' | 'merchant' | 'elder' | 'mechanic' | 'survivor' | 'staff';
  tileX: number;
  tileY: number;
  facing: Direction;
  dialogueId: string;
  altDialogueId?: string;
  altDialogueFlag?: string;
}

export interface InfectedSpawn {
  id: string;
  variant: InfectedVariant;
  tileX: number;
  tileY: number;
  patrolRadius: number;
}

export type InteractableKind =
  | 'crate'
  | 'barrel'
  | 'chest'
  | 'door'
  | 'gate'
  | 'sign'
  | 'generator'
  | 'panel'
  | 'dossier'
  | 'pickup'
  | 'well'
  | 'terminal'
  | 'cabinet'
  | 'house_door';

export interface InteractableDef {
  id: string;
  kind: InteractableKind;
  name: string;
  tileX: number;
  tileY: number;
  solid: boolean;
  rewardCoins?: number;
  rewardItemId?: string;
  rewardItemQty?: number;
  questionId?: string;
  dialogueId?: string;
  flagOnInteract?: string;
  requireFlag?: string;
  requireItemId?: string;
  requireQuestCompleted?: string;
  targetRegionId?: RegionId;
  targetSpawn?: { x: number; y: number };
  lockedMessage?: string;
  openMessage?: string;
  isElectricPuzzle?: boolean;
  isFinalTerminal?: boolean;
  hiddenUntilFlag?: string;
  spriteKey?: string;
  interiorId?: string;
}

export interface BuildingDef {
  id: string;
  spriteKey: string;
  tileX: number;
  tileY: number;
  widthTiles: number;
  heightTiles: number;
  solidRect?: { ox: number; oy: number; w: number; h: number };
  depthOffsetY?: number;
  enterableInteriorId?: string;
}

export interface PropDef {
  id: string;
  spriteKey: string;
  tileX: number;
  tileY: number;
  widthTiles?: number;
  heightTiles?: number;
  solid: boolean;
  solidFootprint?: { ox: number; oy: number; w: number; h: number };
  depthOffsetY?: number;
  layer?: 'ground' | 'object';
}

export interface RegionData {
  id: RegionId;
  index: number;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  spawnTile: { x: number; y: number };
  tiles: number[][];
  buildings: BuildingDef[];
  props: PropDef[];
  npcs: NPCDef[];
  infected: InfectedSpawn[];
  interactables: InteractableDef[];
  ambientTint?: number;
}

export type InteriorPuzzleDef =
  | {
      id: string;
      type: 'keypad';
      title: string;
      prompt: string;
      hint: string;
      solution: string;
      rewardCoins: number;
      rewardItemId?: string;
      unlockFlag: string;
      unlocksDoorId?: string;
      explanation: string;
    }
  | {
      id: string;
      type: 'timeline';
      title: string;
      prompt: string;
      hint: string;
      events: Array<{ id: string; label: string }>;
      correctOrder: string[];
      rewardCoins: number;
      rewardItemId?: string;
      unlockFlag: string;
      explanation: string;
    };

export interface SaveData {
  version: number;
  savedAt: string;
  regionId: RegionId;
  playerTileX: number;
  playerTileY: number;
  playerFacing: Direction;
  playerWorldX?: number;
  playerWorldZ?: number;
  playerYaw?: number;
  currentInteriorId?: string | null;
  exteriorReturn?: { regionId: RegionId; x: number; z: number; yaw: number } | null;
  hp: number;
  maxHp: number;
  retriesLeft: number;
  maxRetries: number;
  checkpoint?: {
    regionId: RegionId;
    interiorId: string | null;
    x: number;
    z: number;
    yaw: number;
  };
  coins: number;
  bagCapacity: number;
  mapUpgraded: boolean;
  speedUpgraded: boolean;
  inventory: InventorySlot[];
  completedQuests: string[];
  activeQuestId: string;
  flags: Record<string, boolean>;
  collectedIds: string[];
  unlockedGates: string[];
  answeredQuestions: string[];
  helperSupportUsed: Record<string, boolean>;
  discoveredHouses: string[];
  solvedPuzzles: string[];
  totalScore: number;
}

export interface GameHUDState {
  screen: GameScreen;
  regionId: RegionId;
  regionName: string;
  regionIndex: number;
  currentInteriorId: string | null;
  currentInteriorName: string | null;
  playerTileX: number;
  playerTileY: number;
  playerWorldX: number;
  playerWorldZ: number;
  playerYaw: number;
  mapWidth: number;
  mapHeight: number;
  hp: number;
  maxHp: number;
  retriesLeft: number;
  maxRetries: number;
  shieldRemaining: number;
  flashlightOn: boolean;
  crouching: boolean;
  sprinting: boolean;
  pointerLocked: boolean;
  radioMessage: string | null;
  coins: number;
  bagCapacity: number;
  mapUpgraded: boolean;
  speedUpgraded: boolean;
  inventory: InventorySlot[];
  activeQuest: QuestDef | null;
  completedQuests: string[];
  allRegionQuests: QuestDef[];
  nearbyPrompt: string | null;
  infectedPositions: Array<{ x: number; y: number; alert: boolean }>;
  npcPositions: Array<{ x: number; y: number; name: string }>;
  interactableMarkers: Array<{ x: number; y: number; kind: string }>;
  discoveredHouses: string[];
  helperStatuses: Array<{ npcId: string; name: string; label: string; used: boolean }>;
  helperSupportUsed: Record<string, boolean>;
  toast: { id: number; text: string; tone: 'info' | 'success' | 'warn' } | null;
  muted: boolean;
  regionBanner: { id: number; title: string; subtitle: string } | null;
  activeDialogue: { node: DialogueNode; npcId?: string } | null;
  activeQuestion: QuestionDef | null;
  activeInteriorPuzzle: InteriorPuzzleDef | null;
  activeHouseNote: { title: string; body: string } | null;
  showShop: boolean;
  showInventory: boolean;
  showQuests: boolean;
  showMinimap: boolean;
  showHelp: boolean;
  showSettings: boolean;
  showElectricPuzzle: boolean;
  hasSave: boolean;
  score: number;
  stepDelayMs: number;
  flags: Record<string, boolean>;
  solvedPuzzles: string[];
  decoyCooldown: number;
  soundVolume: number;
  musicVolume: number;
  mouseSensitivity: number;
  defaultRetriesConfig: number;
}
