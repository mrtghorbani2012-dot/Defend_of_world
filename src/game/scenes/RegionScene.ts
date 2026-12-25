import Phaser from 'phaser';
import { GAME_CONFIG } from '../GameConfig';
import { REGIONS } from '../data/regions';
import { InteractableDef, RegionData, RegionId } from '../data/types';
import { CameraManager } from '../CameraManager';
import { CollisionManager } from '../CollisionManager';
import { InputManager } from '../InputManager';
import { PlayerEntity } from '../entities/Player';
import { InfectedEntity } from '../entities/Infected';
import { NPCEntity } from '../entities/NPC';
import { AudioManager } from '../AudioManager';
import { DIR_VECTORS, directionBetween, manhattanDist, tileToWorldX, tileToWorldY } from '../utils/grid';
import { GameManager } from '../GameManager';

export class RegionScene extends Phaser.Scene {
  private region!: RegionData;
  private collision!: CollisionManager;
  private cameraMgr!: CameraManager;
  private inputMgr!: InputManager;
  private player!: PlayerEntity;
  private infected: InfectedEntity[] = [];
  private npcs: NPCEntity[] = [];
  private interactableSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private questHighlight!: Phaser.GameObjects.Graphics;
  private decoySprite: Phaser.GameObjects.Sprite | null = null;
  private decoyTarget: { x: number; y: number; remainingMs: number } | null = null;
  private hudSyncTimer = 0;
  private highlightTime = 0;
  private lastNearbyKey: string | null = null;

  constructor() {
    super('RegionScene');
  }

  init(data: { regionId: RegionId; spawnX?: number; spawnY?: number }) {
    const rid = data?.regionId ?? GameManager.getRegionId();
    this.region = REGIONS[rid] ?? REGIONS.residential;
    if (typeof data?.spawnX === 'number' && typeof data?.spawnY === 'number') {
      GameManager.setPlayerTile(data.spawnX, data.spawnY);
    }
  }

  create() {
    this.cameras.main.setBackgroundColor('#121a20');
    this.interactableSprites.clear();
    this.infected = [];
    this.npcs = [];
    this.decoyTarget = null;
    this.decoySprite = null;

    // 1. Build Layer: Ground Terrain Tiles
    const T = GAME_CONFIG.TILE_SIZE;
    for (let y = 0; y < this.region.height; y++) {
      for (let x = 0; x < this.region.width; x++) {
        const code = this.region.tiles[y]?.[x] ?? 0;
        const img = this.add.image(x * T, y * T, `tile_${code}`);
        img.setOrigin(0, 0);
        img.setDepth(-100);
      }
    }

    // 2. Build Layer: Multi-Tile Buildings
    this.region.buildings.forEach((b) => {
      const sprite = this.add.image(b.tileX * T, b.tileY * T, b.spriteKey);
      sprite.setOrigin(0, 0);
      // Depth at bottom foundation edge so player walks cleanly behind roof & in front of door!
      const bottomY = (b.tileY + b.heightTiles) * T - 6;
      sprite.setDepth(bottomY + (b.depthOffsetY ?? 0));
    });

    // 3. Build Layer: Environment Props (Trees, Fences, Cars, Containers, Furniture)
    this.region.props.forEach((p) => {
      const wTiles = p.widthTiles ?? 1;
      const hTiles = p.heightTiles ?? 1;
      const cx = p.tileX * T + (wTiles * T) / 2;
      const by = (p.tileY + hTiles) * T;
      const sp = this.add.image(Math.round(cx), Math.round(by), p.spriteKey);
      sp.setOrigin(0.5, 1.0);
      sp.setDepth(p.layer === 'ground' ? -20 : Math.round(by + (p.depthOffsetY ?? 0)));
    });

    // 4. Build Layer: Interactables (Chests, Gates, Generators, Dossiers, Pickups)
    this.region.interactables.forEach((it) => {
      this.spawnInteractableVisual(it);
    });

    // 5. Collision & Walkability Grid
    this.collision = new CollisionManager(
      this.region,
      new Set(GameManager.getUnlockedGates()),
      GameManager.getFlags(),
    );

    // 6. NPCs
    this.region.npcs.forEach((def) => {
      const entity = new NPCEntity(this, def);
      this.npcs.push(entity);
    });

    // 7. Player
    const startPos = GameManager.getPlayerTile();
    this.player = new PlayerEntity(this, startPos.x, startPos.y, startPos.facing);
    this.player.movement.onStepStarted = () => {
      const st = this.player.movement.state;
      const surf = this.collision.getSurfaceType(st.targetTileX, st.targetTileY);
      AudioManager.playFootstep(surf);
      this.player.anim.toggleStride();
      this.player.anim.setStepFrame(st.facing, 0);
    };
    this.player.movement.onStepCompleted = (tx, ty) => {
      GameManager.setPlayerTile(tx, ty, this.player.movement.state.facing);
      this.checkAutoPickups(tx, ty);
      this.pushHUDPositions();
    };

    // 8. Infected Human Enemies
    this.region.infected.forEach((sp) => {
      this.infected.push(new InfectedEntity(this, sp));
    });

    // 9. Quest Target Floor Highlight Ring
    this.questHighlight = this.add.graphics();
    this.questHighlight.setDepth(-15);

    // 10. Pixel-locked Retro Camera
    this.cameraMgr = new CameraManager(this, this.region.width, this.region.height);
    this.cameraMgr.snapTo(this.player.movement.state.worldX, this.player.movement.state.worldY);

    // 11. Attach InputManager
    this.inputMgr = GameManager.getInputManager();
    this.inputMgr.setEnabled(true);

    // Hook decoy trigger
    GameManager.registerSceneHooks({
      onDeployDecoy: () => this.deployDecoy(),
      onRefreshWorld: () => this.refreshWorldState(),
      onRegionSwitch: (regionId, spawnX, spawnY) => {
        this.scene.restart({ regionId, spawnX, spawnY });
      },
      onResetPlayerPos: (x, y) => {
        this.player.movement.setPosition(x, y, 'right');
        this.cameraMgr.snapTo(this.player.movement.state.worldX, this.player.movement.state.worldY);
      },
    });

    // Update ambient tint slightly per region for cohesive atmosphere (still bright & colorful!)
    if (this.region.id === 'industrial') {
      const tint = this.add.rectangle(
        (this.region.width * T) / 2,
        (this.region.height * T) / 2,
        this.region.width * T,
        this.region.height * T,
        0x1d2630,
        0.1,
      );
      tint.setDepth(5000);
    }

    AudioManager.startMusic(this.region.id);
    GameManager.onSceneEntered(this.region);
    this.pushHUDPositions();

    this.events.once('shutdown', () => {
      this.cleanup();
    });
  }

  private spawnInteractableVisual(it: InteractableDef) {
    if (!it.spriteKey) return;
    if (GameManager.isCollected(it.id)) return;
    if (GameManager.isGateUnlocked(it.id)) return;

    const T = GAME_CONFIG.TILE_SIZE;
    let key = it.spriteKey;
    if (it.id === 'ind_generator' && GameManager.getFlags()['generator_powered']) {
      key = 'generator_on';
    }
    if (!this.textures.exists(key)) return;

    const wx = tileToWorldX(it.tileX);
    const wy = tileToWorldY(it.tileY);
    const sp = this.add.sprite(wx, wy, key);
    sp.setOrigin(0.5, 1.0);
    sp.setDepth(it.solid ? wy - 2 : wy - 14);
    this.interactableSprites.set(it.id, sp);
  }

  public refreshWorldState() {
    this.collision.updateState(new Set(GameManager.getUnlockedGates()), GameManager.getFlags());

    // Update interactable sprites (collected items disappear, unlocked gates open, generator lights up!)
    this.region.interactables.forEach((it) => {
      const existing = this.interactableSprites.get(it.id);
      if (GameManager.isCollected(it.id) || GameManager.isGateUnlocked(it.id)) {
        if (existing) {
          existing.destroy();
          this.interactableSprites.delete(it.id);
        }
        return;
      }
      if (it.id === 'ind_generator' && existing && GameManager.getFlags()['generator_powered']) {
        existing.setTexture('generator_on');
      }
    });
    this.pushHUDPositions();
  }

  private deployDecoy() {
    const st = this.player.movement.state;
    const vec = DIR_VECTORS[st.facing];
    let tx = st.tileX + vec.dx * 2;
    let ty = st.tileY + vec.dy * 2;
    if (!this.collision.canWalk(tx, ty)) {
      tx = st.tileX + vec.dx;
      ty = st.tileY + vec.dy;
    }
    if (!this.collision.canWalk(tx, ty)) {
      tx = st.tileX;
      ty = st.tileY;
    }

    if (this.decoySprite) this.decoySprite.destroy();
    const wx = tileToWorldX(tx);
    const wy = tileToWorldY(ty) - 10;
    this.decoySprite = this.add.sprite(wx, wy, 'decoy_ring');
    this.decoySprite.setDepth(wy + 5);
    this.decoyTarget = { x: tx, y: ty, remainingMs: GAME_CONFIG.DECOY_DURATION_MS };
    AudioManager.playDecoy();
  }

  private checkAutoPickups(tx: number, ty: number) {
    const item = this.region.interactables.find(
      (it) =>
        it.kind === 'pickup' &&
        !GameManager.isCollected(it.id) &&
        it.tileX === tx &&
        it.tileY === ty,
    );
    if (item) {
      GameManager.interactWithObject(item);
      this.refreshWorldState();
    }
  }

  private findNearbyInteractable():
    | { type: 'npc'; npc: NPCEntity; label: string }
    | { type: 'obj'; obj: InteractableDef; label: string }
    | null {
    const st = this.player.movement.state;
    const vec = DIR_VECTORS[st.facing];
    const frontX = st.tileX + vec.dx;
    const frontY = st.tileY + vec.dy;

    // 1. Check NPC directly in front, then adjacent
    const frontNpc = this.npcs.find((n) => n.def.tileX === frontX && n.def.tileY === frontY);
    if (frontNpc) {
      return { type: 'npc', npc: frontNpc, label: `کلید E · گفت‌وگو با ${frontNpc.def.name}` };
    }
    const adjNpc = this.npcs.find((n) => manhattanDist(st.tileX, st.tileY, n.def.tileX, n.def.tileY) === 1);
    if (adjNpc) {
      return { type: 'npc', npc: adjNpc, label: `کلید E · گفت‌وگو با ${adjNpc.def.name}` };
    }

    // 2. Check interactable directly in front, then under feet, then adjacent
    const validObjs = this.region.interactables.filter(
      (it) => !GameManager.isCollected(it.id) && !GameManager.isGateUnlocked(it.id),
    );
    const frontObj = validObjs.find((it) => it.tileX === frontX && it.tileY === frontY);
    if (frontObj) {
      return { type: 'obj', obj: frontObj, label: `کلید E · ${frontObj.name}` };
    }
    const selfObj = validObjs.find((it) => it.tileX === st.tileX && it.tileY === st.tileY);
    if (selfObj) {
      return { type: 'obj', obj: selfObj, label: `کلید E · ${selfObj.name}` };
    }
    const adjObj = validObjs.find(
      (it) => manhattanDist(st.tileX, st.tileY, it.tileX, it.tileY) === 1 && it.kind !== 'pickup',
    );
    if (adjObj) {
      return { type: 'obj', obj: adjObj, label: `کلید E · ${adjObj.name}` };
    }

    return null;
  }

  update(_time: number, rawDt: number) {
    const dtMs = Math.min(rawDt, 50);

    // Pause simulation cleanly while modals/dialogue/menu are open
    if (GameManager.isGameplayBlocked()) {
      this.player.syncVisuals(0, GameManager.isShieldActive(), false);
      return;
    }

    GameManager.tickTimers(dtMs);

    // Decoy timer & subtle pulse
    if (this.decoyTarget) {
      this.decoyTarget.remainingMs -= dtMs;
      if (this.decoySprite) {
        const s = 1 + Math.sin(this.highlightTime / 140) * 0.25;
        this.decoySprite.setScale(s);
      }
      if (this.decoyTarget.remainingMs <= 0) {
        this.decoyTarget = null;
        this.decoySprite?.destroy();
        this.decoySprite = null;
      }
    }

    // 1. Update Player discrete grid movement
    const heldDir = this.inputMgr.getHeldDirection();
    const stepMs = GameManager.getStepDurationMs();
    const moveRes = this.player.movement.update(dtMs, heldDir, stepMs, (tx, ty) => {
      // Prevent walking onto an occupied NPC tile
      return this.collision.canWalk(tx, ty);
    });

    this.player.syncVisuals(dtMs, GameManager.isShieldActive(), moveRes.substepChanged);

    // 2. Integer-snapped Camera Tracking (NO lerp!)
    this.cameraMgr.snapTo(this.player.movement.state.worldX, this.player.movement.state.worldY);

    // 3. Check Nearby Interactable & Interaction Key (E)
    const nearby = this.findNearbyInteractable();
    const nearbyPrompt = nearby?.label ?? null;
    if (nearbyPrompt !== this.lastNearbyKey) {
      this.lastNearbyKey = nearbyPrompt;
      GameManager.setNearbyPrompt(nearbyPrompt);
    }

    if (this.inputMgr.consumeInteract() && nearby) {
      if (nearby.type === 'npc') {
        nearby.npc.faceDirection(
          directionBetween(
            nearby.npc.def.tileX,
            nearby.npc.def.tileY,
            this.player.movement.state.tileX,
            this.player.movement.state.tileY,
          ),
        );
        GameManager.talkToNPC(nearby.npc.def);
      } else {
        GameManager.interactWithObject(nearby.obj);
        this.refreshWorldState();
      }
    }

    // 4. Update NPCs & active Quest Marker
    const activeQuest = GameManager.getActiveQuest();
    const questTarget =
      activeQuest && activeQuest.regionId === this.region.id ? activeQuest.targetMarker : undefined;

    this.npcs.forEach((n) => {
      const isTarget =
        Boolean(questTarget) &&
        manhattanDist(n.def.tileX, n.def.tileY, questTarget!.x, questTarget!.y) <= 2;
      n.update(dtMs, isTarget);
    });

    // Subtle ground highlight at quest target
    this.highlightTime += dtMs;
    this.questHighlight.clear();
    if (questTarget) {
      const cx = tileToWorldX(questTarget.x);
      const cy = tileToWorldY(questTarget.y) - 16;
      const pulse = Math.round(Math.sin(this.highlightTime / 260) * 2);
      this.questHighlight.lineStyle(2, 0xfbbf24, 0.72);
      this.questHighlight.strokeRect(cx - 14 - pulse, cy - 14 - pulse, 28 + pulse * 2, 28 + pulse * 2);
    }

    // 5. Update Infected Human AI (with occupied tile tracking to avoid stacking)
    const occupied = new Set<string>();
    this.infected.forEach((inf) => {
      occupied.add(`${inf.movement.state.tileX},${inf.movement.state.tileY}`);
      if (inf.movement.state.isMoving) {
        occupied.add(`${inf.movement.state.targetTileX},${inf.movement.state.targetTileY}`);
      }
    });

    const pTileX = this.player.movement.state.tileX;
    const pTileY = this.player.movement.state.tileY;
    const grid = this.collision.getGrid();

    this.infected.forEach((inf) => {
      // Remove self briefly from occupied set so AI can pick adjacent tile
      const selfKey = `${inf.movement.state.tileX},${inf.movement.state.tileY}`;
      occupied.delete(selfKey);

      inf.update(
        dtMs,
        pTileX,
        pTileY,
        grid,
        this.decoyTarget ? { x: this.decoyTarget.x, y: this.decoyTarget.y } : null,
        occupied,
      );

      occupied.add(`${inf.movement.state.tileX},${inf.movement.state.tileY}`);

      // Check contact with player (non-graphic hearts + invulnerability window!)
      const dist = manhattanDist(
        inf.movement.state.tileX,
        inf.movement.state.tileY,
        pTileX,
        pTileY,
      );
      if (dist === 0 && this.player.invulnMs <= 0 && !GameManager.isShieldActive()) {
        this.player.invulnMs = GAME_CONFIG.INVULN_DURATION_MS;
        GameManager.damagePlayer(inf.profile.damage);
      }
    });

    // 6. Throttled HUD position sync for minimap (every 180ms — keeps React zero-lag!)
    this.hudSyncTimer += dtMs;
    if (this.hudSyncTimer >= 180) {
      this.hudSyncTimer = 0;
      this.pushHUDPositions();
    }
  }

  private pushHUDPositions() {
    GameManager.updateWorldSnapshot({
      mapWidth: this.region.width,
      mapHeight: this.region.height,
      infectedPositions: this.infected.map((i) => ({
        x: i.movement.state.tileX,
        y: i.movement.state.tileY,
        alert: i.brain.state === 'CHASE' || i.brain.state === 'DETECT',
      })),
      npcPositions: this.npcs.map((n) => ({
        x: n.def.tileX,
        y: n.def.tileY,
        name: n.def.name,
      })),
      interactableMarkers: this.region.interactables
        .filter((it) => !GameManager.isCollected(it.id) && !GameManager.isGateUnlocked(it.id))
        .map((it) => ({ x: it.tileX, y: it.tileY, kind: it.kind })),
    });
  }

  private cleanup() {
    this.player?.destroy();
    this.infected.forEach((i) => i.destroy());
    this.npcs.forEach((n) => n.destroy());
    this.interactableSprites.forEach((s) => s.destroy());
    this.interactableSprites.clear();
    this.decoySprite?.destroy();
  }
}
