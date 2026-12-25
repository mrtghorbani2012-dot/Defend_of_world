import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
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
import { INTERIORS, InteriorDef, InteriorInteractable } from './data/interiors';
import { TextureLibrary } from './TextureLibrary';
import { ModelFactory } from './ModelFactory';

interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  id?: string;
}

interface InfectedEntity3D {
  id: string;
  variant: 'normal' | 'fast' | 'tank' | 'special';
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  eyeMat: THREE.MeshStandardMaterial;
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  patrolRadiusM: number;
  targetX: number;
  targetZ: number;
  state: AIState;
  stateTimer: number;
  speed: number;
  detectRange: number;
  walkPhase: number;
}

interface WorldInteractable3D {
  def: InteractableDef;
  x: number;
  z: number;
  mesh?: THREE.Object3D;
}

interface InteriorInteractable3D {
  def: InteriorInteractable;
  mesh?: THREE.Object3D;
  beacon?: THREE.Mesh;
}

export interface EngineCallbacks {
  isGameplayBlocked: () => boolean;
  isPlaying: () => boolean;
  isCollected: (id: string) => boolean;
  isGateUnlocked: (id: string) => boolean;
  getFlags: () => Record<string, boolean>;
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

const CELL = GAME_CONFIG.WORLD_CELL_METERS;
const PLAYER_RADIUS = 0.42;
const STAND_EYE_HEIGHT = 1.65;
const CROUCH_EYE_HEIGHT = 1.05;

function yawToDirection(yaw: number): Direction {
  const n = ((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (n < Math.PI * 0.25 || n >= Math.PI * 1.75) return 'up';
  if (n < Math.PI * 0.75) return 'left';
  if (n < Math.PI * 1.25) return 'down';
  return 'right';
}

function directionToYaw(dir: Direction): number {
  switch (dir) {
    case 'up':
      return 0;
    case 'left':
      return Math.PI / 2;
    case 'down':
      return Math.PI;
    case 'right':
      return -Math.PI / 2;
  }
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

export class FirstPersonEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private texLib: TextureLibrary;
  private factory: ModelFactory;
  private worldGroup = new THREE.Group();
  private dustPoints: THREE.Points | null = null;
  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private isSoftwareGl = false;
  private envRT: THREE.WebGLRenderTarget | null = null;

  // Scene state
  private currentRegionId: RegionId = 'residential';
  private currentInteriorId: string | null = null;
  private colliders: ColliderBox[] = [];
  private worldInteractables: WorldInteractable3D[] = [];
  private interiorInteractables: InteriorInteractable3D[] = [];
  private npcs: Array<{ def: NPCDef; x: number; z: number; group: THREE.Group }> = [];
  private infected: InfectedEntity3D[] = [];
  private activeDecoy: { x: number; z: number; ttl: number; mesh: THREE.Group } | null = null;
  private rotatingMeshes: THREE.Object3D[] = [];

  // Player state
  private px = 3 * CELL;
  private pz = 12 * CELL;
  private yaw = -Math.PI / 2;
  private pitch = 0;
  private currentEyeHeight = STAND_EYE_HEIGHT;
  private bobPhase = 0;
  private flashlightOn = false;
  private crouching = false;
  private sprinting = false;
  private mouseSensitivity = 1.0;
  private invulnTimer = 0;
  private contactCooldown = 0;
  private pointerLocked = false;
  private draggingLook = false;
  private lastDragX = 0;
  private lastDragY = 0;

  // Input
  private keys = new Set<string>();
  private rafId: number | null = null;
  private afterDrawTimer: number | null = null;
  private lastFrameTime = 0;
  private snapshotAccum = 0;
  private disposed = false;
  private transitionBusy = false;

  // Reusable math vectors (zero allocations in hot loop)
  private tmpForward = new THREE.Vector3();
  private tmpRight = new THREE.Vector3();
  private tmpUp = new THREE.Vector3(0, 1, 0);
  private tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');

  // Target prompt cache
  private currentPromptTarget:
    | { type: 'npc'; def: NPCDef; label: string }
    | { type: 'world'; def: InteractableDef; label: string }
    | { type: 'interior'; def: InteriorInteractable; label: string }
    | null = null;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundResize: () => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: () => void;
  private boundPointerLockChange: () => void;
  private boundBlur: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.cb = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc8dcf0);
    this.scene.fog = new THREE.FogExp2(0xd8e2ea, 0.011);

    // Environment reflections via RoomEnvironment PMREM on all devices
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(70, w / h, 0.1, 220);

    // Flashlight attached cleanly to camera
    this.flashlight = new THREE.SpotLight(0xfff1d0, 0, 26, Math.PI / 5.2, 0.42, 1.3);
    this.flashlight.position.set(0.18, -0.14, 0.0);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.05, -6);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;
    this.scene.add(this.camera);

    this.scene.add(this.worldGroup);
    this.texLib = new TextureLibrary(this.renderer);
    this.factory = new ModelFactory(this.texLib);

    // Event bindings
    this.boundKeyDown = (e) => this.handleKeyDown(e);
    this.boundKeyUp = (e) => this.handleKeyUp(e);
    this.boundResize = () => this.handleResize();
    this.boundMouseMove = (e) => this.handleMouseMove(e);
    this.boundMouseDown = (e) => this.handleMouseDown(e);
    this.boundMouseUp = () => {
      this.draggingLook = false;
    };
    this.boundPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
      this.emitSnapshotNow();
    };
    this.boundBlur = () => {
      this.keys.clear();
      this.draggingLook = false;
    };

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    document.addEventListener('pointerlockchange', this.boundPointerLockChange);
    window.addEventListener('blur', this.boundBlur);

    // Build initial scenic residential backdrop for the title screen
    this.buildRegionScene('residential', REGIONS.residential.spawnTile.x, REGIONS.residential.spawnTile.y);
    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
  }

  public setMouseSensitivity(sens: number) {
    this.mouseSensitivity = Math.max(0.4, Math.min(2.2, sens));
  }

  public setFlashlight(on: boolean) {
    this.flashlightOn = on;
    this.flashlight.intensity = on ? 22 : 0;
    this.cb.onToggleFlashlight(on);
    this.emitSnapshotNow();
  }

  public toggleFlashlight() {
    this.setFlashlight(!this.flashlightOn);
  }

  public clearInputs() {
    this.keys.clear();
    this.draggingLook = false;
    this.crouching = false;
    this.sprinting = false;
  }

  public releasePointerLock() {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // ignore sandbox errors
      }
    }
    this.pointerLocked = false;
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
      this.buildRegionScene(regionId, spawnTileX, spawnTileY, explicitWorldPos);
      this.emitSnapshotNow();
    };
    if (fade) {
      this.runFadeTransition(run);
    } else {
      run();
    }
  }

  public loadInterior(interiorId: string, fade = true, explicitPos?: { x: number; z: number; yaw: number }) {
    if (!INTERIORS[interiorId]) return;
    const run = () => {
      this.currentInteriorId = interiorId;
      this.cb.onDiscoverHouse(interiorId);
      this.buildInteriorScene(INTERIORS[interiorId], explicitPos);
      this.emitSnapshotNow();
    };
    if (fade) {
      this.runFadeTransition(run);
    } else {
      run();
    }
  }

  private runFadeTransition(fn: () => void) {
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
      }, 120);
    }, 200);
  }

  public refreshCurrentScene() {
    if (this.currentInteriorId) {
      const def = INTERIORS[this.currentInteriorId];
      if (def) {
        this.buildInteriorScene(def, { x: this.px, z: this.pz, yaw: this.yaw });
      }
    } else {
      this.buildRegionScene(this.currentRegionId, this.px / CELL, this.pz / CELL, {
        x: this.px,
        z: this.pz,
        yaw: this.yaw,
      });
    }
    this.emitSnapshotNow();
  }

  public setPlayerWorldPos(x: number, z: number, yaw?: number) {
    this.px = x;
    this.pz = z;
    if (typeof yaw === 'number') this.yaw = yaw;
    this.pitch = 0;
    this.invulnTimer = 3.5;
    this.syncCamera();
    this.emitSnapshotNow();
  }

  public getPlayerWorldState() {
    return {
      x: this.px,
      z: this.pz,
      yaw: this.yaw,
      tileX: Math.round(this.px / CELL),
      tileY: Math.round(this.pz / CELL),
      facing: yawToDirection(this.yaw),
      interiorId: this.currentInteriorId,
      regionId: this.currentRegionId,
    };
  }

  public deployDecoy() {
    if (this.activeDecoy) {
      this.worldGroup.remove(this.activeDecoy.mesh);
      this.activeDecoy = null;
    }
    const mesh = new THREE.Group();
    const bell = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.28, 12),
      new THREE.MeshStandardMaterial({
        color: 0xf4c44e,
        metalness: 0.8,
        roughness: 0.25,
        emissive: 0xd99b26,
        emissiveIntensity: 0.5,
      }),
    );
    bell.position.y = 0.2;
    mesh.add(bell);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.65, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    mesh.add(ring);

    const forwardX = -Math.sin(this.yaw);
    const forwardZ = -Math.cos(this.yaw);
    const dx = this.px + forwardX * 4.0;
    const dz = this.pz + forwardZ * 4.0;
    mesh.position.set(dx, 0, dz);
    this.worldGroup.add(mesh);
    this.activeDecoy = { x: dx, z: dz, ttl: GAME_CONFIG.DECOY_DURATION_MS / 1000, mesh };
  }

  private clearWorldGroup() {
    this.colliders = [];
    this.worldInteractables = [];
    this.interiorInteractables = [];
    this.npcs = [];
    this.infected = [];
    this.rotatingMeshes = [];
    this.activeDecoy = null;
    this.dustPoints = null;

    // Remove lights added directly inside worldGroup and dispose meshes
    this.worldGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        m.geometry?.dispose();
        if (Array.isArray(m.material)) {
          m.material.forEach((mat) => mat.dispose());
        } else if (m.material) {
          m.material.dispose();
        }
      }
    });
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
  }

  private addBoxCollider(cx: number, cz: number, w: number, d: number, id?: string) {
    this.colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      id,
    });
  }

  private addDustParticles(widthM: number, depthM: number, colorHex: number, count = 220) {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = Math.random() * widthM;
      positions[i * 3 + 1] = 0.6 + Math.random() * 5.2;
      positions[i * 3 + 2] = Math.random() * depthM;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: colorHex,
      size: 0.085,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.worldGroup.add(this.dustPoints);
  }

  // ===========================================================================
  // BUILD OUTDOOR 3D REGIONS
  // ===========================================================================
  private buildRegionScene(
    regionId: RegionId,
    spawnTileX: number,
    spawnTileY: number,
    explicitWorldPos?: { x: number; z: number; yaw: number },
  ) {
    this.clearWorldGroup();
    const region: RegionData = REGIONS[regionId];
    const worldW = region.width * CELL;
    const worldD = region.height * CELL;

    // Region-specific atmospheric lighting & sky
    if (regionId === 'residential') {
      this.scene.background = new THREE.Color(0xc8dcf0);
      this.scene.fog = new THREE.FogExp2(0xd8ccb8, 0.011);
      const hemi = new THREE.HemisphereLight(0xd9eaff, 0x627350, 1.05);
      this.worldGroup.add(hemi);
      const sun = new THREE.DirectionalLight(0xffe2b5, 2.25);
      sun.position.set(worldW * 0.65, 42, worldD * 0.85);
      sun.castShadow = !this.isSoftwareGl;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -52;
      sun.shadow.camera.right = 52;
      sun.shadow.camera.top = 42;
      sun.shadow.camera.bottom = -42;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 130;
      sun.shadow.bias = -0.0005;
      sun.target.position.set(worldW * 0.5, 0, worldD * 0.5);
      this.worldGroup.add(sun);
      this.worldGroup.add(sun.target);
    } else if (regionId === 'industrial') {
      this.scene.background = new THREE.Color(0x6e7b88);
      this.scene.fog = new THREE.FogExp2(0x7c858c, 0.016);
      const hemi = new THREE.HemisphereLight(0xb2c3d4, 0x45433e, 0.9);
      this.worldGroup.add(hemi);
      const sun = new THREE.DirectionalLight(0xffcb94, 1.85);
      sun.position.set(worldW * 0.25, 34, worldD * 0.9);
      sun.castShadow = !this.isSoftwareGl;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -52;
      sun.shadow.camera.right = 52;
      sun.shadow.camera.top = 42;
      sun.shadow.camera.bottom = -42;
      sun.shadow.bias = -0.0005;
      sun.target.position.set(worldW * 0.5, 0, worldD * 0.5);
      this.worldGroup.add(sun);
      this.worldGroup.add(sun.target);
    } else {
      this.scene.background = new THREE.Color(0x9fb8c4);
      this.scene.fog = new THREE.FogExp2(0xb2c7cf, 0.013);
      const hemi = new THREE.HemisphereLight(0xdff2f7, 0x4b5c5b, 1.0);
      this.worldGroup.add(hemi);
      const sun = new THREE.DirectionalLight(0xeef6fa, 1.9);
      sun.position.set(worldW * 0.5, 38, worldD * 0.95);
      sun.castShadow = !this.isSoftwareGl;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -52;
      sun.shadow.camera.right = 52;
      sun.shadow.camera.top = 42;
      sun.shadow.camera.bottom = -42;
      sun.shadow.bias = -0.0005;
      sun.target.position.set(worldW * 0.5, 0, worldD * 0.5);
      this.worldGroup.add(sun);
      this.worldGroup.add(sun.target);
    }

    // Extended surrounding horizon ground plane (never a floating slab!)
    const outerGroundTex =
      regionId === 'industrial'
        ? this.texLib.getConcrete(28, 28)
        : this.texLib.getGrass(32, 32);
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(worldW + 180, worldD + 180),
      new THREE.MeshStandardMaterial({
        map: outerGroundTex,
        roughness: 0.95,
        color: regionId === 'industrial' ? 0x6f7370 : 0x8ea880,
      }),
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(worldW / 2, -0.08, worldD / 2);
    outerGround.receiveShadow = true;
    this.worldGroup.add(outerGround);

    // Distant horizon hills for seamless world depth
    const hillMat = new THREE.MeshStandardMaterial({
      color: regionId === 'residential' ? 0x6e8564 : regionId === 'industrial' ? 0x5c6469 : 0x6c8285,
      roughness: 1.0,
    });
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const dist = 78 + (i % 3) * 14;
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(28 + (i % 4) * 6, 18 + (i % 3) * 9, 12),
        hillMat,
      );
      hill.position.set(
        worldW / 2 + Math.cos(ang) * dist,
        6,
        worldD / 2 + Math.sin(ang) * dist,
      );
      this.worldGroup.add(hill);
    }

    // Tile floor meshes merged by type for high performance
    const tileMats: Record<number, THREE.MeshStandardMaterial> = {
      0: new THREE.MeshStandardMaterial({ map: this.texLib.getGrass(1, 1), roughness: 0.94 }),
      1: new THREE.MeshStandardMaterial({ map: this.texLib.getGrass(1, 1), color: 0xf4f0d8, roughness: 0.92 }),
      2: new THREE.MeshStandardMaterial({ map: this.texLib.getCobblestone(1, 1), color: 0xcab89d, roughness: 0.92 }),
      3: new THREE.MeshStandardMaterial({ map: this.texLib.getCobblestone(1, 1), roughness: 0.88 }),
      5: new THREE.MeshStandardMaterial({ color: 0x2f7590, roughness: 0.16, metalness: 0.35 }),
      6: new THREE.MeshStandardMaterial({ map: this.texLib.getAsphalt(1, 1, false), roughness: 0.88 }),
      7: new THREE.MeshStandardMaterial({ map: this.texLib.getAsphalt(1, 1, true), roughness: 0.88 }),
      8: new THREE.MeshStandardMaterial({ map: this.texLib.getConcrete(1, 1), roughness: 0.9 }),
      9: new THREE.MeshStandardMaterial({ map: this.texLib.getConcrete(1, 1), color: 0x8f8a82, roughness: 0.96 }),
      10: new THREE.MeshStandardMaterial({ map: this.texLib.getCorrugatedMetal('#7e8992', 1, 1), metalness: 0.65, roughness: 0.45 }),
      11: new THREE.MeshStandardMaterial({ color: 0xc89e2e, roughness: 0.72 }),
      12: new THREE.MeshStandardMaterial({ map: this.texLib.getCobblestone(1, 1), color: 0xd0d8d8, roughness: 0.86 }),
      13: new THREE.MeshStandardMaterial({ map: this.texLib.getHospitalTile('#dfe8ea', 1, 1), roughness: 0.45 }),
      14: new THREE.MeshStandardMaterial({ map: this.texLib.getHospitalTile('#d8e6df', 1, 1), roughness: 0.45 }),
      15: new THREE.MeshStandardMaterial({ map: this.texLib.getHospitalTile('#c7dbe0', 1, 1), roughness: 0.38 }),
      16: new THREE.MeshStandardMaterial({ map: this.texLib.getHospitalTile('#e2e4d8', 1, 1), roughness: 0.48 }),
      17: new THREE.MeshStandardMaterial({ map: this.texLib.getWoodFloor(false, 1, 1), roughness: 0.68 }),
    };

    const floorGeo = new THREE.BoxGeometry(CELL, 0.14, CELL);
    const extWallGeo = new THREE.BoxGeometry(CELL, 4.2, CELL);
    const intWallGeo = new THREE.BoxGeometry(CELL, 3.6, CELL);
    const hedgeGeo = new THREE.BoxGeometry(CELL, 2.4, CELL);

    const hospExtWallMat = new THREE.MeshStandardMaterial({
      map: this.texLib.getStucco('#e2eaec', 1, 2),
      roughness: 0.72,
    });
    const hospIntWallMat = new THREE.MeshStandardMaterial({
      map: this.texLib.getStucco('#d2dee0', 1, 2),
      roughness: 0.78,
    });
    const perimeterMat = new THREE.MeshStandardMaterial({
      map:
        regionId === 'industrial'
          ? this.texLib.getCorrugatedMetal('#535d66', 1, 1)
          : this.texLib.getStucco('#6f7d64', 1, 1),
      roughness: 0.88,
    });

    // Collect tile matrices for InstancedMesh floor batching
    const buckets = new Map<number, THREE.Matrix4[]>();
    const dummy = new THREE.Object3D();

    for (let y = 0; y < region.height; y++) {
      for (let x = 0; x < region.width; x++) {
        const t = region.tiles[y][x];
        const wx = x * CELL;
        const wz = y * CELL;

        if (t === 18) {
          // Perimeter wall/hedge
          const m = new THREE.Mesh(hedgeGeo, perimeterMat);
          m.position.set(wx, 1.15, wz);
          m.receiveShadow = true;
          this.worldGroup.add(m);
          this.addBoxCollider(wx, wz, CELL, CELL);
        } else if (t === 19) {
          // Hospital exterior wall
          const m = new THREE.Mesh(extWallGeo, hospExtWallMat);
          m.position.set(wx, 2.1, wz);
          m.castShadow = !this.isSoftwareGl;
          m.receiveShadow = true;
          this.worldGroup.add(m);
          this.addBoxCollider(wx, wz, CELL, CELL);
        } else if (t === 20) {
          // Hospital interior wall
          const m = new THREE.Mesh(intWallGeo, hospIntWallMat);
          m.position.set(wx, 1.8, wz);
          m.castShadow = !this.isSoftwareGl;
          m.receiveShadow = true;
          this.worldGroup.add(m);
          this.addBoxCollider(wx, wz, CELL, CELL);
        } else {
          const matId = tileMats[t] ? t : 0;
          if (!buckets.has(matId)) buckets.set(matId, []);
          dummy.position.set(wx, matId === 5 ? -0.14 : -0.07, wz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          buckets.get(matId)!.push(dummy.matrix.clone());

          if (matId === 5) {
            // Water canal / pond solid boundary
            this.addBoxCollider(wx, wz, CELL * 0.96, CELL * 0.96);
          }
          // Bridge railings on industrial steel bridges
          if (matId === 10 && (y === 11 || y === 13 || y === 19 || y === 21)) {
            const rail = new THREE.Mesh(
              new THREE.BoxGeometry(CELL, 0.9, 0.14),
              new THREE.MeshStandardMaterial({ color: 0xe6a82e, metalness: 0.5, roughness: 0.4 }),
            );
            rail.position.set(wx, 0.48, wz + (y === 11 || y === 19 ? -CELL * 0.46 : CELL * 0.46));
            this.worldGroup.add(rail);
          }
        }
      }
    }

    buckets.forEach((matrices, matId) => {
      const inst = new THREE.InstancedMesh(floorGeo, tileMats[matId], matrices.length);
      inst.receiveShadow = true;
      matrices.forEach((mat, i) => inst.setMatrixAt(i, mat));
      inst.instanceMatrix.needsUpdate = true;
      this.worldGroup.add(inst);
    });

    // Medical center interior ceiling lights & lobby ceiling
    if (regionId === 'medical') {
      const ceil = new THREE.Mesh(
        new THREE.BoxGeometry(24 * CELL, 0.25, 15 * CELL),
        new THREE.MeshStandardMaterial({ color: 0xdce6e8, roughness: 0.9 }),
      );
      ceil.position.set(20 * CELL, 4.0, 9.5 * CELL);
      this.worldGroup.add(ceil);

      const medLights = [
        [18 * CELL, 3.4, 14 * CELL, 0xffffff, 18],
        [11 * CELL, 3.4, 13 * CELL, 0xffe4bc, 12],
        [27 * CELL, 3.4, 13 * CELL, 0xd8f4ff, 14],
        [27 * CELL, 3.4, 6 * CELL, 0xd8f4ff, 14],
        [15 * CELL, 3.4, 6 * CELL, 0xa8e8ff, 16],
      ] as const;
      medLights.forEach(([lx, ly, lz, col, inten]) => {
        const pt = new THREE.PointLight(col, inten, 24, 1.5);
        pt.position.set(lx, ly, lz);
        this.worldGroup.add(pt);
      });
    }

    // Buildings
    region.buildings.forEach((b) => {
      const wM = b.widthTiles * CELL;
      const dM = b.heightTiles * CELL;
      const cx = (b.tileX + b.widthTiles / 2 - 0.5) * CELL;
      const cz = (b.tileY + b.heightTiles / 2 - 0.5) * CELL;

      let mesh: THREE.Group;
      if (b.spriteKey === 'house_terracotta') {
        mesh = this.factory.createHouse(wM, dM, 'terracotta', Boolean(b.enterableInteriorId));
      } else if (b.spriteKey === 'house_blue') {
        mesh = this.factory.createHouse(wM, dM, 'blue', Boolean(b.enterableInteriorId));
      } else if (b.spriteKey === 'house_cream') {
        mesh = this.factory.createHouse(wM, dM, 'cream', Boolean(b.enterableInteriorId));
      } else if (b.spriteKey === 'corner_shop') {
        mesh = this.factory.createHouse(wM, dM, 'shop', Boolean(b.enterableInteriorId));
      } else if (b.spriteKey === 'guard_booth') {
        mesh = this.factory.createIndustrialBuilding(wM, dM, 3.8, '#8d969d', '#d9a429', false);
      } else if (b.spriteKey === 'warehouse_west' || b.spriteKey === 'warehouse_north') {
        mesh = this.factory.createIndustrialBuilding(wM, dM, 5.4, '#6a747d', '#c95c38', false);
      } else if (b.spriteKey === 'control_room') {
        mesh = this.factory.createIndustrialBuilding(wM, dM, 4.4, '#5a6b78', '#38bdf8', false);
      } else {
        mesh = this.factory.createIndustrialBuilding(wM, dM, 6.2, '#5e656b', '#d9a429', true);
      }

      mesh.position.set(cx, 0, cz);
      this.worldGroup.add(mesh);

      if (b.solidRect) {
        const s = b.solidRect;
        const scx = (b.tileX + s.ox + s.w / 2 - 0.5) * CELL;
        const scz = (b.tileY + s.oy + s.h / 2 - 0.5) * CELL;
        this.addBoxCollider(scx, scz, s.w * CELL * 0.94, s.h * CELL * 0.9);
      }
    });

    // Props
    region.props.forEach((p) => {
      const px = (p.tileX + (p.widthTiles ? p.widthTiles / 2 - 0.5 : 0)) * CELL;
      const pz = (p.tileY + (p.heightTiles ? p.heightTiles / 2 - 0.5 : 0)) * CELL;
      let mesh: THREE.Object3D | null = null;

      if (p.spriteKey === 'tree_oak') {
        mesh = this.factory.createTree('oak');
      } else if (p.spriteKey === 'tree_cypress') {
        mesh = this.factory.createTree('cypress');
      } else if (p.spriteKey === 'bush' || p.spriteKey === 'planter') {
        mesh = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.68, 1),
          new THREE.MeshStandardMaterial({ color: 0x3f7036, roughness: 0.9 }),
        );
        mesh.position.y = 0.55;
      } else if (p.spriteKey === 'car_red') {
        mesh = this.factory.createVehicle('sedan_red');
      } else if (p.spriteKey === 'car_blue') {
        mesh = this.factory.createVehicle('sedan_blue');
      } else if (p.spriteKey === 'truck_broken') {
        mesh = this.factory.createVehicle('truck');
      } else if (p.spriteKey === 'ambulance') {
        mesh = this.factory.createVehicle('ambulance');
      } else if (p.spriteKey === 'lantern') {
        mesh = this.factory.createStreetLantern(false);
      } else if (p.spriteKey === 'lamp_post') {
        mesh = this.factory.createStreetLantern(true);
      } else if (p.spriteKey === 'container_rust') {
        mesh = this.factory.createContainer(0x9a4b32);
      } else if (p.spriteKey === 'container_blue') {
        mesh = this.factory.createContainer(0x3a6485);
      } else if (p.spriteKey === 'container_yellow') {
        mesh = this.factory.createContainer(0xc4952b);
      } else if (p.spriteKey === 'storage_tank') {
        mesh = this.factory.createStorageTank();
      } else if (p.spriteKey === 'fence_v_wood' || p.spriteKey === 'fence_h_wood') {
        const isV = p.spriteKey === 'fence_v_wood';
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(isV ? 0.16 : CELL, 1.4, isV ? CELL : 0.16),
          new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.9 }),
        );
        mesh.position.y = 0.7;
      } else if (p.spriteKey === 'fence_v_metal') {
        mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 2.3, CELL),
          new THREE.MeshStandardMaterial({
            color: 0x5c6670,
            metalness: 0.7,
            roughness: 0.45,
          }),
        );
        mesh.position.y = 1.15;
      } else if (p.spriteKey === 'barrel' || p.spriteKey === 'oil_drum') {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.36, 0.96, 12),
          new THREE.MeshStandardMaterial({
            color: p.spriteKey === 'oil_drum' ? 0xb54434 : 0x7c5333,
            roughness: 0.65,
            metalness: p.spriteKey === 'oil_drum' ? 0.4 : 0.05,
          }),
        );
        mesh.position.y = 0.48;
      } else if (p.spriteKey === 'crate') {
        mesh = this.factory.createCrate(false);
      } else if (p.spriteKey === 'bench') {
        mesh = this.factory.createFurniture('sofa');
      } else if (p.spriteKey === 'med_bed') {
        mesh = this.factory.createFurniture('bed');
      } else if (p.spriteKey === 'med_desk' || p.spriteKey === 'lab_bench') {
        mesh = this.factory.createFurniture('desk');
      } else if (p.spriteKey === 'med_shelf') {
        mesh = this.factory.createFurniture('bookshelf');
      } else if (p.spriteKey === 'lab_pod') {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.58, 0.62, 2.4, 16),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.72,
            emissive: 0x0284c7,
            emissiveIntensity: 0.55,
          }),
        );
        mesh.position.y = 1.2;
      } else if (p.spriteKey === 'pipe_row') {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, CELL * 2.8, 12),
          new THREE.MeshStandardMaterial({ color: 0x6c757d, metalness: 0.72, roughness: 0.38 }),
        );
        mesh.rotation.z = Math.PI / 2;
        mesh.position.y = 0.55;
      }

      if (mesh) {
        mesh.position.x = px;
        mesh.position.z = pz;
        this.worldGroup.add(mesh);
      }

      if (p.solid) {
        const fw = p.solidFootprint ? p.solidFootprint.w * CELL * 0.85 : 1.0;
        const fd = p.solidFootprint ? p.solidFootprint.h * CELL * 0.85 : 1.0;
        this.addBoxCollider(px, pz, fw, fd);
      }
    });

    // NPCs (with authentic female models for Sara & Ms. Naderi!)
    region.npcs.forEach((npc) => {
      const nx = npc.tileX * CELL;
      const nz = npc.tileY * CELL;
      const g = this.factory.createNPC(npc.kind);
      g.position.set(nx, 0, nz);
      g.rotation.y = directionToYaw(npc.facing) + Math.PI;
      this.worldGroup.add(g);
      this.npcs.push({ def: npc, x: nx, z: nz, group: g });
      this.addBoxCollider(nx, nz, 0.75, 0.75);
    });

    // Interactables
    const flags = this.cb.getFlags();
    region.interactables.forEach((obj) => {
      const collected = this.cb.isCollected(obj.id);
      const unlocked = this.cb.isGateUnlocked(obj.id);
      if (collected && (obj.kind === 'pickup' || obj.kind === 'dossier' || obj.kind === 'chest' || obj.kind === 'crate')) {
        return;
      }

      const ox = obj.tileX * CELL;
      const oz = obj.tileY * CELL;
      let mesh: THREE.Object3D | undefined;

      if (obj.kind === 'well') {
        mesh = this.factory.createWell();
      } else if (obj.kind === 'chest' || obj.kind === 'crate' || obj.kind === 'cabinet') {
        mesh = this.factory.createCrate(true);
      } else if (obj.kind === 'generator') {
        mesh = this.factory.createGenerator(Boolean(flags.generator_powered));
      } else if (obj.kind === 'panel' || obj.kind === 'terminal') {
        mesh = this.factory.createTerminal(Boolean(obj.isFinalTerminal));
      } else if (obj.kind === 'gate' || obj.kind === 'door') {
        const gMesh = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 1.15, 2.8, 0.35),
          new THREE.MeshStandardMaterial({
            color: unlocked ? 0x16a34a : obj.spriteKey?.includes('electronic') ? 0x0284c7 : 0x5c4738,
            metalness: 0.65,
            roughness: 0.35,
            transparent: unlocked,
            opacity: unlocked ? 0.25 : 1,
          }),
        );
        gMesh.position.y = 1.4;
        if (obj.kind === 'gate') gMesh.rotation.y = Math.PI / 2;
        mesh = gMesh;
      } else if (obj.kind === 'house_door') {
        // Subtle glowing interactive porch beacon marking enterable houses!
        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.9,
            transparent: true,
            opacity: 0.78,
          }),
        );
        beacon.position.y = 0.06;
        mesh = beacon;
      } else if (obj.kind === 'pickup' || obj.kind === 'dossier') {
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshStandardMaterial({
            color: obj.kind === 'dossier' ? 0x38bdf8 : 0xfbbf24,
            emissive: obj.kind === 'dossier' ? 0x0284c7 : 0xd97706,
            emissiveIntensity: 0.85,
            metalness: 0.4,
            roughness: 0.2,
          }),
        );
        orb.position.y = 0.95;
        this.rotatingMeshes.push(orb);
        mesh = orb;
      } else if (obj.kind === 'sign') {
        const gSign = new THREE.Group();
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.5, 0.14),
          new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.9 }),
        );
        post.position.y = 0.75;
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.55, 0.1),
          new THREE.MeshStandardMaterial({ color: 0xc29e6c, roughness: 0.82 }),
        );
        board.position.y = 1.45;
        gSign.add(post, board);
        mesh = gSign;
      }

      if (mesh) {
        mesh.position.x = ox;
        mesh.position.z = oz;
        this.worldGroup.add(mesh);
      }

      this.worldInteractables.push({ def: obj, x: ox, z: oz, mesh });
      if (obj.solid && !unlocked) {
        this.addBoxCollider(ox, oz, CELL * 0.72, CELL * 0.72, obj.id);
      }
    });

    // Human-like Infected Entities
    region.infected.forEach((sp) => {
      const ix = sp.tileX * CELL;
      const iz = sp.tileY * CELL;
      const model = this.factory.createInfected(sp.variant);
      model.group.position.set(ix, 0, iz);
      this.worldGroup.add(model.group);
      this.infected.push({
        id: sp.id,
        variant: sp.variant,
        ...model,
        x: ix,
        z: iz,
        homeX: ix,
        homeZ: iz,
        patrolRadiusM: sp.patrolRadius * CELL,
        targetX: ix,
        targetZ: iz,
        state: 'IDLE',
        stateTimer: 1 + Math.random() * 2,
        speed: sp.variant === 'fast' ? 3.85 : sp.variant === 'tank' ? 2.15 : 2.75,
        detectRange: sp.variant === 'special' ? 12.5 : 10.0,
        walkPhase: Math.random() * Math.PI * 2,
      });
    });

    // Atmospheric dust/pollen
    this.addDustParticles(
      worldW,
      worldD,
      regionId === 'residential' ? 0xfff5d6 : regionId === 'industrial' ? 0xcfd6db : 0xe4f5fa,
      200,
    );

    if (explicitWorldPos) {
      this.px = explicitWorldPos.x;
      this.pz = explicitWorldPos.z;
      this.yaw = explicitWorldPos.yaw;
    } else {
      this.px = spawnTileX * CELL;
      this.pz = spawnTileY * CELL;
      this.yaw = -Math.PI / 2;
    }
    this.pitch = 0;
    this.syncCamera();
  }

  // ===========================================================================
  // BUILD LARGE EXPLORABLE 3D HOUSE INTERIORS
  // ===========================================================================
  private buildInteriorScene(
    def: InteriorDef,
    explicitPos?: { x: number; z: number; yaw: number },
  ) {
    this.clearWorldGroup();
    this.scene.background = new THREE.Color(0x14171c);
    this.scene.fog = new THREE.FogExp2(0x1c1e24, 0.025);

    const flags = this.cb.getFlags();
    const hemi = new THREE.HemisphereLight(def.ambientColor, 0x3b332b, 0.85);
    this.worldGroup.add(hemi);

    def.lights.forEach((l) => {
      const pt = new THREE.PointLight(l.color, l.intensity, 18, 1.45);
      pt.position.set(l.x, l.y, l.z);
      this.worldGroup.add(pt);

      // Visible ceiling lamp fixture
      const bulb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.28, 0.16, 12),
        new THREE.MeshStandardMaterial({
          color: l.color,
          emissive: l.color,
          emissiveIntensity: 0.9,
        }),
      );
      bulb.position.set(l.x, def.height - 0.18, l.z);
      this.worldGroup.add(bulb);
    });

    // Floor
    const floorTex =
      def.floorTheme === 'tile'
        ? this.texLib.getHospitalTile('#dfd7c7', 5, 5)
        : def.floorTheme === 'warm_wood'
          ? this.texLib.getWoodFloor(true, 5, 5)
          : def.floorTheme === 'shop'
            ? this.texLib.getConcrete(4, 4)
            : this.texLib.getWoodFloor(false, 5, 5);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(def.width, def.depth),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.65 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.worldGroup.add(floor);

    // Ceiling
    const ceil = new THREE.Mesh(
      new THREE.PlaneGeometry(def.width, def.depth),
      new THREE.MeshStandardMaterial({ color: 0xe6e0d4, roughness: 0.95 }),
    );
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = def.height;
    this.worldGroup.add(ceil);

    // Exterior room walls
    const wallMat = new THREE.MeshStandardMaterial({
      color: def.wallColor,
      map: this.texLib.getStucco('#f2ede4', 3, 1),
      roughness: 0.85,
    });
    const hw = def.width / 2;
    const hd = def.depth / 2;
    const outerWalls = [
      { x: 0, z: -hd, w: def.width, d: 0.35 },
      { x: 0, z: hd, w: def.width, d: 0.35 },
      { x: -hw, z: 0, w: 0.35, d: def.depth },
      { x: hw, z: 0, w: 0.35, d: def.depth },
    ];
    outerWalls.forEach((ow) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ow.w, def.height, ow.d), wallMat);
      m.position.set(ow.x, def.height / 2, ow.z);
      m.receiveShadow = true;
      this.worldGroup.add(m);
      this.addBoxCollider(ow.x, ow.z, ow.w, ow.d);
    });

    // Partition walls
    def.walls.forEach((w) => {
      const h = w.h ?? def.height;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w.w, h, w.d), wallMat);
      m.position.set(w.x, h / 2, w.z);
      m.castShadow = !this.isSoftwareGl;
      m.receiveShadow = true;
      this.worldGroup.add(m);
      this.addBoxCollider(w.x, w.z, w.w, w.d);
    });

    // Interior locked doors
    def.doors.forEach((door) => {
      const isUnlocked = door.lockedByFlag ? Boolean(flags[door.lockedByFlag]) : true;
      if (isUnlocked) return;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(door.w, 2.55, door.d),
        new THREE.MeshStandardMaterial({ color: 0x5c3621, roughness: 0.6 }),
      );
      m.position.set(door.x, 1.275, door.z);
      this.worldGroup.add(m);
      this.addBoxCollider(door.x, door.z, door.w, door.d, door.id);

      // Small glowing keypad lock indicator
      const lock = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.28, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.85,
        }),
      );
      lock.position.set(door.x - door.w * 0.35, 1.35, door.z + 0.16);
      this.worldGroup.add(lock);
    });

    // Furniture
    def.props.forEach((p) => {
      const mesh = this.factory.createFurniture(p.kind);
      mesh.position.set(p.x, 0, p.z);
      if (p.rotY) mesh.rotation.y = p.rotY;
      this.worldGroup.add(mesh);
      if (p.solid) {
        this.addBoxCollider(p.x, p.z, (p.w ?? 1.2) * 0.86, (p.d ?? 1.0) * 0.86);
      }
    });

    // Exit door visual frame
    const exitFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.55, 0.16),
      new THREE.MeshStandardMaterial({
        color: 0x1e3a2f,
        emissive: 0x15803d,
        emissiveIntensity: 0.28,
      }),
    );
    exitFrame.position.set(0, 1.275, hd - 0.18);
    this.worldGroup.add(exitFrame);

    // Interior interactables
    def.interactables.forEach((obj) => {
      if (obj.kind === 'pickup' && this.cb.isCollected(obj.id)) return;
      if (obj.requireFlag && !flags[obj.requireFlag]) return;

      let beacon: THREE.Mesh | undefined;
      if (obj.kind === 'note' || obj.kind === 'radio_clue' || obj.kind === 'puzzle' || obj.kind === 'pickup') {
        const col =
          obj.kind === 'puzzle'
            ? 0x38bdf8
            : obj.kind === 'pickup'
              ? 0xfbbf24
              : obj.kind === 'radio_clue'
                ? 0x4ade80
                : 0xfff3c4;
        beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.18, 0),
          new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.9,
          }),
        );
        beacon.position.set(obj.x, obj.y ?? 1.25, obj.z);
        this.worldGroup.add(beacon);
        this.rotatingMeshes.push(beacon);
      }
      this.interiorInteractables.push({ def: obj, beacon });
    });

    if (explicitPos) {
      this.px = explicitPos.x;
      this.pz = explicitPos.z;
      this.yaw = explicitPos.yaw;
    } else {
      this.px = def.spawnX;
      this.pz = def.spawnZ;
      this.yaw = def.spawnYaw;
    }
    this.pitch = 0;
    this.syncCamera();
  }

  // ===========================================================================
  // INPUT & CAMERA
  // ===========================================================================
  private handleResize() {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleMouseDown(e: MouseEvent) {
    if (!this.cb.isPlaying() || this.cb.isGameplayBlocked()) return;
    if (e.button !== 0) return;
    this.draggingLook = true;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    // Try Pointer Lock for crisp FPS look; if sandbox blocks it, drag fallback seamlessly works!
    if (document.pointerLockElement !== this.renderer.domElement && this.renderer.domElement.requestPointerLock) {
      try {
        this.renderer.domElement.requestPointerLock();
      } catch {
        // Fallback drag handles camera rotation
      }
    }
  }

  private handleMouseMove(e: MouseEvent) {
    if (!this.cb.isPlaying() || this.cb.isGameplayBlocked()) return;
    const sens = 0.0024 * this.mouseSensitivity;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * sens;
      this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - e.movementY * sens));
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastDragX;
      const dy = e.clientY - this.lastDragY;
      this.lastDragX = e.clientX;
      this.lastDragY = e.clientY;
      this.yaw -= dx * sens * 1.45;
      this.pitch = Math.max(-1.25, Math.min(1.25, this.pitch - dy * sens * 1.25));
    }
  }

  private handleKeyDown(e: KeyboardEvent) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (e.repeat) return;

    if (code === 'Escape') {
      this.releasePointerLock();
      this.cb.onTogglePause();
      return;
    }
    if (code === 'KeyH') {
      this.cb.onToggleHelp();
      return;
    }
    if (!this.cb.isPlaying()) return;

    if (code === 'KeyM') {
      this.cb.onToggleMap();
    } else if (code === 'KeyI' || code === 'Tab') {
      this.cb.onToggleInventory();
    } else if (code === 'KeyQ') {
      this.cb.onToggleQuests();
    } else if (code === 'KeyF') {
      this.toggleFlashlight();
    } else if (code === 'KeyR') {
      this.cb.onToggleRadio();
    } else if (code === 'KeyG' || code === 'Digit3') {
      if (!this.cb.isGameplayBlocked()) this.cb.onUseDecoy();
    } else if (code === 'KeyE' || code === 'Enter') {
      if (!this.cb.isGameplayBlocked()) this.triggerInteract();
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private triggerInteract() {
    const t = this.currentPromptTarget;
    if (!t) return;
    if (t.type === 'npc') this.cb.onTalkNPC(t.def);
    else if (t.type === 'world') this.cb.onInteractWorld(t.def);
    else if (t.type === 'interior') this.cb.onInteractInterior(t.def);
  }

  // ===========================================================================
  // LOOP & SIMULATION
  // ===========================================================================
  private scheduleNextFrame() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame((now) => this.tick(now));
  }

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    if (!this.isSoftwareGl) {
      this.scheduleNextFrame();
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.SIGNALED) {
          if (sync) gl.deleteSync(sync);
          this.afterDrawTimer = window.setTimeout(cb, 80);
        } else {
          this.afterDrawTimer = window.setTimeout(poll, 16);
        }
      };
      poll();
    } else {
      this.afterDrawTimer = window.setTimeout(cb, 80);
    }
  }

  private tick(now: number) {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.cb.isPlaying() && !this.cb.isGameplayBlocked()) {
      this.updatePlayer(dt);
      if (!this.currentInteriorId) {
        this.updateInfected(dt);
      }
      this.updatePromptTarget();
    } else if (!this.cb.isPlaying()) {
      // Gentle scenic orbit preview behind the Title Menu
      const t = now * 0.00018;
      this.camera.position.set(
        26 + Math.cos(t) * 14,
        8.5 + Math.sin(t * 0.7) * 1.4,
        24 + Math.sin(t) * 12,
      );
      this.camera.lookAt(30, 2.2, 22);
    }

    // Animate subtle beacons & ambient dust
    for (let i = 0; i < this.rotatingMeshes.length; i++) {
      this.rotatingMeshes[i].rotation.y += dt * 1.8;
    }
    if (this.dustPoints) {
      this.dustPoints.rotation.y += dt * 0.015;
    }
    if (this.activeDecoy) {
      this.activeDecoy.ttl -= dt;
      this.activeDecoy.mesh.rotation.y += dt * 4;
      if (this.activeDecoy.ttl <= 0) {
        this.worldGroup.remove(this.activeDecoy.mesh);
        this.activeDecoy = null;
      }
    }

    this.renderer.render(this.scene, this.camera);

    this.snapshotAccum += dt;
    if (this.snapshotAccum >= 0.14) {
      this.snapshotAccum = 0;
      this.emitSnapshotNow();
    }

    this.afterDraw(() => this.scheduleNextFrame());
  }

  private resolveCollisions(nx: number, nz: number): { x: number; z: number } {
    let x = nx;
    let z = nz;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      const closestX = Math.max(c.minX, Math.min(x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(z, c.maxZ));
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = PLAYER_RADIUS - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          // Inside box edge fallback
          const dl = Math.abs(x - c.minX);
          const dr = Math.abs(c.maxX - x);
          const dt = Math.abs(z - c.minZ);
          const db = Math.abs(c.maxZ - z);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) x = c.minX - PLAYER_RADIUS;
          else if (m === dr) x = c.maxX + PLAYER_RADIUS;
          else if (m === dt) z = c.minZ - PLAYER_RADIUS;
          else z = c.maxZ + PLAYER_RADIUS;
        }
      }
    }
    return { x, z };
  }

  private updatePlayer(dt: number) {
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.contactCooldown > 0) this.contactCooldown = Math.max(0, this.contactCooldown - dt);

    const forwardInput =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const strafeInput =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    this.crouching =
      this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
    this.sprinting =
      !this.crouching &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) &&
      forwardInput > 0;

    let moveSpeed = this.cb.isSpeedUpgraded() ? 6.0 : 4.8;
    if (this.crouching) moveSpeed *= 0.54;
    else if (this.sprinting) moveSpeed *= 1.48;

    this.tmpForward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.tmpRight.crossVectors(this.tmpForward, this.tmpUp).normalize();

    let vx = this.tmpForward.x * forwardInput + this.tmpRight.x * strafeInput;
    let vz = this.tmpForward.z * forwardInput + this.tmpRight.z * strafeInput;
    const len = Math.hypot(vx, vz);
    if (len > 0.001) {
      vx = (vx / len) * moveSpeed * dt;
      vz = (vz / len) * moveSpeed * dt;
      const res = this.resolveCollisions(this.px + vx, this.pz + vz);
      this.px = res.x;
      this.pz = res.z;
      this.bobPhase += dt * (this.sprinting ? 11.5 : this.crouching ? 5.2 : 8.2);
    }

    const targetEye = this.crouching ? CROUCH_EYE_HEIGHT : STAND_EYE_HEIGHT;
    this.currentEyeHeight += (targetEye - this.currentEyeHeight) * Math.min(1, dt * 10);
    this.syncCamera();
  }

  private syncCamera() {
    const bob = Math.sin(this.bobPhase) * 0.032;
    this.camera.position.set(this.px, this.currentEyeHeight + bob, this.pz);
    this.tmpEuler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this.tmpEuler);
  }

  private updateInfected(dt: number) {
    const stealthFactor = this.crouching ? 0.5 : this.sprinting ? 1.28 : 1.0;

    for (let i = 0; i < this.infected.length; i++) {
      const e = this.infected[i];
      const dxP = this.px - e.x;
      const dzP = this.pz - e.z;
      const distP = Math.hypot(dxP, dzP);
      const effectiveDetect = e.detectRange * stealthFactor;

      // Decoy lure priority
      if (this.activeDecoy) {
        const dDecoy = Math.hypot(this.activeDecoy.x - e.x, this.activeDecoy.z - e.z);
        if (dDecoy < 15) {
          e.state = 'SEARCH';
          e.targetX = this.activeDecoy.x;
          e.targetZ = this.activeDecoy.z;
        }
      } else if (distP < effectiveDetect) {
        if (e.state === 'IDLE' || e.state === 'WANDER' || e.state === 'RETURN') {
          e.state = 'DETECT';
          e.stateTimer = 0.45;
        } else if (e.state === 'DETECT') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'CHASE';
        }
      } else if (e.state === 'CHASE' && distP > effectiveDetect * 1.45) {
        e.state = 'SEARCH';
        e.stateTimer = 2.6;
        e.targetX = this.px;
        e.targetZ = this.pz;
      }

      if (e.state === 'CHASE') {
        e.targetX = this.px;
        e.targetZ = this.pz;
        e.eyeMat.emissive.setHex(0xef4444);
        e.eyeMat.emissiveIntensity = 1.4;
      } else if (e.state === 'DETECT' || e.state === 'SEARCH') {
        e.eyeMat.emissive.setHex(0xf59e0b);
        e.eyeMat.emissiveIntensity = 1.0;
        if (e.state === 'SEARCH') {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) e.state = 'RETURN';
        }
      } else {
        e.eyeMat.emissive.setHex(0xd98a2b);
        e.eyeMat.emissiveIntensity = 0.55;
        if (e.state === 'RETURN') {
          e.targetX = e.homeX;
          e.targetZ = e.homeZ;
          if (Math.hypot(e.homeX - e.x, e.homeZ - e.z) < 0.8) e.state = 'IDLE';
        } else {
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = e.state === 'IDLE' ? 'WANDER' : 'IDLE';
            e.stateTimer = 2 + Math.random() * 2.5;
            if (e.state === 'WANDER') {
              const ang = Math.random() * Math.PI * 2;
              const rad = 1.5 + Math.random() * e.patrolRadiusM;
              e.targetX = e.homeX + Math.cos(ang) * rad;
              e.targetZ = e.homeZ + Math.sin(ang) * rad;
            }
          }
        }
      }

      if (e.state === 'CHASE' || e.state === 'WANDER' || e.state === 'SEARCH' || e.state === 'RETURN') {
        const tx = e.targetX - e.x;
        const tz = e.targetZ - e.z;
        const d = Math.hypot(tx, tz);
        if (d > 0.35) {
          const sp = e.state === 'CHASE' ? e.speed : e.speed * 0.45;
          const res = this.resolveCollisions(e.x + (tx / d) * sp * dt, e.z + (tz / d) * sp * dt);
          e.x = res.x;
          e.z = res.z;
          e.group.position.set(e.x, 0, e.z);
          e.group.rotation.y = Math.atan2(tx, tz);
          e.walkPhase += dt * (e.state === 'CHASE' ? 8.8 : 4.2);
          e.leftLeg.rotation.x = Math.sin(e.walkPhase) * 0.45;
          e.rightLeg.rotation.x = -Math.sin(e.walkPhase) * 0.45;
          e.leftArm.rotation.x = -0.85 + Math.cos(e.walkPhase) * 0.25;
          e.rightArm.rotation.x = -0.75 - Math.cos(e.walkPhase) * 0.25;
        }
      }

      // Contact damage
      if (distP < 1.15 && this.invulnTimer <= 0 && this.contactCooldown <= 0) {
        this.contactCooldown = 1.3;
        this.cb.onDamagePlayer(e.variant === 'tank' ? 2 : 1);
      }
    }
  }

  private updatePromptTarget() {
    let best: typeof this.currentPromptTarget = null;
    let bestDist = 3.2;

    if (this.currentInteriorId) {
      for (const item of this.interiorInteractables) {
        const d = Math.hypot(item.def.x - this.px, item.def.z - this.pz);
        if (d < bestDist) {
          bestDist = d;
          best = {
            type: 'interior',
            def: item.def,
            label: `[E] ${item.def.name}`,
          };
        }
      }
    } else {
      for (const npc of this.npcs) {
        const d = Math.hypot(npc.x - this.px, npc.z - this.pz);
        if (d < bestDist) {
          bestDist = d;
          best = {
            type: 'npc',
            def: npc.def,
            label: `[E] گفتگو با ${npc.def.name} (${npc.def.role})`,
          };
        }
      }
      for (const obj of this.worldInteractables) {
        if (this.cb.isCollected(obj.def.id) && obj.def.kind !== 'house_door') continue;
        if (this.cb.isGateUnlocked(obj.def.id) && obj.def.kind !== 'gate') continue;
        const d = Math.hypot(obj.x - this.px, obj.z - this.pz);
        if (d < bestDist) {
          bestDist = d;
          const prefix = obj.def.interiorId ? 'ورود به' : 'تعامل با';
          best = {
            type: 'world',
            def: obj.def,
            label: `[E] ${prefix} ${obj.def.name}`,
          };
        }
      }
    }

    this.currentPromptTarget = best;
    this.cb.onPromptChange(best ? best.label : null);
  }

  private emitSnapshotNow() {
    const region = REGIONS[this.currentRegionId];
    this.cb.onSnapshot({
      x: this.px,
      z: this.pz,
      tileX: Math.round(this.px / CELL),
      tileY: Math.round(this.pz / CELL),
      yaw: this.yaw,
      facing: yawToDirection(this.yaw),
      mapWidth: region.width,
      mapHeight: region.height,
      infectedPositions: this.currentInteriorId
        ? []
        : this.infected.map((e) => ({
            x: e.x / CELL,
            y: e.z / CELL,
            alert: e.state === 'CHASE' || e.state === 'DETECT',
          })),
      npcPositions: this.currentInteriorId
        ? []
        : this.npcs.map((n) => ({
            x: n.def.tileX,
            y: n.def.tileY,
            name: n.def.name,
          })),
      interactableMarkers: this.currentInteriorId
        ? []
        : this.worldInteractables
            .filter((o) => !this.cb.isCollected(o.def.id))
            .map((o) => ({ x: o.def.tileX, y: o.def.tileY, kind: o.def.kind })),
      crouching: this.crouching,
      sprinting: this.sprinting,
      flashlightOn: this.flashlightOn,
      pointerLocked: this.pointerLocked,
    });
  }

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.afterDrawTimer !== null) window.clearTimeout(this.afterDrawTimer);
    this.releasePointerLock();
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('mousemove', this.boundMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    document.removeEventListener('pointerlockchange', this.boundPointerLockChange);
    window.removeEventListener('blur', this.boundBlur);
    this.clearWorldGroup();
    this.texLib.disposeAll();
    this.envRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
