import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    // Keep lightweight dark backdrop while high-fidelity React title key art renders cleanly above
    this.cameras.main.setBackgroundColor('#0e1419');
  }
}
