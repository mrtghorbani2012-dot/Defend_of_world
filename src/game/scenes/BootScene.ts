import Phaser from 'phaser';
import { AssetManager } from '../AssetManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    AssetManager.loadAll(this);
    this.scene.start('MenuScene');
  }
}
