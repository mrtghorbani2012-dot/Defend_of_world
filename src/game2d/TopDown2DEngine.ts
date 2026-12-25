import { GAME_CONFIG } from '../game/GameConfig';
import {
  AIState,
  Direction,
  InteractableDef,
  NPCDef,
  RegionData,
  RegionId,
} from '../game/data/types';
import { REGIONS } from '../game/data/regions';
import { INTERIORS, InteriorDef, InteriorInteractable } from '../game3d/data/interiors';
import { hashXY, OUTLINE, PixelArtAtlas, seeded } from './PixelArtAtlas';
import { PixelSpriteCharacters } from './PixelSpriteCharacters';

export interface Engine2DCallbacks {
  isGameplayBlocked: () => boolean;
  isPlaying: () => boolean;
  isCollected: (id: string) => boolean;
  isGateUnlocked: (id: string) => boolean;
  getFlags: () => Record<string, boolean>;
  getHelperSupportUsed: () => Record<string, boolean>;
  isSpeedUpgraded: () => boolean;
  onTalkNPC: (npc: NPCDef) => void;
  onInteractWorld: (obj: InteractableDef) => void;
  onInteractInterior: (obj: InteriorInteractable) => void;
  onDamagePlayer: (amount: number) => void;
  onPromptChange: (prompt: string | null) => void;
  onSnapshot: (snap: {
    x: number;
    z: number;
    tileX: number;
    tileY: number;
    yaw: number;
    facing: Direction;
    mapWidth: number;
    mapHeight: number;
    infectedPositions: Array<{ x: number; y: number; alert: boolean }>;
    npcPositions: Array<{ x: number; y: number; name: string }>;
    interactableMarkers: Array<{ x: number; y: number; kind: string }>;
    crouching: boolean;
    sprinting: boolean;
    flashlightOn: boolean;
    pointerLocked: boolean;
  }) => void;
  onToggleMap: () => void;
  onToggleInventory: () => void;
  onToggleQuests: () => void;
  onToggleHelp: () => void;
  onTogglePause: () => void;
  onToggleRadio: () => void;
  onToggleFlashlight: (on: boolean) => void;
  onUseDecoy: () => void;
  onDiscoverHouse: (interiorId: string) => void;
  onFadeChange: (alpha: number) => void;
}

interface BoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  id?: string;
}

interface Infected2D {
  id: string;
  variant: 'normal' | 'fast' | 'tank' | 'special';
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  targetX: number;
  targetY: number;
  angle: number;
  state: AIState;
  stateTimer: number;
  speed: number;
  detectRange: number;
  walkPhase: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface VillageBrazier {
  x: number;
  y: number;
}

interface SmokeOrigin {
  x: number;
  y: number;
  phase: number;
  scale: number;
}

const NATIVE_TILE = 32; // Native pixel-art resolution per tile (matches reference density!)
const PX_SCALE = 2; // Crisp integer 2x upscale -> 64px logical world tile
const TILE_PX = NATIVE_TILE * PX_SCALE; // 64 CSS px
const INTERIOR_PPM = 54;
const CELL_M = GAME_CONFIG.WORLD_CELL_METERS;
const PLAYER_RADIUS_PX = 16;

function angleToDirection(rad: number): Direction {
  const n = ((rad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (n < Math.PI * 0.25 || n >= Math.PI * 1.75) return 'right';
  if (n < Math.PI * 0.75) return 'down';
  if (n < Math.PI * 1.25) return 'left';
  return 'up';
}

function screenAngleToMinimapYaw(screenAngle: number): number {
  return -(screenAngle + Math.PI / 2);
}

function minimapYawToScreenAngle(yaw: number): number {
  return -yaw - Math.PI / 2;
}

export class TopDown2DEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: Engine2DCallbacks;

  private atlas = new PixelArtAtlas();
  private chars = new PixelSpriteCharacters();
  private tileCache: HTMLCanvasElement | null = null;
  private cachedRegionId: RegionId | null = null;
  private braziers: VillageBrazier[] = [];
  private smokeOrigins: SmokeOrigin[] = [];

  // Viewport
  private viewW = 1280;
  private viewH = 720;
  private dpr = 1;

  // Scene state
  private currentRegionId: RegionId = 'residential';
  private currentInteriorId: string | null = null;
  private colliders: BoxCollider[] = [];
  private infected: Infected2D[] = [];
  private motes: DustMote[] = [];
  private activeDecoy: { x: number; y: number; ttl: number; maxTtl: number } | null = null;

  // Player state
  private px = 3 * TILE_PX;
  private py = 12 * TILE_PX;
  private aimAngle = Math.PI / 2;
  private movePhase = 0;
  private isMoving = false;
  private camX = 0;
  private camY = 0;
  private flashlightOn = false;
  private crouching = false;
  private sprinting = false;
  private invulnTimer = 0;
  private contactCooldown = 0;
  private hitFlash = 0;

  // Prompt cache
  private currentPromptTarget:
    | { type: 'npc'; def: NPCDef; label: string; x: number; y: number }
    | { type: 'world'; def: InteractableDef; label: string; x: number; y: number }
    | { type: 'interior'; def: InteriorInteractable; label: string; x: number; y: number }
    | null = null;

  // Loop
  private keys = new Set<string>();
  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private snapshotAccum = 0;
  private disposed = false;
  private transitionBusy = false;
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseActive = false;

  // Bound listeners
  private boundResize: () => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundBlur: () => void;

  constructor(container: HTMLElement, callbacks: Engine2DCallbacks) {
    this.container = container;
    this.cb = callbacks;

    this.canvas = document.createElement('canvas');
    this.canvas.style.display = 'block';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.cursor = 'default';
    this.canvas.style.imageRendering = 'pixelated';
    container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d', { alpha: false })!;

    this.boundResize = () => this.resize();
    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundMouseMove = (e) => this.handleMouseMove(e);
    this.boundMouseDown = (e) => this.handleMouseDown(e);
    this.boundBlur = () => this.keys.clear();

    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.canvas.addEventListener('mousemove', this.boundMouseMove);
    this.canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('blur', this.boundBlur);

    this.resize();
    this.initMotes();
    this.buildRegion('residential', REGIONS.residential.spawnTile.x, REGIONS.residential.spawnTile.y);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  private initMotes() {
    this.motes = Array.from({ length: 42 }, () => ({
      x: Math.random() * 2500,
      y: Math.random() * 1700,
      vx: 8 + Math.random() * 10,
      vy: -5 + Math.random() * 8,
      r: Math.random() > 0.5 ? 2 : 1.5,
      alpha: 0.25 + Math.random() * 0.35,
    }));
  }

  private resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  // ===========================================================================
  // PUBLIC API (called by GameManager)
  // ===========================================================================
  public setMouseSensitivity(_sens: number) {
    // 2D mode aims directly with keyboard / pointer
  }

  public setFlashlight(on: boolean) {
    this.flashlightOn = on;
    this.cb.onToggleFlashlight(on);
    this.emitSnapshotNow();
  }

  public toggleFlashlight() {
    this.setFlashlight(!this.flashlightOn);
  }

  public clearInputs() {
    this.keys.clear();
    this.crouching = false;
    this.sprinting = false;
    this.isMoving = false;
  }

  public releasePointerLock() {
    // No pointer lock in 2D mode
  }

  public loadRegion(
    regionId: RegionId,
    spawnTileX: number,
    spawnTileY: number,
    explicitWorldPos?: { x: number; z: number; yaw: number },
    fade = false,
  ) {
    const run = () => {
      this.currentRegionId = regionId;
      this.currentInteriorId = null;
      this.buildRegion(regionId, spawnTileX, spawnTileY, explicitWorldPos);
      this.emitSnapshotNow();
    };
    if (fade) this.runFade(run);
    else run();
  }

  public loadInterior(
    interiorId: string,
    fade = true,
    explicitPos?: { x: number; z: number; yaw: number },
  ) {
    if (!INTERIORS[interiorId]) return;
    const run = () => {
      this.currentInteriorId = interiorId;
      this.cb.onDiscoverHouse(interiorId);
      this.buildInterior(INTERIORS[interiorId], explicitPos);
      this.emitSnapshotNow();
    };
    if (fade) this.runFade(run);
    else run();
  }

  public refreshCurrentScene() {
    if (this.currentInteriorId && INTERIORS[this.currentInteriorId]) {
      this.buildInteriorColliders(INTERIORS[this.currentInteriorId]);
    } else {
      this.buildRegionColliders(REGIONS[this.currentRegionId]);
    }
    this.emitSnapshotNow();
  }

  public deployDecoy() {
    const dist = 120;
    this.activeDecoy = {
      x: this.px + Math.cos(this.aimAngle) * dist,
      y: this.py + Math.sin(this.aimAngle) * dist,
      ttl: GAME_CONFIG.DECOY_DURATION_MS / 1000,
      maxTtl: GAME_CONFIG.DECOY_DURATION_MS / 1000,
    };
  }

  private runFade(fn: () => void) {
    if (this.transitionBusy) {
      fn();
      return;
    }
    this.transitionBusy = true;
    this.cb.onFadeChange(1);
    window.setTimeout(() => {
      fn();
      window.setTimeout(() => {
        this.cb.onFadeChange(0);
        this.transitionBusy = false;
      }, 90);
    }, 170);
  }

  // ===========================================================================
  // ORGANIC PIXEL-ART TERRAIN BAKER (32x32 native canvas + auto-tiling edges!)
  // ===========================================================================
  private bakeRegionGround(region: RegionData) {
    const c = document.createElement('canvas');
    c.width = region.width * NATIVE_TILE;
    c.height = region.height * NATIVE_TILE;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;

    const isGrass = (t: number) => t === 0 || t === 1;
    const isSand = (t: number) => t === 2;
    const isCobble = (t: number) => t === 3;
    const getT = (tx: number, ty: number) => region.tiles[ty]?.[tx] ?? -1;

    // 1. Base tiles with deterministic variant selection (breaks up tiling!)
    for (let y = 0; y < region.height; y++) {
      for (let x = 0; x < region.width; x++) {
        const code = region.tiles[y][x];
        const variant = Math.floor(hashXY(x, y, 7) * 4);
        const tileCanvas = this.atlas.getTerrainTile(code, variant);
        g.drawImage(tileCanvas, x * NATIVE_TILE, y * NATIVE_TILE);
      }
    }

    // 2. Organic neighbor-aware edge blending (matches Image 1 & 2 hand-painted borders!)
    for (let y = 0; y < region.height; y++) {
      for (let x = 0; x < region.width; x++) {
        const code = region.tiles[y][x];
        const ox = x * NATIVE_TILE;
        const oy = y * NATIVE_TILE;

        // Warm sandy transition lip between grass and dirt / cobble
        if (isSand(code) || isCobble(code)) {
          const edgeCol = isCobble(code) ? '#cbb880' : '#8dc43f';
          const shadeCol = isCobble(code) ? '#8f7d58' : '#5e912a';
          const topG = isGrass(getT(x, y - 1));
          const botG = isGrass(getT(x, y + 1));
          const leftG = isGrass(getT(x - 1, y));
          const rightG = isGrass(getT(x + 1, y));

          if (topG) {
            for (let pxX = 0; pxX < NATIVE_TILE; pxX++) {
              const lip = 2 + Math.floor(hashXY(x * 32 + pxX, y, 11) * 3);
              g.fillStyle = isCobble(code) ? '#8dc43f' : edgeCol;
              g.fillRect(ox + pxX, oy, 1, lip);
              if (hashXY(x * 32 + pxX, y, 21) > 0.45) {
                g.fillStyle = shadeCol;
                g.fillRect(ox + pxX, oy + lip, 1, 1);
              }
            }
          }
          if (botG) {
            for (let pxX = 0; pxX < NATIVE_TILE; pxX++) {
              const lip = 2 + Math.floor(hashXY(x * 32 + pxX, y, 13) * 3);
              g.fillStyle = isCobble(code) ? '#8dc43f' : edgeCol;
              g.fillRect(ox + pxX, oy + NATIVE_TILE - lip, 1, lip);
              g.fillStyle = '#a89a6a';
              g.fillRect(ox + pxX, oy + NATIVE_TILE - lip - 1, 1, 1);
            }
          }
          if (leftG) {
            for (let pxY = 0; pxY < NATIVE_TILE; pxY++) {
              const lip = 2 + Math.floor(hashXY(x, y * 32 + pxY, 17) * 3);
              g.fillStyle = isCobble(code) ? '#8dc43f' : edgeCol;
              g.fillRect(ox, oy + pxY, lip, 1);
              if (hashXY(x, y * 32 + pxY, 27) > 0.5) {
                g.fillStyle = shadeCol;
                g.fillRect(ox + lip, oy + pxY, 1, 1);
              }
            }
          }
          if (rightG) {
            for (let pxY = 0; pxY < NATIVE_TILE; pxY++) {
              const lip = 2 + Math.floor(hashXY(x, y * 32 + pxY, 19) * 3);
              g.fillStyle = isCobble(code) ? '#8dc43f' : edgeCol;
              g.fillRect(ox + NATIVE_TILE - lip, oy + pxY, lip, 1);
            }
          }

          // Sandy transition scatter between cobble & sandy dirt
          if (isCobble(code)) {
            const adjSandTop = isSand(getT(x, y - 1));
            const adjSandBot = isSand(getT(x, y + 1));
            const adjSandLeft = isSand(getT(x - 1, y));
            const adjSandRight = isSand(getT(x + 1, y));
            g.fillStyle = '#dfcb92';
            if (adjSandTop) {
              for (let i = 0; i < 18; i++) {
                g.fillRect(ox + Math.floor(hashXY(i, x + y, 31) * 30), oy + Math.floor(hashXY(i, y, 33) * 6), 2, 2);
              }
            }
            if (adjSandBot) {
              for (let i = 0; i < 18; i++) {
                g.fillRect(ox + Math.floor(hashXY(i, x + y, 35) * 30), oy + 24 + Math.floor(hashXY(i, y, 37) * 6), 2, 2);
              }
            }
            if (adjSandLeft) {
              for (let i = 0; i < 18; i++) {
                g.fillRect(ox + Math.floor(hashXY(i, x, 39) * 6), oy + Math.floor(hashXY(i, y, 41) * 30), 2, 2);
              }
            }
            if (adjSandRight) {
              for (let i = 0; i < 18; i++) {
                g.fillRect(ox + 24 + Math.floor(hashXY(i, x, 43) * 6), oy + Math.floor(hashXY(i, y, 45) * 30), 2, 2);
              }
            }
          }
        }

        // Craggy stone & grass shoreline rim around pond / canal
        if (code === 5) {
          const topLand = getT(x, y - 1) !== 5 && getT(x, y - 1) !== 10;
          const botLand = getT(x, y + 1) !== 5 && getT(x, y + 1) !== 10;
          const leftLand = getT(x - 1, y) !== 5 && getT(x - 1, y) !== 10;
          const rightLand = getT(x + 1, y) !== 5 && getT(x + 1, y) !== 10;
          if (topLand) {
            g.fillStyle = '#5c5448'; g.fillRect(ox, oy, NATIVE_TILE, 4);
            g.fillStyle = '#9c9382'; g.fillRect(ox, oy, NATIVE_TILE, 2);
            g.fillStyle = '#c8f0fa'; g.fillRect(ox, oy + 4, NATIVE_TILE, 1);
          }
          if (botLand) {
            g.fillStyle = '#5c5448'; g.fillRect(ox, oy + NATIVE_TILE - 3, NATIVE_TILE, 3);
            g.fillStyle = '#c8f0fa'; g.fillRect(ox, oy + NATIVE_TILE - 4, NATIVE_TILE, 1);
          }
          if (leftLand) {
            g.fillStyle = '#5c5448'; g.fillRect(ox, oy, 3, NATIVE_TILE);
            g.fillStyle = '#9c9382'; g.fillRect(ox, oy, 2, NATIVE_TILE);
          }
          if (rightLand) {
            g.fillStyle = '#5c5448'; g.fillRect(ox + NATIVE_TILE - 3, oy, 3, NATIVE_TILE);
          }
        }

        // Steel/wood bridge handrails matching warm village craft
        if (code === 10 && (y === 11 || y === 13 || y === 19 || y === 21)) {
          const isTop = y === 11 || y === 19;
          const railY = isTop ? oy : oy + NATIVE_TILE - 4;
          g.fillStyle = OUTLINE; g.fillRect(ox, railY, NATIVE_TILE, 4);
          g.fillStyle = '#e0a938'; g.fillRect(ox, railY + 1, NATIVE_TILE, 2);
          g.fillStyle = '#5c3c22'; g.fillRect(ox + 2, railY, 3, 4);
          g.fillRect(ox + 27, railY, 3, 4);
        }

        // Subtle asphalt curb shadow
        if (code === 6 || code === 7) {
          g.fillStyle = 'rgba(42, 34, 27, 0.25)';
          if (getT(x, y - 1) !== 6 && getT(x, y - 1) !== 7 && getT(x, y - 1) !== 10) g.fillRect(ox, oy, NATIVE_TILE, 2);
          if (getT(x, y + 1) !== 6 && getT(x, y + 1) !== 7 && getT(x, y + 1) !== 10) g.fillRect(ox, oy + NATIVE_TILE - 2, NATIVE_TILE, 2);
        }
      }
    }

    // 3. Wooden boardwalk planks directly in front of village houses (exact Image 1 touch!)
    if (region.id === 'residential') {
      const boards = this.atlas.getDecal('boards');
      region.buildings.forEach((b) => {
        const bx = (b.tileX + Math.floor(b.widthTiles / 2)) * NATIVE_TILE;
        const by = (b.tileY + b.heightTiles) * NATIVE_TILE;
        g.drawImage(boards, bx, by);
      });
    }

    // 4. Deterministic storytelling yard clutter (stumps, mossy rocks, mushrooms, wildflowers)
    // Placed purely on quiet grass edges so pathways stay super clean and readable!
    this.braziers = [];
    if (region.id === 'residential') {
      const occupied = new Set<string>();
      region.buildings.forEach((b) => {
        for (let by = b.tileY - 1; by <= b.tileY + b.heightTiles; by++) {
          for (let bx = b.tileX - 1; bx <= b.tileX + b.widthTiles; bx++) {
            occupied.add(`${bx},${by}`);
          }
        }
      });
      region.props.forEach((p) => occupied.add(`${p.tileX},${p.tileY}`));
      region.interactables.forEach((o) => occupied.add(`${o.tileX},${o.tileY}`));
      region.npcs.forEach((n) => occupied.add(`${n.tileX},${n.tileY}`));

      const stump = this.atlas.getDecal('stump');
      const rock = this.atlas.getDecal('rock');
      const mush = this.atlas.getDecal('mushroom');
      const flw = this.atlas.getDecal('flower_patch');

      for (let y = 2; y < region.height - 2; y++) {
        for (let x = 2; x < region.width - 2; x++) {
          if (!isGrass(getT(x, y)) || occupied.has(`${x},${y}`)) continue;
          const r = hashXY(x, y, 91);
          const ox = x * NATIVE_TILE;
          const oy = y * NATIVE_TILE;
          if (r > 0.94) g.drawImage(stump, ox + 6, oy + 8);
          else if (r > 0.87) g.drawImage(rock, ox + 5, oy + 8);
          else if (r > 0.78) g.drawImage(mush, ox + 10, oy + 12);
          else if (r > 0.62) g.drawImage(flw, ox + 7, oy + 10);
        }
      }

      // Cozy crackling village braziers beside key gathering spots (Image 1 hearth warmth!)
      const brazierSpots: Array<[number, number]> = [
        [10, 10],
        [20, 7],
        [23, 10],
        [12, 18],
      ];
      brazierSpots.forEach(([bx, by]) => {
        this.braziers.push({
          x: (bx + 0.5) * TILE_PX,
          y: (by + 0.5) * TILE_PX,
        });
      });
    }

    // 5. Cache smoke emitter positions for house chimneys & factory smokestacks
    this.smokeOrigins = [];
    region.buildings.forEach((b) => {
      if (b.spriteKey.startsWith('house_') || b.spriteKey === 'corner_shop') {
        this.smokeOrigins.push({
          x: (b.tileX + b.widthTiles) * TILE_PX - 54,
          y: b.tileY * TILE_PX + 10,
          phase: seeded(b.tileX * 13 + b.tileY * 7) * 10,
          scale: 0.75,
        });
      } else if (b.spriteKey === 'factory_main') {
        this.smokeOrigins.push({
          x: b.tileX * TILE_PX + 52,
          y: b.tileY * TILE_PX + 16,
          phase: 0,
          scale: 1.4,
        });
        this.smokeOrigins.push({
          x: b.tileX * TILE_PX + 112,
          y: b.tileY * TILE_PX + 16,
          phase: 2.3,
          scale: 1.35,
        });
      }
    });

    this.tileCache = c;
    this.cachedRegionId = region.id;
  }

  private buildRegion(
    regionId: RegionId,
    spawnTileX: number,
    spawnTileY: number,
    explicitWorldPos?: { x: number; z: number; yaw: number },
  ) {
    const region = REGIONS[regionId];
    if (this.cachedRegionId !== regionId || !this.tileCache) {
      this.bakeRegionGround(region);
    }

    this.buildRegionColliders(region);
    this.activeDecoy = null;

    this.infected = region.infected.map((sp) => {
      const ix = (sp.tileX + 0.5) * TILE_PX;
      const iy = (sp.tileY + 0.5) * TILE_PX;
      return {
        id: sp.id,
        variant: sp.variant,
        x: ix,
        y: iy,
        homeX: ix,
        homeY: iy,
        patrolRadius: sp.patrolRadius * TILE_PX,
        targetX: ix,
        targetY: iy,
        angle: Math.PI / 2,
        state: 'IDLE',
        stateTimer: 1 + Math.random() * 2,
        speed: sp.variant === 'fast' ? 128 : sp.variant === 'tank' ? 76 : 94,
        detectRange: sp.variant === 'special' ? 280 : 225,
        walkPhase: Math.random() * Math.PI * 2,
      };
    });

    if (explicitWorldPos) {
      this.px = (explicitWorldPos.x / CELL_M + 0.5) * TILE_PX;
      this.py = (explicitWorldPos.z / CELL_M + 0.5) * TILE_PX;
      this.aimAngle = minimapYawToScreenAngle(explicitWorldPos.yaw);
    } else {
      this.px = (spawnTileX + 0.5) * TILE_PX;
      this.py = (spawnTileY + 0.5) * TILE_PX;
      this.aimAngle = Math.PI / 2;
    }

    this.snapCamera();
  }

  private buildRegionColliders(region: RegionData) {
    this.colliders = [];
    for (let y = 0; y < region.height; y++) {
      for (let x = 0; x < region.width; x++) {
        const t = region.tiles[y][x];
        if (t === 5 || t === 18 || t === 19 || t === 20) {
          this.colliders.push({
            minX: x * TILE_PX,
            maxX: (x + 1) * TILE_PX,
            minY: y * TILE_PX,
            maxY: (y + 1) * TILE_PX,
          });
        }
      }
    }

    region.buildings.forEach((b) => {
      const s = b.solidRect ?? { ox: 0, oy: 0, w: b.widthTiles, h: b.heightTiles };
      this.colliders.push({
        minX: (b.tileX + s.ox) * TILE_PX + 4,
        maxX: (b.tileX + s.ox + s.w) * TILE_PX - 4,
        minY: (b.tileY + s.oy) * TILE_PX + 4,
        maxY: (b.tileY + s.oy + s.h) * TILE_PX - 4,
        id: b.id,
      });
    });

    region.props.forEach((p) => {
      if (!p.solid) return;
      const fp = p.solidFootprint ?? { ox: 0, oy: 0, w: p.widthTiles ?? 1, h: p.heightTiles ?? 1 };
      const pad = p.spriteKey.includes('fence') ? 10 : 12;
      this.colliders.push({
        minX: (p.tileX + fp.ox) * TILE_PX + pad,
        maxX: (p.tileX + fp.ox + fp.w) * TILE_PX - pad,
        minY: (p.tileY + fp.oy) * TILE_PX + pad,
        maxY: (p.tileY + fp.oy + fp.h) * TILE_PX - pad,
      });
    });

    region.npcs.forEach((n) => {
      const cx = (n.tileX + 0.5) * TILE_PX;
      const cy = (n.tileY + 0.5) * TILE_PX;
      this.colliders.push({ minX: cx - 14, maxX: cx + 14, minY: cy - 14, maxY: cy + 14 });
    });

    region.interactables.forEach((o) => {
      if (!o.solid) return;
      if (this.cb.isGateUnlocked(o.id) || this.cb.isCollected(o.id)) return;
      const cx = (o.tileX + 0.5) * TILE_PX;
      const cy = (o.tileY + 0.5) * TILE_PX;
      this.colliders.push({
        minX: cx - 24,
        maxX: cx + 24,
        minY: cy - 22,
        maxY: cy + 22,
        id: o.id,
      });
    });
  }

  private buildInterior(
    def: InteriorDef,
    explicitPos?: { x: number; z: number; yaw: number },
  ) {
    this.infected = [];
    this.activeDecoy = null;
    this.buildInteriorColliders(def);

    if (explicitPos) {
      this.px = explicitPos.x * INTERIOR_PPM;
      this.py = explicitPos.z * INTERIOR_PPM;
      this.aimAngle = minimapYawToScreenAngle(explicitPos.yaw);
    } else {
      this.px = def.spawnX * INTERIOR_PPM;
      this.py = def.spawnZ * INTERIOR_PPM;
      this.aimAngle = -Math.PI / 2;
    }
    this.snapCamera();
  }

  private buildInteriorColliders(def: InteriorDef) {
    this.colliders = [];
    const flags = this.cb.getFlags();
    const hw = (def.width * INTERIOR_PPM) / 2;
    const hd = (def.depth * INTERIOR_PPM) / 2;
    const t = 20;

    this.colliders.push({ minX: -hw - t, maxX: hw + t, minY: -hd - t, maxY: -hd + 4 });
    this.colliders.push({ minX: -hw - t, maxX: hw + t, minY: hd - 4, maxY: hd + t });
    this.colliders.push({ minX: -hw - t, maxX: -hw + 4, minY: -hd - t, maxY: hd + t });
    this.colliders.push({ minX: hw - 4, maxX: hw + t, minY: -hd - t, maxY: hd + t });

    def.walls.forEach((w) => {
      const cx = w.x * INTERIOR_PPM;
      const cy = w.z * INTERIOR_PPM;
      const pw = Math.max(14, w.w * INTERIOR_PPM);
      const pd = Math.max(14, w.d * INTERIOR_PPM);
      this.colliders.push({ minX: cx - pw / 2, maxX: cx + pw / 2, minY: cy - pd / 2, maxY: cy + pd / 2 });
    });

    def.doors.forEach((d) => {
      const unlocked = d.lockedByFlag ? Boolean(flags[d.lockedByFlag]) : true;
      if (unlocked) return;
      const cx = d.x * INTERIOR_PPM;
      const cy = d.z * INTERIOR_PPM;
      const dw = Math.max(20, d.w * INTERIOR_PPM);
      const dd = Math.max(14, d.d * INTERIOR_PPM);
      this.colliders.push({
        minX: cx - dw / 2,
        maxX: cx + dw / 2,
        minY: cy - dd / 2,
        maxY: cy + dd / 2,
        id: d.id,
      });
    });

    def.props.forEach((p) => {
      if (!p.solid) return;
      const cx = p.x * INTERIOR_PPM;
      const cy = p.z * INTERIOR_PPM;
      const pw = (p.w ?? 1.1) * INTERIOR_PPM * 0.78;
      const pd = (p.d ?? 0.9) * INTERIOR_PPM * 0.78;
      this.colliders.push({ minX: cx - pw / 2, maxX: cx + pw / 2, minY: cy - pd / 2, maxY: cy + pd / 2 });
    });
  }

  // ===========================================================================
  // INPUT
  // ===========================================================================
  private handleKeyDown(e: KeyboardEvent) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (e.repeat) return;

    if (code === 'Escape') {
      this.cb.onTogglePause();
      return;
    }
    if (code === 'KeyH') {
      this.cb.onToggleHelp();
      return;
    }
    if (!this.cb.isPlaying()) return;

    if (code === 'KeyM') this.cb.onToggleMap();
    else if (code === 'KeyI' || code === 'Tab') this.cb.onToggleInventory();
    else if (code === 'KeyQ') this.cb.onToggleQuests();
    else if (code === 'KeyF') this.toggleFlashlight();
    else if (code === 'KeyR') this.cb.onToggleRadio();
    else if (code === 'KeyG' || code === 'Digit3') {
      if (!this.cb.isGameplayBlocked()) this.cb.onUseDecoy();
    } else if (code === 'KeyE' || code === 'Enter') {
      if (!this.cb.isGameplayBlocked()) this.triggerInteract();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.mouseActive = true;
    if (this.cb.isPlaying() && !this.cb.isGameplayBlocked() && this.flashlightOn) {
      this.aimAngle = Math.atan2(this.mouseScreenY + this.camY - this.py, this.mouseScreenX + this.camX - this.px);
    }
  }

  private handleMouseDown(e: MouseEvent) {
    if (e.button !== 0 || !this.cb.isPlaying() || this.cb.isGameplayBlocked()) return;
    const rect = this.canvas.getBoundingClientRect();
    const clickWX = e.clientX - rect.left + this.camX;
    const clickWY = e.clientY - rect.top + this.camY;
    if (
      this.currentPromptTarget &&
      Math.hypot(clickWX - this.currentPromptTarget.x, clickWY - this.currentPromptTarget.y) < 76
    ) {
      this.triggerInteract();
    }
  }

  private triggerInteract() {
    const t = this.currentPromptTarget;
    if (!t) return;
    if (t.type === 'npc') this.cb.onTalkNPC(t.def);
    else if (t.type === 'world') this.cb.onInteractWorld(t.def);
    else this.cb.onInteractInterior(t.def);
  }

  // ===========================================================================
  // UPDATE LOOP
  // ===========================================================================
  private tick(now: number) {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    if (this.cb.isPlaying() && !this.cb.isGameplayBlocked()) {
      this.updatePlayer(dt);
      if (!this.currentInteriorId) this.updateInfected(dt);
      this.updatePromptTarget();
    } else if (!this.cb.isPlaying()) {
      const region = REGIONS[this.currentRegionId];
      const maxX = Math.max(0, region.width * TILE_PX - this.viewW);
      const maxY = Math.max(0, region.height * TILE_PX - this.viewH);
      this.camX = maxX * (0.28 + 0.18 * Math.sin(this.elapsed * 0.13));
      this.camY = maxY * (0.34 + 0.1 * Math.cos(this.elapsed * 0.1));
    }

    if (this.activeDecoy) {
      this.activeDecoy.ttl -= dt;
      if (this.activeDecoy.ttl <= 0) this.activeDecoy = null;
    }

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 2.5);

    this.updateMotes(dt);
    this.render();

    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.1) {
      this.snapshotAccum = 0;
      this.emitSnapshotNow();
    }

    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  private resolveCollisions(nx: number, ny: number, radius: number): { x: number; y: number } {
    let x = nx;
    let y = ny;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const cx = Math.max(c.minX, Math.min(x, c.maxX));
      const cy = Math.max(c.minY, Math.min(y, c.maxY));
      const dx = x - cx;
      const dy = y - cy;
      const dSq = dx * dx + dy * dy;
      if (dSq < radius * radius) {
        const d = Math.sqrt(dSq);
        if (d > 0.001) {
          const push = radius - d;
          x += (dx / d) * push;
          y += (dy / d) * push;
        } else {
          const dl = Math.abs(x - c.minX);
          const dr = Math.abs(c.maxX - x);
          const dt = Math.abs(y - c.minY);
          const db = Math.abs(c.maxY - y);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) x = c.minX - radius;
          else if (m === dr) x = c.maxX + radius;
          else if (m === dt) y = c.minY - radius;
          else y = c.maxY + radius;
        }
      }
    }
    return { x, y };
  }

  private updatePlayer(dt: number) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.contactCooldown > 0) this.contactCooldown = Math.max(0, this.contactCooldown - dt);

    const mx =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const my =
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);

    this.crouching =
      this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
    this.isMoving = mx !== 0 || my !== 0;
    this.sprinting =
      !this.crouching &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      this.isMoving;

    let speed = this.cb.isSpeedUpgraded() ? 235 : 185;
    if (this.crouching) speed *= 0.56;
    else if (this.sprinting) speed *= 1.42;

    if (this.isMoving) {
      const len = Math.hypot(mx, my);
      const res = this.resolveCollisions(
        this.px + (mx / len) * speed * dt,
        this.py + (my / len) * speed * dt,
        PLAYER_RADIUS_PX,
      );
      this.px = res.x;
      this.py = res.y;
      this.movePhase += dt * (this.sprinting ? 11.5 : this.crouching ? 5.5 : 8.5);
      if (!this.flashlightOn || !this.mouseActive) {
        this.aimAngle = Math.atan2(my, mx);
      }
    }

    const target = this.getTargetCamera();
    this.camX += (target.x - this.camX) * Math.min(1, dt * 10);
    this.camY += (target.y - this.camY) * Math.min(1, dt * 10);
  }

  private getTargetCamera(): { x: number; y: number } {
    if (this.currentInteriorId && INTERIORS[this.currentInteriorId]) {
      const def = INTERIORS[this.currentInteriorId];
      const rw = def.width * INTERIOR_PPM + 140;
      const rh = def.depth * INTERIOR_PPM + 140;
      if (rw <= this.viewW && rh <= this.viewH) {
        return { x: -this.viewW / 2, y: -this.viewH / 2 };
      }
      return { x: this.px - this.viewW / 2, y: this.py - this.viewH / 2 };
    }

    const region = REGIONS[this.currentRegionId];
    const worldW = region.width * TILE_PX;
    const worldH = region.height * TILE_PX;
    const tx = this.px - this.viewW / 2;
    const ty = this.py - this.viewH / 2;
    return {
      x: worldW > this.viewW ? Math.max(0, Math.min(worldW - this.viewW, tx)) : (worldW - this.viewW) / 2,
      y: worldH > this.viewH ? Math.max(0, Math.min(worldH - this.viewH, ty)) : (worldH - this.viewH) / 2,
    };
  }

  private snapCamera() {
    const t = this.getTargetCamera();
    this.camX = t.x;
    this.camY = t.y;
  }

  private updateInfected(dt: number) {
    const stealthMult = this.crouching ? 0.5 : this.sprinting ? 1.25 : 1.0;

    for (let i = 0; i < this.infected.length; i++) {
      const e = this.infected[i];
      const distP = Math.hypot(this.px - e.x, this.py - e.y);
      const effDetect = e.detectRange * stealthMult;

      if (this.activeDecoy) {
        if (Math.hypot(this.activeDecoy.x - e.x, this.activeDecoy.y - e.y) < 360) {
          e.state = 'SEARCH';
          e.targetX = this.activeDecoy.x;
          e.targetY = this.activeDecoy.y;
          e.stateTimer = 2.0;
        }
      } else if (distP < effDetect) {
        if (e.state === 'IDLE' || e.state === 'WANDER' || e.state === 'RETURN') {
          e.state = 'DETECT';
          e.stateTimer = 0.4;
        } else if (e.state === 'DETECT') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'CHASE';
        }
      } else if (e.state === 'CHASE' && distP > effDetect * 1.45) {
        e.state = 'SEARCH';
        e.stateTimer = 2.5;
        e.targetX = this.px;
        e.targetY = this.py;
      }

      if (e.state === 'CHASE') {
        e.targetX = this.px;
        e.targetY = this.py;
      } else if (e.state === 'SEARCH') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'RETURN';
      } else if (e.state === 'RETURN') {
        e.targetX = e.homeX;
        e.targetY = e.homeY;
        if (Math.hypot(e.homeX - e.x, e.homeY - e.y) < 18) e.state = 'IDLE';
      } else {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = e.state === 'IDLE' ? 'WANDER' : 'IDLE';
          e.stateTimer = 1.6 + Math.random() * 2.4;
          if (e.state === 'WANDER') {
            const a = Math.random() * Math.PI * 2;
            const r = 36 + Math.random() * e.patrolRadius;
            e.targetX = e.homeX + Math.cos(a) * r;
            e.targetY = e.homeY + Math.sin(a) * r;
          }
        }
      }

      if (e.state === 'CHASE' || e.state === 'WANDER' || e.state === 'SEARCH' || e.state === 'RETURN') {
        const tx = e.targetX - e.x;
        const ty = e.targetY - e.y;
        const d = Math.hypot(tx, ty);
        if (d > 8) {
          const sp = e.state === 'CHASE' ? e.speed : e.speed * 0.45;
          const res = this.resolveCollisions(e.x + (tx / d) * sp * dt, e.y + (ty / d) * sp * dt, 15);
          e.x = res.x;
          e.y = res.y;
          e.angle = Math.atan2(ty, tx);
          e.walkPhase += dt * (e.state === 'CHASE' ? 9.5 : 4.8);
        }
      }

      if (distP < 31 && this.invulnTimer <= 0 && this.contactCooldown <= 0) {
        this.contactCooldown = 1.25;
        this.invulnTimer = 0.85;
        this.hitFlash = 0.85;
        this.cb.onDamagePlayer(e.variant === 'tank' ? 2 : 1);
      }
    }
  }

  private updatePromptTarget() {
    let best: typeof this.currentPromptTarget = null;
    let bestDist = this.currentInteriorId ? 76 : 88;

    if (this.currentInteriorId && INTERIORS[this.currentInteriorId]) {
      const def = INTERIORS[this.currentInteriorId];
      const flags = this.cb.getFlags();
      for (const it of def.interactables) {
        if (it.kind === 'pickup' && this.cb.isCollected(it.id)) continue;
        if (it.requireFlag && !flags[it.requireFlag]) continue;
        const ix = it.x * INTERIOR_PPM;
        const iy = it.z * INTERIOR_PPM;
        const d = Math.hypot(ix - this.px, iy - this.py);
        if (d < bestDist) {
          bestDist = d;
          best = { type: 'interior', def: it, label: `[E] ${it.name}`, x: ix, y: iy };
        }
      }
    } else {
      const region = REGIONS[this.currentRegionId];
      for (const npc of region.npcs) {
        const nx = (npc.tileX + 0.5) * TILE_PX;
        const ny = (npc.tileY + 0.5) * TILE_PX;
        const d = Math.hypot(nx - this.px, ny - this.py);
        if (d < bestDist) {
          bestDist = d;
          best = {
            type: 'npc',
            def: npc,
            label: `[E] گفتگو با ${npc.name} (${npc.role})`,
            x: nx,
            y: ny,
          };
        }
      }
      for (const o of region.interactables) {
        if (this.cb.isCollected(o.id) && o.kind !== 'house_door') continue;
        if (this.cb.isGateUnlocked(o.id) && o.kind !== 'gate') continue;
        const ox = (o.tileX + 0.5) * TILE_PX;
        const oy = (o.tileY + 0.5) * TILE_PX;
        const d = Math.hypot(ox - this.px, oy - this.py);
        if (d < bestDist) {
          bestDist = d;
          const prefix = o.interiorId ? 'ورود به' : 'تعامل با';
          best = { type: 'world', def: o, label: `[E] ${prefix} ${o.name}`, x: ox, y: oy };
        }
      }
    }

    this.currentPromptTarget = best;
    this.cb.onPromptChange(best ? best.label : null);
  }

  private updateMotes(dt: number) {
    for (let i = 0; i < this.motes.length; i++) {
      const m = this.motes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > 2500) m.x -= 2500;
      if (m.y < 0) m.y += 1700;
      if (m.y > 1700) m.y -= 1700;
    }
  }

  private emitSnapshotNow() {
    const region = REGIONS[this.currentRegionId];
    const yaw = screenAngleToMinimapYaw(this.aimAngle);

    if (this.currentInteriorId) {
      this.cb.onSnapshot({
        x: this.px / INTERIOR_PPM,
        z: this.py / INTERIOR_PPM,
        tileX: Math.round(this.px / INTERIOR_PPM),
        tileY: Math.round(this.py / INTERIOR_PPM),
        yaw,
        facing: angleToDirection(this.aimAngle),
        mapWidth: region.width,
        mapHeight: region.height,
        infectedPositions: [],
        npcPositions: [],
        interactableMarkers: [],
        crouching: this.crouching,
        sprinting: this.sprinting,
        flashlightOn: this.flashlightOn,
        pointerLocked: false,
      });
      return;
    }

    const tileX = this.px / TILE_PX - 0.5;
    const tileY = this.py / TILE_PX - 0.5;

    this.cb.onSnapshot({
      x: tileX * CELL_M,
      z: tileY * CELL_M,
      tileX: Math.round(tileX),
      tileY: Math.round(tileY),
      yaw,
      facing: angleToDirection(this.aimAngle),
      mapWidth: region.width,
      mapHeight: region.height,
      infectedPositions: this.infected.map((e) => ({
        x: e.x / TILE_PX - 0.5,
        y: e.y / TILE_PX - 0.5,
        alert: e.state === 'CHASE' || e.state === 'DETECT',
      })),
      npcPositions: region.npcs.map((n) => ({ x: n.tileX, y: n.tileY, name: n.name })),
      interactableMarkers: region.interactables
        .filter((o) => !this.cb.isCollected(o.id))
        .map((o) => ({ x: o.tileX, y: o.tileY, kind: o.kind })),
      crouching: this.crouching,
      sprinting: this.sprinting,
      flashlightOn: this.flashlightOn,
      pointerLocked: false,
    });
  }

  // ===========================================================================
  // RENDERING PIPELINE (Sharp Crisp 16-bit Pixel Art at 2x Integer Scale!)
  // ===========================================================================
  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.currentInteriorId && INTERIORS[this.currentInteriorId]) {
      this.renderInterior(ctx, INTERIORS[this.currentInteriorId]);
    } else {
      this.renderOutdoor(ctx, REGIONS[this.currentRegionId]);
    }

    if (this.hitFlash > 0) {
      const g = ctx.createRadialGradient(
        this.viewW / 2,
        this.viewH / 2,
        Math.min(this.viewW, this.viewH) * 0.28,
        this.viewW / 2,
        this.viewH / 2,
        Math.max(this.viewW, this.viewH) * 0.65,
      );
      g.addColorStop(0, 'rgba(220, 48, 48, 0)');
      g.addColorStop(1, `rgba(220, 48, 48, ${this.hitFlash * 0.45})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private renderOutdoor(ctx: CanvasRenderingContext2D, region: RegionData) {
    // Bright harmonious border color matching region biome
    ctx.fillStyle =
      region.id === 'residential'
        ? '#294c24'
        : region.id === 'industrial'
          ? '#3b423a'
          : '#385741';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));
    ctx.imageSmoothingEnabled = false;

    // 1. Baked crisp 32x32 pixel terrain upscaled cleanly 2x
    if (this.tileCache) {
      ctx.drawImage(
        this.tileCache,
        0,
        0,
        region.width * TILE_PX,
        region.height * TILE_PX,
      );
    }

    // Gentle animated pixel water sparkle in pond / canal
    const shimmerTick = Math.floor(this.elapsed * 3);
    ctx.fillStyle = 'rgba(220, 248, 255, 0.48)';
    if (region.id === 'residential') {
      for (let i = 0; i < 6; i++) {
        const rx = 2 * TILE_PX + 14 + ((i * 41 + shimmerTick * 12) % (4 * TILE_PX - 28));
        const ry = 22 * TILE_PX + 16 + ((i * 29) % (2 * TILE_PX - 30));
        ctx.fillRect(rx, ry, 10, 2);
      }
    } else if (region.id === 'industrial') {
      for (let i = 0; i < 16; i++) {
        const rx = 15 * TILE_PX + 10 + ((i * 27) % (2 * TILE_PX - 24));
        const ry = TILE_PX + ((i * 97 + shimmerTick * 14) % (24 * TILE_PX - 16));
        ctx.fillRect(rx, ry, 10, 2);
      }
    }

    // 2. Ground-level interactables & active decoy ripple
    const helperUsed = this.cb.getHelperSupportUsed();
    const flags = this.cb.getFlags();

    region.interactables.forEach((o) => {
      if (this.cb.isCollected(o.id) && o.kind !== 'house_door') return;
      if (o.kind === 'house_door' || o.kind === 'pickup' || o.kind === 'dossier') {
        this.drawWorldInteractable(ctx, o, flags);
      }
    });

    if (this.activeDecoy) {
      const r1 = 18 + ((this.elapsed * 110) % 130);
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * (1 - r1 / 150)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(this.activeDecoy.x, this.activeDecoy.y, r1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = OUTLINE;
      ctx.fillRect(this.activeDecoy.x - 9, this.activeDecoy.y - 9, 18, 18);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(this.activeDecoy.x - 7, this.activeDecoy.y - 7, 14, 14);
      ctx.fillStyle = '#fff5c2';
      ctx.fillRect(this.activeDecoy.x - 4, this.activeDecoy.y - 4, 4, 4);
    }

    // 3. Y-sorted 3/4 scene queue (buildings, props, braziers, solid interactables, NPCs, infected, player)
    type DrawItem = { sortY: number; draw: () => void };
    const queue: DrawItem[] = [];

    region.buildings.forEach((b) => {
      queue.push({
        sortY: (b.tileY + b.heightTiles) * TILE_PX - 4,
        draw: () => this.drawBuilding(ctx, b),
      });
    });

    region.props.forEach((p) => {
      queue.push({
        sortY: (p.tileY + (p.heightTiles ?? 1)) * TILE_PX,
        draw: () => this.drawProp(ctx, p),
      });
    });

    region.interactables.forEach((o) => {
      if (this.cb.isCollected(o.id) && o.kind !== 'house_door') return;
      if (o.kind === 'house_door' || o.kind === 'pickup' || o.kind === 'dossier') return;
      queue.push({
        sortY: (o.tileY + 1) * TILE_PX - 4,
        draw: () => this.drawWorldInteractable(ctx, o, flags),
      });
    });

    this.braziers.forEach((br) => {
      queue.push({
        sortY: br.y + 8,
        draw: () => this.drawBrazier(ctx, br.x, br.y),
      });
    });

    region.npcs.forEach((npc) => {
      const nx = (npc.tileX + 0.5) * TILE_PX;
      const ny = (npc.tileY + 0.5) * TILE_PX;
      queue.push({
        sortY: ny + 12,
        draw: () => this.drawNPC(ctx, npc, nx, ny, !helperUsed[npc.id]),
      });
    });

    this.infected.forEach((inf) => {
      queue.push({
        sortY: inf.y + 12,
        draw: () => this.drawInfected(ctx, inf),
      });
    });

    queue.push({
      sortY: this.py + 12,
      draw: () => this.drawPlayer(ctx, this.px, this.py),
    });

    queue.sort((a, b) => a.sortY - b.sortY);
    for (let i = 0; i < queue.length; i++) queue[i].draw();

    // 4. Rising pixel smoke puffs from chimneys & smokestacks
    this.drawChimneySmoke(ctx);

    // 5. Warm sunlight pollen motes
    this.motes.forEach((m) => {
      if (m.x < this.camX - 10 || m.x > this.camX + this.viewW + 10) return;
      if (m.y < this.camY - 10 || m.y > this.camY + this.viewH + 10) return;
      ctx.fillStyle =
        region.id === 'residential'
          ? `rgba(255, 248, 204, ${m.alpha})`
          : region.id === 'industrial'
            ? `rgba(235, 224, 204, ${m.alpha * 0.7})`
            : `rgba(220, 248, 255, ${m.alpha * 0.75})`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), Math.round(m.r * 1.5), Math.round(m.r * 1.5));
    });

    // 6. Warm amber light pools from lanterns & braziers + optional flashlight cone
    this.drawWarmLightPools(ctx, region);
    this.drawFlashlightCone(ctx);

    // 7. Crisp floating interaction badge right above active target
    if (this.currentPromptTarget && this.cb.isPlaying() && !this.cb.isGameplayBlocked()) {
      this.drawPromptBadge(
        ctx,
        this.currentPromptTarget.x,
        this.currentPromptTarget.y - 54,
        this.currentPromptTarget.label,
      );
    }

    ctx.restore();

    // Light warm golden sunlight tint on residential village (Image 1 mood!)
    if (region.id === 'residential') {
      const g = ctx.createLinearGradient(0, 0, this.viewW, this.viewH);
      g.addColorStop(0, 'rgba(255, 232, 160, 0.08)');
      g.addColorStop(1, 'rgba(130, 175, 65, 0.03)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    } else if (region.id === 'industrial') {
      ctx.fillStyle = 'rgba(180, 150, 110, 0.05)';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private renderInterior(ctx: CanvasRenderingContext2D, def: InteriorDef) {
    ctx.fillStyle = '#241b16';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));
    ctx.imageSmoothingEnabled = false;

    const wPx = def.width * INTERIOR_PPM;
    const hPx = def.depth * INTERIOR_PPM;
    const left = -wPx / 2;
    const top = -hPx / 2;

    // House drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(left + 12, top + 14, wPx, hPx);

    // Crisp pixel-art hardwood / tile floor (2x scaled native 32x32 planks!)
    const floorTile = this.atlas.getFloorTheme(def.floorTheme);
    for (let y = top; y < top + hPx; y += 64) {
      for (let x = left; x < left + wPx; x += 64) {
        ctx.drawImage(
          floorTile,
          Math.round(x),
          Math.round(y),
          Math.min(64, left + wPx - x),
          Math.min(64, top + hPx - y),
        );
      }
    }

    // Room labels painted gently
    ctx.font = '700 12px Vazirmatn, sans-serif';
    ctx.textAlign = 'center';
    def.rooms.forEach((r) => {
      const rx = r.x * INTERIOR_PPM;
      const ry = r.z * INTERIOR_PPM;
      ctx.fillStyle = 'rgba(42, 30, 20, 0.42)';
      ctx.fillText(r.label, rx, ry - (r.d * INTERIOR_PPM) / 2 + 22);
    });

    // Ornate pixel-art Persian rugs
    const rugCanvas = this.atlas.getPersianRug();
    def.props.forEach((p) => {
      if (p.kind !== 'rug') return;
      ctx.drawImage(
        rugCanvas,
        Math.round(p.x * INTERIOR_PPM - rugCanvas.width),
        Math.round(p.z * INTERIOR_PPM - rugCanvas.height),
        rugCanvas.width * 2,
        rugCanvas.height * 2,
      );
    });

    // Crisp pixel furniture
    def.props.forEach((p) => {
      if (p.kind === 'rug') return;
      const spr = this.atlas.getInteriorFurniture(p.kind);
      const sw = spr.width * 2;
      const sh = spr.height * 2;
      ctx.save();
      ctx.translate(Math.round(p.x * INTERIOR_PPM), Math.round(p.z * INTERIOR_PPM));
      ctx.rotate(p.rotY ?? 0);
      ctx.fillStyle = 'rgba(30,20,12,0.28)';
      ctx.fillRect(-sw / 2 + 4, -sh / 2 + 6, sw, sh);
      ctx.drawImage(spr, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();
    });

    // Outer & partition timber-framed walls
    const wt = 18;
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(left - wt - 2, top - wt - 2, wPx + wt * 2 + 4, wt + 2);
    ctx.fillRect(left - wt - 2, top + hPx, wPx + wt * 2 + 4, wt + 2);
    ctx.fillRect(left - wt - 2, top, wt + 2, hPx);
    ctx.fillRect(left + wPx, top, wt + 2, hPx);
    ctx.fillStyle = '#6b472b';
    ctx.fillRect(left - wt, top - wt, wPx + wt * 2, wt);
    ctx.fillRect(left - wt, top + hPx, wPx + wt * 2, wt);
    ctx.fillRect(left - wt, top, wt, hPx);
    ctx.fillRect(left + wPx, top, wt, hPx);
    ctx.strokeStyle = '#d6c4aa';
    ctx.lineWidth = 3;
    ctx.strokeRect(left, top, wPx, hPx);

    def.walls.forEach((w) => {
      const cx = w.x * INTERIOR_PPM;
      const cy = w.z * INTERIOR_PPM;
      const pw = Math.max(14, w.w * INTERIOR_PPM);
      const pd = Math.max(14, w.d * INTERIOR_PPM);
      ctx.fillStyle = 'rgba(30,20,12,0.26)';
      ctx.fillRect(cx - pw / 2 + 4, cy - pd / 2 + 6, pw, pd);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(cx - pw / 2 - 2, cy - pd / 2 - 2, pw + 4, pd + 4);
      ctx.fillStyle = '#7c5536';
      ctx.fillRect(cx - pw / 2, cy - pd / 2, pw, pd);
      ctx.fillStyle = '#d9c8b0';
      ctx.fillRect(cx - pw / 2 + 2, cy - pd / 2 + 2, pw - 4, Math.max(4, pd - 8));
    });

    // Locked / unlocked interior doors
    const flags = this.cb.getFlags();
    def.doors.forEach((d) => {
      const unlocked = d.lockedByFlag ? Boolean(flags[d.lockedByFlag]) : true;
      const cx = d.x * INTERIOR_PPM;
      const cy = d.z * INTERIOR_PPM;
      const dw = Math.max(24, d.w * INTERIOR_PPM);
      const dd = Math.max(14, d.d * INTERIOR_PPM);
      if (unlocked) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
        ctx.fillRect(cx - dw / 2, cy - dd / 2, dw, dd);
        return;
      }
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(cx - dw / 2 - 2, cy - dd / 2 - 2, dw + 4, dd + 4);
      ctx.fillStyle = '#855029';
      ctx.fillRect(cx - dw / 2, cy - dd / 2, dw, dd);
      ctx.fillStyle = '#f5b842';
      ctx.fillRect(cx - 5, cy - 5, 10, 10);
    });

    // Warm exit doorway mat
    const exY = top + hPx - 12;
    ctx.fillStyle = 'rgba(74, 222, 128, 0.34)';
    ctx.fillRect(-46, exY - 12, 92, 24);
    ctx.fillStyle = '#2d8a4b';
    ctx.fillRect(-38, top + hPx - 4, 76, 12);

    // Interior interactable beacons
    def.interactables.forEach((it) => {
      if (it.kind === 'pickup' && this.cb.isCollected(it.id)) return;
      if (it.requireFlag && !flags[it.requireFlag]) return;
      const ix = it.x * INTERIOR_PPM;
      const iy = it.z * INTERIOR_PPM;
      const bob = Math.round(Math.sin(this.elapsed * 3.4 + ix * 0.02) * 3);
      const color =
        it.kind === 'exit'
          ? '#4ade80'
          : it.kind === 'puzzle'
            ? '#38bdf8'
            : it.kind === 'pickup'
              ? '#fbbf24'
              : it.kind === 'radio_clue'
                ? '#4ade80'
                : '#fef08a';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ix, iy, 15 + bob * 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(ix - 7, iy + bob - 7, 14, 14);
      ctx.fillStyle = color;
      ctx.fillRect(ix - 5, iy + bob - 5, 10, 10);
    });

    // Player (3/4 RPG sprite!)
    this.drawPlayer(ctx, this.px, this.py);

    // Warm amber ceiling lamp pools
    def.lights.forEach((l) => {
      const lx = l.x * INTERIOR_PPM;
      const ly = l.z * INTERIOR_PPM;
      const r = 220;
      const g = ctx.createRadialGradient(lx, ly, 8, lx, ly, r);
      const col = l.color === 0x9ec5e6 || l.color === 0x8cc2e0 ? '150, 215, 245' : '255, 224, 148';
      g.addColorStop(0, `rgba(${col}, 0.22)`);
      g.addColorStop(1, `rgba(${col}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    });

    this.drawFlashlightCone(ctx);

    if (this.currentPromptTarget && this.cb.isPlaying() && !this.cb.isGameplayBlocked()) {
      this.drawPromptBadge(
        ctx,
        this.currentPromptTarget.x,
        this.currentPromptTarget.y - 46,
        this.currentPromptTarget.label,
      );
    }

    ctx.restore();
  }

  // ===========================================================================
  // DRAW ENTITIES (pixel-crisp 2x scale!)
  // ===========================================================================
  private drawBuilding(ctx: CanvasRenderingContext2D, b: RegionData['buildings'][number]) {
    const x = b.tileX * TILE_PX;
    const y = b.tileY * TILE_PX;
    const w = b.widthTiles * TILE_PX;
    const h = b.heightTiles * TILE_PX;

    // Ground contact shadow right/bottom
    ctx.fillStyle = 'rgba(30, 38, 18, 0.26)';
    ctx.fillRect(x + 12, y + 18, w, h - 6);

    const spr = this.atlas.getBuilding(
      b.spriteKey,
      b.widthTiles,
      b.heightTiles,
      Boolean(b.enterableInteriorId),
    );
    ctx.drawImage(spr, x, y, spr.width * PX_SCALE, spr.height * PX_SCALE);

    // Subtle warm lantern shimmer by enterable doorways
    if (b.enterableInteriorId) {
      const lx = x + w / 2 + 34;
      const ly = y + h - 32;
      const pulse = 0.72 + Math.sin(this.elapsed * 3.2) * 0.2;
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 42);
      lg.addColorStop(0, `rgba(255, 214, 102, ${pulse * 0.55})`);
      lg.addColorStop(1, 'rgba(255, 214, 102, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawProp(ctx: CanvasRenderingContext2D, p: RegionData['props'][number]) {
    const w = (p.widthTiles ?? 1) * TILE_PX;
    const h = (p.heightTiles ?? 1) * TILE_PX;
    const cx = p.tileX * TILE_PX + w / 2;
    const bottomY = (p.tileY + (p.heightTiles ?? 1)) * TILE_PX;

    const spr = this.atlas.getProp(p.spriteKey, p.widthTiles ?? 1, p.heightTiles ?? 1);
    const dw = spr.width * PX_SCALE;
    const dh = spr.height * PX_SCALE;

    if (p.spriteKey === 'tree_oak' || p.spriteKey === 'tree_cypress') {
      const sway = Math.round(Math.sin(this.elapsed * 1.5 + p.tileX * 1.7 + p.tileY) * 1.5);
      // Soft ground shadow oval
      ctx.fillStyle = 'rgba(28, 46, 18, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + 6, bottomY - 12, p.spriteKey === 'tree_oak' ? 38 : 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(spr, Math.round(cx - dw / 2 + sway), Math.round(bottomY - dh), dw, dh);
      return;
    }

    if (p.spriteKey === 'fence_v_wood' || p.spriteKey === 'fence_h_wood' || p.spriteKey === 'fence_v_metal') {
      ctx.drawImage(spr, Math.round(p.tileX * TILE_PX), Math.round(p.tileY * TILE_PX), dw, dh);
      return;
    }

    if (p.spriteKey.startsWith('container_') || p.spriteKey === 'storage_tank') {
      ctx.fillStyle = 'rgba(26, 30, 22, 0.28)';
      ctx.fillRect(p.tileX * TILE_PX + 10, p.tileY * TILE_PX + 12, w - 8, h - 8);
      ctx.drawImage(spr, Math.round(cx - dw / 2), Math.round(bottomY - dh), dw, dh);
      return;
    }

    if (
      p.spriteKey === 'car_red' ||
      p.spriteKey === 'car_blue' ||
      p.spriteKey === 'truck_broken' ||
      p.spriteKey === 'ambulance'
    ) {
      ctx.fillStyle = 'rgba(26, 30, 22, 0.28)';
      ctx.fillRect(cx - dw / 2 + 6, bottomY - dh + 10, dw - 4, dh - 6);
      ctx.drawImage(spr, Math.round(cx - dw / 2), Math.round(bottomY - dh - 4), dw, dh);
      return;
    }

    if (p.spriteKey === 'lantern' || p.spriteKey === 'lamp_post') {
      ctx.drawImage(spr, Math.round(cx - dw / 2), Math.round(bottomY - dh + 8), dw, dh);
      return;
    }

    // Default anchored prop (barrel, crate, bench, bush, lab_pod, med furniture, pipes)
    ctx.drawImage(spr, Math.round(cx - dw / 2), Math.round(bottomY - dh - 4), dw, dh);
  }

  private drawBrazier(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const spr = this.atlas.getDecal('brazier');
    const dw = spr.width * PX_SCALE;
    const dh = spr.height * PX_SCALE;
    ctx.drawImage(spr, Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh);

    // Crisp animated pixel campfire flame
    const f = Math.floor(this.elapsed * 9 + x) % 3;
    const fy = y - 8;
    ctx.fillStyle = '#e85d24';
    ctx.fillRect(Math.round(x - 6), Math.round(fy - 4 - f * 2), 12, 10 + f * 2);
    ctx.fillStyle = '#f7a631';
    ctx.fillRect(Math.round(x - 4), Math.round(fy - 2 - (2 - f) * 2), 8, 8);
    ctx.fillStyle = '#fff5b0';
    ctx.fillRect(Math.round(x - 2), Math.round(fy), 4, 4);
  }

  private drawChimneySmoke(ctx: CanvasRenderingContext2D) {
    this.smokeOrigins.forEach((s) => {
      for (let i = 0; i < 3; i++) {
        const life = ((this.elapsed * 0.45 + s.phase + i * 0.33) % 1);
        const sx = s.x + life * 24 * s.scale + Math.sin(this.elapsed * 2 + i) * 3;
        const sy = s.y - life * 34 * s.scale;
        const sz = Math.round((8 + life * 12) * s.scale);
        ctx.fillStyle = `rgba(248, 244, 232, ${(1 - life) * 0.48})`;
        ctx.fillRect(Math.round(sx - sz / 2), Math.round(sy - sz / 2), sz, sz);
      }
    });
  }

  private drawWorldInteractable(
    ctx: CanvasRenderingContext2D,
    o: InteractableDef,
    flags: Record<string, boolean>,
  ) {
    const cx = (o.tileX + 0.5) * TILE_PX;
    const cy = (o.tileY + 0.5) * TILE_PX;
    const unlocked = this.cb.isGateUnlocked(o.id);
    const pulse = 0.72 + Math.sin(this.elapsed * 3.5) * 0.28;

    if (o.kind === 'well') {
      const spr = this.atlas.getWell();
      ctx.drawImage(
        spr,
        Math.round(cx - spr.width),
        Math.round(cy + 26 - spr.height * 2),
        spr.width * 2,
        spr.height * 2,
      );
      return;
    }

    if (o.kind === 'house_door') {
      ctx.strokeStyle = `rgba(247, 194, 70, ${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 16 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(cx - 5, cy - 1, 10, 10);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cx - 3, cy + 1, 6, 6);
      return;
    }

    if (o.kind === 'gate' || o.kind === 'door') {
      const fill = unlocked
        ? 'rgba(74, 222, 128, 0.35)'
        : o.spriteKey?.includes('electronic')
          ? '#0284c7'
          : '#7a4f2d';
      if (o.kind === 'gate') {
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(cx - 12, cy - 32, 24, 64);
        ctx.fillStyle = fill;
        ctx.fillRect(cx - 10, cy - 30, 20, 60);
        ctx.fillStyle = unlocked ? '#4ade80' : '#f5b842';
        ctx.fillRect(cx - 10, cy - 6, 20, 12);
      } else {
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(cx - 30, cy - 12, 60, 24);
        ctx.fillStyle = fill;
        ctx.fillRect(cx - 28, cy - 10, 56, 20);
        ctx.fillStyle = unlocked ? '#4ade80' : '#f5b842';
        ctx.fillRect(cx - 6, cy - 10, 12, 20);
      }
      return;
    }

    if (o.kind === 'generator') {
      const on = Boolean(flags.generator_powered);
      ctx.fillStyle = OUTLINE; ctx.fillRect(cx - 26, cy - 22, 52, 44);
      ctx.fillStyle = on ? '#2d6a4f' : '#586168'; ctx.fillRect(cx - 24, cy - 20, 48, 40);
      ctx.fillStyle = '#8b959c'; ctx.fillRect(cx - 22, cy - 18, 44, 6);
      ctx.fillStyle = on ? '#4ade80' : '#ef4444'; ctx.fillRect(cx - 8, cy - 6, 16, 12);
      return;
    }

    if (o.kind === 'panel' || o.kind === 'terminal') {
      ctx.fillStyle = OUTLINE; ctx.fillRect(cx - 24, cy - 20, 48, 40);
      ctx.fillStyle = o.isFinalTerminal ? '#0e7490' : '#3a4a59'; ctx.fillRect(cx - 22, cy - 18, 44, 36);
      ctx.fillStyle = o.isFinalTerminal ? '#7cf0ff' : '#38bdf8'; ctx.fillRect(cx - 14, cy - 10, 28, 16);
      return;
    }

    if (o.kind === 'chest' || o.kind === 'crate' || o.kind === 'cabinet') {
      const spr = this.atlas.getChest(true);
      ctx.drawImage(
        spr,
        Math.round(cx - spr.width),
        Math.round(cy + 14 - spr.height * 2),
        spr.width * 2,
        spr.height * 2,
      );
      return;
    }

    if (o.kind === 'sign') {
      ctx.fillStyle = OUTLINE; ctx.fillRect(cx - 6, cy - 4, 12, 26);
      ctx.fillStyle = '#6e482a'; ctx.fillRect(cx - 4, cy - 2, 8, 22);
      ctx.fillStyle = OUTLINE; ctx.fillRect(cx - 22, cy - 22, 44, 24);
      ctx.fillStyle = '#d1aa71'; ctx.fillRect(cx - 20, cy - 20, 40, 20);
      ctx.fillStyle = '#5c3c22'; ctx.fillRect(cx - 14, cy - 13, 28, 4);
      ctx.fillRect(cx - 10, cy - 6, 20, 4);
      return;
    }

    // Floating crisp pickups & dossiers
    const bob = Math.round(Math.sin(this.elapsed * 3.8 + o.tileX) * 4);
    const col = o.kind === 'dossier' ? '#38bdf8' : '#fbbf24';
    ctx.fillStyle = 'rgba(28, 38, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(cx - 10, cy + bob - 10, 20, 20);
    ctx.fillStyle = col;
    ctx.fillRect(cx - 8, cy + bob - 8, 16, 16);
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(cx - 5, cy + bob - 5, 5, 5);
  }

  private drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const dir = angleToDirection(this.aimAngle);
    const frame: 0 | 1 | 2 = !this.isMoving
      ? 0
      : Math.floor(this.movePhase) % 2 === 0
        ? 1
        : 2;

    if (this.crouching) {
      ctx.strokeStyle = 'rgba(134, 239, 172, 0.72)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 10, 24, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Ground oval contact shadow
    ctx.fillStyle = 'rgba(24, 34, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const spr = this.chars.getSprite('player', dir, frame, false, this.crouching);
    const dw = spr.width * PX_SCALE;
    const dh = spr.height * PX_SCALE;
    ctx.drawImage(spr, Math.round(x - dw / 2), Math.round(y + 14 - dh), dw, dh);

    if (this.flashlightOn) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(x + Math.cos(this.aimAngle) * 18 - 3), Math.round(y - 12 + Math.sin(this.aimAngle) * 10), 6, 6);
    }
  }

  private drawNPC(
    ctx: CanvasRenderingContext2D,
    npc: NPCDef,
    x: number,
    y: number,
    hasSupportAvailable: boolean,
  ) {
    // Ground oval contact shadow
    ctx.fillStyle = 'rgba(24, 34, 18, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const spr = this.chars.getSprite(npc.id, npc.facing, 0, false, false);
    const dw = spr.width * PX_SCALE;
    const dh = spr.height * PX_SCALE;
    ctx.drawImage(spr, Math.round(x - dw / 2), Math.round(y + 14 - dh), dw, dh);

    // Crisp warm nameplate matching village palette
    ctx.font = '700 11px Vazirmatn, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(npc.name).width + 14;
    const ny = y - 54;
    ctx.fillStyle = 'rgba(32, 26, 20, 0.88)';
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, ny - 13, tw, 18, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 196, 90, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fce8a6';
    ctx.fillText(npc.name, x, ny);

    // One-time helper support available emerald beacon
    if (hasSupportAvailable) {
      const bob = Math.round(Math.sin(this.elapsed * 4) * 2);
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(x + tw / 2 - 2, ny - 9 + bob, 9, 9);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(x + tw / 2, ny - 7 + bob, 5, 5);
    }
  }

  private drawInfected(ctx: CanvasRenderingContext2D, e: Infected2D) {
    const dir = angleToDirection(e.angle);
    const isMovingInf = e.state !== 'IDLE' && e.state !== 'DETECT';
    const frame: 0 | 1 | 2 = !isMovingInf
      ? 0
      : Math.floor(e.walkPhase) % 2 === 0
        ? 1
        : 2;
    const isAlert = e.state === 'CHASE' || e.state === 'DETECT';

    ctx.fillStyle = 'rgba(24, 34, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 12, e.variant === 'tank' ? 22 : 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const spr = this.chars.getSprite(`inf_${e.variant}`, dir, frame, isAlert, false);
    const dw = spr.width * PX_SCALE;
    const dh = spr.height * PX_SCALE;
    ctx.drawImage(spr, Math.round(e.x - dw / 2), Math.round(e.y + 14 - dh), dw, dh);

    if (isAlert) {
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(Math.round(e.x - 4), Math.round(e.y - 62), 8, 16);
      ctx.fillStyle = '#ff4d4d';
      ctx.fillRect(Math.round(e.x - 2), Math.round(e.y - 60), 4, 8);
      ctx.fillRect(Math.round(e.x - 2), Math.round(e.y - 50), 4, 3);
    }
  }

  private drawWarmLightPools(ctx: CanvasRenderingContext2D, region: RegionData) {
    const flicker = 0.92 + Math.sin(this.elapsed * 9) * 0.08;
    region.props.forEach((p) => {
      if (p.spriteKey !== 'lantern' && p.spriteKey !== 'lamp_post') return;
      const lx = (p.tileX + 0.5) * TILE_PX + 10;
      const ly = (p.tileY + 0.5) * TILE_PX - 12;
      const r = region.id === 'industrial' ? 128 : 96;
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, r);
      g.addColorStop(0, `rgba(255, 224, 125, ${0.22 * flicker})`);
      g.addColorStop(1, 'rgba(255, 224, 125, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    });

    this.braziers.forEach((br) => {
      const r = 104;
      const g = ctx.createRadialGradient(br.x, br.y, 4, br.x, br.y, r);
      g.addColorStop(0, `rgba(255, 190, 82, ${0.28 * flicker})`);
      g.addColorStop(1, 'rgba(255, 190, 82, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(br.x, br.y, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  private drawFlashlightCone(ctx: CanvasRenderingContext2D) {
    if (!this.flashlightOn) return;
    ctx.save();
    ctx.translate(this.px, this.py - 8);
    ctx.rotate(this.aimAngle);
    const len = 340;
    const g = ctx.createRadialGradient(12, 0, 8, 12, 0, len);
    g.addColorStop(0, 'rgba(255, 246, 200, 0.36)');
    g.addColorStop(0.55, 'rgba(255, 238, 175, 0.14)');
    g.addColorStop(1, 'rgba(255, 238, 175, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.arc(8, 0, len, -0.38, 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawPromptBadge(ctx: CanvasRenderingContext2D, x: number, y: number, label: string) {
    ctx.font = '700 12px Vazirmatn, sans-serif';
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(28, 22, 18, 0.94)';
    ctx.beginPath();
    ctx.roundRect(x - tw / 2, y - 14, tw, 26, 7);
    ctx.fill();
    ctx.strokeStyle = '#f2c45a';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, x, y + 3);
  }

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.canvas.removeEventListener('mousemove', this.boundMouseMove);
    this.canvas.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('blur', this.boundBlur);
    if (this.canvas.parentNode === this.container) {
      this.container.removeChild(this.canvas);
    }
  }
}
