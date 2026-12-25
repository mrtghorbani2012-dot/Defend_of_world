import Phaser from 'phaser';
import { Direction } from './data/types';
import { generateAllPixelAssets } from './systems/ProceduralPixelArt';

const DIR_ROW: Record<Direction, number> = {
  down: 0,
  left: 1,
  right: 2,
  up: 3,
};

export function registerCharacterAnimations(
  scene: Phaser.Scene,
  textureKey: string,
  frameRate = 8,
) {
  const dirs: Direction[] = ['down', 'left', 'right', 'up'];
  dirs.forEach((dir) => {
    const row = DIR_ROW[dir];
    const base = row * 4;
    const walkKey = `${textureKey}_walk_${dir}`;
    const idleKey = `${textureKey}_idle_${dir}`;

    if (!scene.anims.exists(walkKey)) {
      // Real alternating leg frames: stepA (col 1) -> idle (col 0) -> stepB (col 3) -> idle2 (col 2)
      scene.anims.create({
        key: walkKey,
        frames: [
          { key: textureKey, frame: base + 1 },
          { key: textureKey, frame: base + 0 },
          { key: textureKey, frame: base + 3 },
          { key: textureKey, frame: base + 2 },
        ],
        frameRate,
        repeat: -1,
      });
    }

    if (!scene.anims.exists(idleKey)) {
      scene.anims.create({
        key: idleKey,
        frames: [
          { key: textureKey, frame: base + 0 },
          { key: textureKey, frame: base + 2 },
        ],
        frameRate: 1.6,
        repeat: -1,
      });
    }
  });
}

export class AssetManager {
  private static initialized = false;

  public static loadAll(scene: Phaser.Scene) {
    generateAllPixelAssets(scene);
    registerCharacterAnimations(scene, 'player_sheet', 9);
    registerCharacterAnimations(scene, 'infected_normal', 5);
    registerCharacterAnimations(scene, 'infected_fast', 7);
    registerCharacterAnimations(scene, 'infected_tank', 4);
    registerCharacterAnimations(scene, 'infected_special', 6);
    registerCharacterAnimations(scene, 'npc_survivor', 3);
    registerCharacterAnimations(scene, 'npc_elder', 2);
    registerCharacterAnimations(scene, 'npc_merchant', 2);
    registerCharacterAnimations(scene, 'npc_mechanic', 3);
    registerCharacterAnimations(scene, 'npc_doctor', 2);
    registerCharacterAnimations(scene, 'npc_staff', 2);
    AssetManager.initialized = true;
  }

  public static isReady(): boolean {
    return AssetManager.initialized;
  }

  public static reset() {
    AssetManager.initialized = false;
  }
}
