import { Direction } from '../data/types';
import { GAME_CONFIG } from '../GameConfig';
import { DIR_VECTORS, tileToWorldX, tileToWorldY } from '../utils/grid';

export interface StepState {
  tileX: number;
  tileY: number;
  targetTileX: number;
  targetTileY: number;
  facing: Direction;
  isMoving: boolean;
  substepIndex: number; // 0..SUBSTEPS_PER_TILE-1
  substepElapsedMs: number;
  worldX: number;
  worldY: number;
}

/**
 * Strictly discrete classic retro tile-by-tile movement engine.
 * - Zero diagonal movement
 * - Zero float lerp or drifting
 * - Integer pixel snaps at every sub-step
 * - Completes current tile step cleanly when key is released
 */
export class MovementSystem {
  public state: StepState;
  public onStepCompleted?: (tileX: number, tileY: number) => void;
  public onStepStarted?: (facing: Direction) => void;

  constructor(startTileX: number, startTileY: number, facing: Direction = 'right') {
    this.state = {
      tileX: startTileX,
      tileY: startTileY,
      targetTileX: startTileX,
      targetTileY: startTileY,
      facing,
      isMoving: false,
      substepIndex: 0,
      substepElapsedMs: 0,
      worldX: tileToWorldX(startTileX),
      worldY: tileToWorldY(startTileY),
    };
  }

  public setPosition(tileX: number, tileY: number, facing?: Direction) {
    this.state.tileX = tileX;
    this.state.tileY = tileY;
    this.state.targetTileX = tileX;
    this.state.targetTileY = tileY;
    if (facing) this.state.facing = facing;
    this.state.isMoving = false;
    this.state.substepIndex = 0;
    this.state.substepElapsedMs = 0;
    this.state.worldX = tileToWorldX(tileX);
    this.state.worldY = tileToWorldY(tileY);
  }

  public update(
    dtMs: number,
    heldDirection: Direction | null,
    stepDurationMs: number,
    canWalk: (tx: number, ty: number) => boolean,
  ): { movedThisFrame: boolean; substepChanged: boolean } {
    const substeps = GAME_CONFIG.SUBSTEPS_PER_TILE;
    const perSubstepMs = Math.max(18, Math.round(stepDurationMs / substeps));
    let substepChanged = false;

    if (!this.state.isMoving) {
      if (heldDirection) {
        this.state.facing = heldDirection;
        const vec = DIR_VECTORS[heldDirection];
        const nextX = this.state.tileX + vec.dx;
        const nextY = this.state.tileY + vec.dy;
        if (canWalk(nextX, nextY)) {
          this.state.targetTileX = nextX;
          this.state.targetTileY = nextY;
          this.state.isMoving = true;
          this.state.substepIndex = 0;
          this.state.substepElapsedMs = 0;
          this.applyIntegerSnap();
          this.onStepStarted?.(heldDirection);
          substepChanged = true;
        }
      }
      return { movedThisFrame: this.state.isMoving, substepChanged };
    }

    // Advance discrete integer sub-step
    this.state.substepElapsedMs += dtMs;
    if (this.state.substepElapsedMs >= perSubstepMs) {
      this.state.substepElapsedMs -= perSubstepMs;
      this.state.substepIndex++;
      substepChanged = true;

      if (this.state.substepIndex >= substeps) {
        // Snap exactly onto target grid tile
        this.state.tileX = this.state.targetTileX;
        this.state.tileY = this.state.targetTileY;
        this.state.isMoving = false;
        this.state.substepIndex = 0;
        this.state.substepElapsedMs = 0;
        this.state.worldX = tileToWorldX(this.state.tileX);
        this.state.worldY = tileToWorldY(this.state.tileY);
        this.onStepCompleted?.(this.state.tileX, this.state.tileY);
        return { movedThisFrame: false, substepChanged: true };
      }

      this.applyIntegerSnap();
    }

    return { movedThisFrame: true, substepChanged };
  }

  private applyIntegerSnap() {
    const startX = tileToWorldX(this.state.tileX);
    const startY = tileToWorldY(this.state.tileY);
    const endX = tileToWorldX(this.state.targetTileX);
    const endY = tileToWorldY(this.state.targetTileY);
    const stepFrac = (this.state.substepIndex + 1) / GAME_CONFIG.SUBSTEPS_PER_TILE;
    // Strict integer pixel coordinates — no decimal placement
    this.state.worldX = Math.round(startX + (endX - startX) * stepFrac);
    this.state.worldY = Math.round(startY + (endY - startY) * stepFrac);
  }
}
