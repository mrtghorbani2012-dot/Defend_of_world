import Phaser from 'phaser';
import { Direction, NPCDef } from '../data/types';
import { AnimationSystem } from '../systems/AnimationSystem';
import { tileToWorldX, tileToWorldY } from '../utils/grid';

export class NPCEntity {
  public def: NPCDef;
  public sprite: Phaser.GameObjects.Sprite;
  public marker: Phaser.GameObjects.Graphics;
  public anim: AnimationSystem;
  private markerTime = 0;

  constructor(scene: Phaser.Scene, def: NPCDef) {
    this.def = def;
    const textureKey = `npc_${def.kind}`;
    const wx = tileToWorldX(def.tileX);
    const wy = tileToWorldY(def.tileY);

    this.sprite = scene.add.sprite(wx, wy, textureKey, 0);
    this.sprite.setOrigin(0.5, 1.0);
    this.sprite.setDepth(wy);

    this.marker = scene.add.graphics();
    this.marker.setDepth(wy + 40);

    this.anim = new AnimationSystem(this.sprite, textureKey, def.facing);
  }

  public faceDirection(dir: Direction) {
    this.anim.playIdle(dir);
  }

  public update(dtMs: number, isQuestTarget: boolean) {
    this.markerTime += dtMs;
    this.marker.clear();
    if (isQuestTarget) {
      const bob = Math.round(Math.sin(this.markerTime / 240) * 2);
      const wx = Math.round(this.sprite.x);
      const wy = Math.round(this.sprite.y - 54 + bob);
      this.marker.setPosition(wx, wy);
      // Golden diamond quest indicator (pixel crisp)
      this.marker.fillStyle(0x1f1910, 0.92);
      this.marker.fillRect(-5, -5, 10, 10);
      this.marker.fillStyle(0xfbbf24, 1);
      this.marker.fillRect(-3, -3, 6, 6);
      this.marker.fillStyle(0xfef08a, 1);
      this.marker.fillRect(-1, -3, 2, 2);
    }
  }

  public destroy() {
    this.sprite.destroy();
    this.marker.destroy();
  }
}
