/**
 * Validates generated sprite sheet dimensions, frame alignment, and alpha transparency
 * before registering animations inside Phaser.
 */
export interface SpriteSheetReport {
  key: string;
  width: number;
  height: number;
  frameWidth: number;
  frameHeight: number;
  cols: number;
  rows: number;
  hasTransparency: boolean;
  valid: boolean;
}

export function validateSpriteSheetCanvas(
  key: string,
  canvas: HTMLCanvasElement,
  frameWidth: number,
  frameHeight: number,
): SpriteSheetReport {
  const width = canvas.width;
  const height = canvas.height;
  const cols = Math.floor(width / frameWidth);
  const rows = Math.floor(height / frameHeight);

  let hasTransparency = false;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sample = ctx.getImageData(0, 0, Math.min(width, 32), Math.min(height, 32)).data;
    for (let i = 3; i < sample.length; i += 4) {
      if (sample[i] === 0) {
        hasTransparency = true;
        break;
      }
    }
  }

  return {
    key,
    width,
    height,
    frameWidth,
    frameHeight,
    cols,
    rows,
    hasTransparency,
    valid: cols > 0 && rows > 0 && width % frameWidth === 0 && height % frameHeight === 0,
  };
}
