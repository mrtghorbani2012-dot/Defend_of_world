import { GAME_CONFIG } from './GameConfig';
import { RegionId } from './data/types';

export interface CheckpointState {
  regionId: RegionId;
  interiorId: string | null;
  x: number;
  z: number;
  yaw: number;
}

/**
 * Independent Retry & Checkpoint manager.
 * - Default 3 retries (configurable in Settings: 1..5).
 * - Each defeat strictly consumes exactly 1 retry.
 * - Restores player to the last safe Checkpoint without wiping completed quests,
 *   solved puzzles, collected key items, or consumed NPC support!
 */
export class RetryManager {
  private maxRetries: number;
  private retriesLeft: number;
  private checkpoint: CheckpointState;
  private deathInProgress = false;

  constructor(defaultMaxRetries = 3) {
    this.maxRetries = Math.max(1, Math.min(5, defaultMaxRetries));
    this.retriesLeft = this.maxRetries;
    this.checkpoint = {
      regionId: 'residential',
      interiorId: null,
      x: 6,
      z: 24,
      yaw: -Math.PI / 2,
    };
  }

  public reset(maxRetries?: number) {
    if (typeof maxRetries === 'number') {
      this.maxRetries = Math.max(1, Math.min(5, maxRetries));
    }
    this.retriesLeft = this.maxRetries;
    this.deathInProgress = false;
  }

  public setMaxRetries(value: number) {
    const clamped = Math.max(1, Math.min(5, Math.round(value)));
    const delta = clamped - this.maxRetries;
    this.maxRetries = clamped;
    this.retriesLeft = Math.max(0, Math.min(this.maxRetries, this.retriesLeft + Math.max(0, delta)));
  }

  public getMaxRetries(): number {
    return this.maxRetries;
  }

  public getRetriesLeft(): number {
    return this.retriesLeft;
  }

  public setState(maxRetries: number, retriesLeft: number, checkpoint?: CheckpointState) {
    this.maxRetries = Math.max(1, Math.min(5, maxRetries));
    this.retriesLeft = Math.max(0, Math.min(this.maxRetries, retriesLeft));
    if (checkpoint) {
      this.checkpoint = { ...checkpoint };
    }
    this.deathInProgress = false;
  }

  public setCheckpoint(cp: CheckpointState) {
    this.checkpoint = { ...cp };
  }

  public getCheckpoint(): CheckpointState {
    return { ...this.checkpoint };
  }

  /**
   * Atomically consumes 1 retry on defeat. Returns whether retries remain.
   */
  public consumeRetry(): { canRetry: boolean; retriesLeft: number; checkpoint: CheckpointState } {
    if (this.deathInProgress) {
      return {
        canRetry: this.retriesLeft > 0,
        retriesLeft: this.retriesLeft,
        checkpoint: { ...this.checkpoint },
      };
    }
    this.deathInProgress = true;
    this.retriesLeft = Math.max(0, this.retriesLeft - 1);
    return {
      canRetry: this.retriesLeft > 0,
      retriesLeft: this.retriesLeft,
      checkpoint: { ...this.checkpoint },
    };
  }

  public finishRecovery() {
    this.deathInProgress = false;
  }

  public getSnapshot() {
    return {
      maxRetries: this.maxRetries,
      retriesLeft: this.retriesLeft,
      checkpoint: { ...this.checkpoint },
      saveKey: GAME_CONFIG.SAVE_KEY,
    };
  }
}
