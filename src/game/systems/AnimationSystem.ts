import Phaser from 'phaser';
import { Direction } from '../data/types';

/**
 * Decoupled animation controller guaranteeing legs switch frames genuinely on every
 * tile step and snap cleanly to idle pose when standing still.
 */
export class AnimationSystem {
  private sprite: Phaser.GameObjects.Sprite;
  private textureKey: string;
  private currentDir: Direction = 'down';
  private walkToggle = false;

  constructor(sprite: Phaser.GameObjects.Sprite, textureKey: string, initialDir: Direction = 'down') {
    this.sprite = sprite;
    this.textureKey = textureKey;
    this.currentDir = initialDir;
    this.playIdle(initialDir);
  }

  public playIdle(dir: Direction) {
    this.currentDir = dir;
    const key = `${this.textureKey}_idle_${dir}`;
    if (this.sprite.anims.currentAnim?.key !== key) {
      this.sprite.play(key, true);
    }
  }

  /**
   * Explicitly drives alternating walk frames in lockstep with discrete grid steps
   * so feet NEVER stay frozen while walking.
   */
  public setStepFrame(dir: Direction, substepIndex: number) {
    this.currentDir = dir;
    const rowMap: Record<Direction, number> = { down: 0, left: 1, right: 2, up: 3 };
    const base = rowMap[dir] * 4;
    // substepIndex: 0 -> stepA(1), 1 -> neutral(0), 2 -> stepB(3), 3 -> neutral(2)
    // Flip stride leg on alternate tiles for true continuous walk cycle
    let col = 0;
    if (substepIndex === 0) {
      col = this.walkToggle ? 3 : 1;
    } else if (substepIndex === 1) {
      col = 0;
    } else if (substepIndex === 2) {
      col = this.walkToggle ? 1 : 3;
    } else {
      col = 2;
    }
    this.sprite.anims.stop();
    this.sprite.setFrame(base + col);
  }

  public toggleStride() {
    this.walkToggle = !this.walkToggle;
  }

  public getDirection(): Direction {
    return this.currentDir;
  }
}
