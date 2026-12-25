import Phaser from 'phaser';
import { Direction } from '../data/types';
import { MovementSystem } from '../systems/MovementSystem';
import { AnimationSystem } from '../systems/AnimationSystem';
import { tileToWorldX, tileToWorldY } from '../utils/grid';

export class PlayerEntity {
  public sprite: Phaser.GameObjects.Sprite;
  public shieldRing: Phaser.GameObjects.Graphics;
  public movement: MovementSystem;
  public anim: AnimationSystem;
  public invulnMs = 0;

  constructor(scene: Phaser.Scene, tileX: number, tileY: number, facing: Direction = 'right') {
    const wx = tileToWorldX(tileX);
    const wy = tileToWorldY(tileY);

    this.sprite = scene.add.sprite(wx, wy, 'player_sheet', 0);
    this.sprite.setOrigin(0.5, 1.0);
    this.sprite.setDepth(wy);

    this.shieldRing = scene.add.graphics();
    this.shieldRing.setDepth(wy + 1);
    this.shieldRing.setVisible(false);

    this.movement = new MovementSystem(tileX, tileY, facing);
    this.anim = new AnimationSystem(this.sprite, 'player_sheet', facing);

    this.movement.onStepStarted = (dir) => {
      this.anim.toggleStride();
      this.anim.setStepFrame(dir, 0);
    };
  }

  public syncVisuals(dtMs: number, shieldActive: boolean, wasSubstepChanged: boolean) {
    const st = this.movement.state;
    const x = Math.round(st.worldX);
    const y = Math.round(st.worldY);
    this.sprite.setPosition(x, y);
    this.sprite.setDepth(y);

    if (st.isMoving) {
      if (wasSubstepChanged) {
        this.anim.setStepFrame(st.facing, st.substepIndex);
      }
    } else {
      this.anim.playIdle(st.facing);
    }

    // Invulnerability blink feedback
    if (this.invulnMs > 0) {
      this.invulnMs = Math.max(0, this.invulnMs - dtMs);
      this.sprite.setAlpha(Math.floor(this.invulnMs / 90) % 2 === 0 ? 0.45 : 1);
    } else {
      this.sprite.setAlpha(1);
    }

    // Fictional energy shield ring
    this.shieldRing.clear();
    if (shieldActive) {
      this.shieldRing.setVisible(true);
      this.shieldRing.setPosition(x, y - 16);
      this.shieldRing.setDepth(y + 2);
      this.shieldRing.lineStyle(2, 0x5eead4, 0.85);
      this.shieldRing.strokeCircle(0, 0, 18);
      this.shieldRing.fillStyle(0x2dd4bf, 0.14);
      this.shieldRing.fillCircle(0, 0, 18);
    } else {
      this.shieldRing.setVisible(false);
    }
  }

  public destroy() {
    this.sprite.destroy();
    this.shieldRing.destroy();
  }
}
