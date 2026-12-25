import Phaser from 'phaser';
import { InfectedSpawn } from '../data/types';
import { MovementSystem } from '../systems/MovementSystem';
import { AnimationSystem } from '../systems/AnimationSystem';
import {
  createInfectedBrain,
  decideNextInfectedMove,
  INFECTED_PROFILES,
  InfectedBrain,
  InfectedAIProfile,
} from '../systems/EnemyAISystem';
import { directionBetween, tileToWorldX, tileToWorldY } from '../utils/grid';

export class InfectedEntity {
  public id: string;
  public sprite: Phaser.GameObjects.Sprite;
  public alertIcon: Phaser.GameObjects.Graphics;
  public movement: MovementSystem;
  public anim: AnimationSystem;
  public brain: InfectedBrain;
  public profile: InfectedAIProfile;

  constructor(scene: Phaser.Scene, spawn: InfectedSpawn) {
    this.id = spawn.id;
    const textureKey = `infected_${spawn.variant}`;
    this.profile = INFECTED_PROFILES[spawn.variant];

    const wx = tileToWorldX(spawn.tileX);
    const wy = tileToWorldY(spawn.tileY);

    this.sprite = scene.add.sprite(wx, wy, textureKey, 0);
    this.sprite.setOrigin(0.5, 1.0);
    this.sprite.setDepth(wy);

    this.alertIcon = scene.add.graphics();
    this.alertIcon.setDepth(wy + 30);
    this.alertIcon.setVisible(false);

    this.movement = new MovementSystem(spawn.tileX, spawn.tileY, 'down');
    this.anim = new AnimationSystem(this.sprite, textureKey, 'down');
    this.brain = createInfectedBrain(spawn.tileX, spawn.tileY, spawn.patrolRadius);

    this.movement.onStepStarted = (dir) => {
      this.anim.toggleStride();
      this.anim.setStepFrame(dir, 0);
    };
  }

  public update(
    dtMs: number,
    playerX: number,
    playerY: number,
    grid: boolean[][],
    decoyTarget: { x: number; y: number } | null,
    occupiedKeys: Set<string>,
  ) {
    const st = this.movement.state;
    let substepChanged = false;

    if (!st.isMoving) {
      const decision = decideNextInfectedMove(
        this.brain,
        this.profile,
        st.tileX,
        st.tileY,
        playerX,
        playerY,
        grid,
        decoyTarget,
        dtMs,
        occupiedKeys,
      );
      if (decision) {
        const dir = directionBetween(st.tileX, st.tileY, decision.nextX, decision.nextY);
        const res = this.movement.update(dtMs, dir, this.profile.stepDurationMs, (tx, ty) => {
          return tx === decision.nextX && ty === decision.nextY;
        });
        substepChanged = res.substepChanged;
      }
    } else {
      const res = this.movement.update(dtMs, null, this.profile.stepDurationMs, () => false);
      substepChanged = res.substepChanged;
    }

    const wx = Math.round(this.movement.state.worldX);
    const wy = Math.round(this.movement.state.worldY);
    this.sprite.setPosition(wx, wy);
    this.sprite.setDepth(wy);

    if (this.movement.state.isMoving) {
      if (substepChanged) {
        this.anim.setStepFrame(this.movement.state.facing, this.movement.state.substepIndex);
      }
    } else {
      this.anim.playIdle(this.movement.state.facing);
    }

    // Crisp non-text alert icon above infected when detecting/chasing/searching
    const isAlert = this.brain.state === 'DETECT' || this.brain.state === 'CHASE';
    const isSearching = this.brain.state === 'SEARCH';
    this.alertIcon.clear();
    if (isAlert || isSearching) {
      this.alertIcon.setVisible(true);
      this.alertIcon.setPosition(wx, wy - 52);
      this.alertIcon.setDepth(wy + 30);
      const col = isAlert ? 0xef4444 : 0xf59e0b;
      this.alertIcon.fillStyle(0x14181c, 0.9);
      this.alertIcon.fillRect(-5, -10, 10, 14);
      this.alertIcon.fillStyle(col, 1);
      this.alertIcon.fillRect(-2, -8, 4, 7);
      this.alertIcon.fillRect(-2, 1, 4, 2);
    } else {
      this.alertIcon.setVisible(false);
    }
  }

  public destroy() {
    this.sprite.destroy();
    this.alertIcon.destroy();
  }
}
