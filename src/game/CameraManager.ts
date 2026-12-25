import Phaser from 'phaser';
import { GAME_CONFIG } from './GameConfig';

/**
 * Pixel-locked integer camera manager.
 * Zero lerp, zero smooth damping, zero sub-pixel jitter.
 */
export class CameraManager {
  private camera: Phaser.Cameras.Scene2D.Camera;
  private mapPixelW: number;
  private mapPixelH: number;

  constructor(scene: Phaser.Scene, mapWidthTiles: number, mapHeightTiles: number) {
    this.camera = scene.cameras.main;
    this.mapPixelW = mapWidthTiles * GAME_CONFIG.TILE_SIZE;
    this.mapPixelH = mapHeightTiles * GAME_CONFIG.TILE_SIZE;
    this.camera.setBounds(0, 0, this.mapPixelW, this.mapPixelH);
    this.camera.setRoundPixels(true);
    this.camera.setZoom(1);
  }

  public snapTo(worldX: number, worldY: number) {
    const viewW = GAME_CONFIG.INTERNAL_WIDTH;
    const viewH = GAME_CONFIG.INTERNAL_HEIGHT;
    const targetX = Math.round(worldX - viewW / 2);
    const targetY = Math.round(worldY - viewH / 2);
    const clampedX = Math.max(0, Math.min(Math.max(0, this.mapPixelW - viewW), targetX));
    const clampedY = Math.max(0, Math.min(Math.max(0, this.mapPixelH - viewH), targetY));
    this.camera.setScroll(clampedX, clampedY);
  }
}
