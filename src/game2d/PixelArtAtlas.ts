/**
 * Crisp 16-bit / 32-bit fine pixel-art procedural atlas.
 *
 * All tiles are authored at native 32x32 pixel resolution and rendered at 2x
 * nearest-neighbor scale (64x64 CSS px) so every shingle, brick, grass tuft,
 * cobblestone, and lantern looks sharp and hand-crafted — matching the warm,
 * sunlit village aesthetic of the reference artwork with zero blurry pixels.
 */

export const OUTLINE = '#2a221b';
export const OUTLINE_SOFT = '#3d3026';

export function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function hashXY(x: number, y: number, salt = 0): number {
  return seeded(x * 73.17 + y * 151.91 + salt * 31.37);
}

export function makePixelCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, col: string, w = 1, h = 1) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function pOutlineRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  outline = OUTLINE,
) {
  ctx.fillStyle = outline;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  ctx.fillStyle = fill;
  ctx.fillRect(Math.floor(x) + 1, Math.floor(y) + 1, Math.floor(w) - 2, Math.floor(h) - 2);
}

export class PixelArtAtlas {
  private cache = new Map<string, HTMLCanvasElement>();

  // ===========================================================================
  // TERRAIN TILES (32x32 native pixel art, 4 variants for organic variety)
  // ===========================================================================
  public getTerrainTile(code: number, variant = 0): HTMLCanvasElement {
    const v = variant & 3;
    const key = `t_${code}_${v}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    let c: HTMLCanvasElement;
    switch (code) {
      case 0:
        c = this.buildGrass(v, false);
        break;
      case 1:
        c = this.buildGrass(v, true);
        break;
      case 2:
        c = this.buildSandyDirt(v);
        break;
      case 3:
        c = this.buildCobblestone(v);
        break;
      case 5:
        c = this.buildWater(v);
        break;
      case 6:
        c = this.buildAsphalt(v, false);
        break;
      case 7:
        c = this.buildAsphalt(v, true);
        break;
      case 8:
        c = this.buildConcrete(v, false);
        break;
      case 9:
        c = this.buildGravel(v);
        break;
      case 10:
        c = this.buildBridgeDeck(v);
        break;
      case 11:
        c = this.buildHazard(v);
        break;
      case 12:
        c = this.buildCourtyardStone(v);
        break;
      case 13:
        c = this.buildCeramicTile(v, '#e8e5d8', '#cfd0c0', '#f6f3ea');
        break;
      case 14:
        c = this.buildCeramicTile(v, '#d7e7dc', '#b8cfc0', '#edf6ef');
        break;
      case 15:
        c = this.buildCeramicTile(v, '#cfe3ea', '#adc7d1', '#e8f4f8');
        break;
      case 16:
        c = this.buildCeramicTile(v, '#ebe3cf', '#d2c7ae', '#f6f1e3');
        break;
      case 17:
        c = this.buildWoodPlanks(v, false);
        break;
      case 18:
        c = this.buildForestHedge(v);
        break;
      case 19:
        c = this.buildHospitalWall(v, true);
        break;
      case 20:
        c = this.buildHospitalWall(v, false);
        break;
      default:
        c = this.buildGrass(v, false);
    }
    this.cache.set(key, c);
    return c;
  }

  public getFloorTheme(theme: 'wood' | 'warm_wood' | 'tile' | 'shop'): HTMLCanvasElement {
    const key = `fl_${theme}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    let c: HTMLCanvasElement;
    if (theme === 'warm_wood') c = this.buildWoodPlanks(0, true);
    else if (theme === 'tile') c = this.buildCeramicTile(0, '#ebe0cb', '#cfc1a6', '#f6efe1');
    else if (theme === 'shop') c = this.buildConcrete(1, true);
    else c = this.buildWoodPlanks(1, false);
    this.cache.set(key, c);
    return c;
  }

  // Sunlit spring village grass matching Reference Image 1 (#8dc43f / #78b032 / #a3d452)
  private buildGrass(v: number, withFlowers: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#8dc43f', 32, 32);

    // Subtle organic sun & shade speckles (ordered dithering feel)
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const n = hashXY(x, y, v * 17 + 1);
        const wave = Math.sin((x + v * 7) * 0.25) * Math.cos((y + v * 5) * 0.25);
        if (wave > 0.35 && n > 0.55) px(ctx, x, y, '#9fd14d');
        else if (wave < -0.35 && n > 0.45) px(ctx, x, y, '#7bb333');
        else if (n > 0.91) px(ctx, x, y, '#70a62b');
      }
    }

    // Crisp tiny grass blade tufts
    const tuftCount = 6 + (v % 3);
    for (let i = 0; i < tuftCount; i++) {
      const tx = 2 + Math.floor(seeded(v * 31 + i * 11.3) * 26);
      const ty = 3 + Math.floor(seeded(v * 19 + i * 17.7) * 26);
      px(ctx, tx, ty, '#5b8f26', 1, 2);
      px(ctx, tx + 1, ty + 1, '#5b8f26', 1, 1);
      px(ctx, tx + 2, ty - 1, '#669e2c', 1, 2);
      px(ctx, tx + 1, ty - 1, '#a9da58', 1, 1);
    }

    // Tiny clover / pebble accents
    if (v === 2 && !withFlowers) {
      const rx = 10 + Math.floor(seeded(v * 7) * 12);
      const ry = 10 + Math.floor(seeded(v * 13) * 12);
      px(ctx, rx, ry, '#9e9788', 2, 1);
      px(ctx, rx + 1, ry + 1, '#756f62', 2, 1);
    }

    if (withFlowers) {
      const palettes = [
        ['#fff8d6', '#f2bc3f'],
        ['#ff9eb0', '#f7d95c'],
        ['#99d9ff', '#fff7d1'],
        ['#ffd35c', '#c96f24'],
      ];
      for (let i = 0; i < 4; i++) {
        const fx = 3 + Math.floor(seeded(v * 41 + i * 23.1) * 24);
        const fy = 3 + Math.floor(seeded(v * 53 + i * 19.3) * 24);
        const [pet, mid] = palettes[(i + v) % palettes.length];
        px(ctx, fx, fy - 1, pet);
        px(ctx, fx - 1, fy, pet);
        px(ctx, fx + 1, fy, pet);
        px(ctx, fx, fy + 1, pet);
        px(ctx, fx, fy, mid);
        px(ctx, fx, fy + 2, '#548524');
      }
    }
    return c;
  }

  // Warm sandy village dirt path (#dfcb92 / #c8b074)
  private buildSandyDirt(v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#dfcb92', 32, 32);

    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const n = hashXY(x, y, v * 29 + 5);
        if (n > 0.86) px(ctx, x, y, '#c8b074');
        else if (n > 0.78) px(ctx, x, y, '#ecdda8');
        else if (n < 0.04) px(ctx, x, y, '#b59a60');
      }
    }

    // Small warm flat stones nestled in the dirt
    const stoneCount = 2 + (v % 2);
    for (let i = 0; i < stoneCount; i++) {
      const sx = 3 + Math.floor(seeded(v * 17 + i * 13.7) * 22);
      const sy = 3 + Math.floor(seeded(v * 23 + i * 19.1) * 22);
      px(ctx, sx, sy + 1, '#b59a60', 4, 2);
      px(ctx, sx, sy, '#c9b99a', 3, 2);
      px(ctx, sx + 1, sy, '#ded2b8', 2, 1);
    }
    return c;
  }

  // Irregular hand-laid cobblestone matching Reference Image 1 (#9a8f7b / #b2a690 / #5e5446)
  private buildCobblestone(v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    // Warm mortar base
    px(ctx, 0, 0, '#6e6452', 32, 32);

    // Light warm sand peeking between cobbles
    for (let i = 0; i < 26; i++) {
      const gx = Math.floor(seeded(v * 13 + i * 5.7) * 32);
      const gy = Math.floor(seeded(v * 29 + i * 7.3) * 32);
      px(ctx, gx, gy, '#8e8068');
    }

    const stones = [
      [1, 1, 8, 6], [10, 1, 10, 7], [21, 1, 10, 6],
      [0, 8, 6, 7], [7, 9, 11, 6], [19, 8, 7, 7], [27, 8, 5, 7],
      [1, 16, 10, 7], [12, 16, 9, 7], [22, 16, 9, 7],
      [0, 24, 7, 7], [8, 24, 10, 7], [19, 24, 12, 7],
    ];

    stones.forEach(([sx, sy, sw, sh], idx) => {
      const j = (idx + v * 5) % 4;
      const mid = j === 0 ? '#9f947f' : j === 1 ? '#a89c86' : j === 2 ? '#918672' : '#b2a690';
      const hi = j === 2 ? '#b0a591' : '#c9bfa8';
      const shd = '#756a58';

      // Rounded stone pixel silhouette
      px(ctx, sx + 1, sy, '#52493b', sw - 2, sh);
      px(ctx, sx, sy + 1, '#52493b', sw, sh - 2);
      px(ctx, sx + 1, sy + 1, mid, sw - 2, sh - 2);
      px(ctx, sx + 1, sy + 1, hi, sw - 3, 1);
      px(ctx, sx + 1, sy + sh - 2, shd, sw - 2, 1);
      if (seeded(idx * 17 + v) > 0.6) {
        px(ctx, sx + Math.floor(sw / 2), sy + 2, '#867b67');
      }
    });
    return c;
  }

  private buildWater(v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#3689ab', 32, 32);
    for (let y = 0; y < 32; y += 2) {
      for (let x = 0; x < 32; x += 2) {
        const n = hashXY(x, y, v * 11 + 3);
        if (n > 0.8) px(ctx, x, y, '#439ec0', 2, 1);
        else if (n < 0.2) px(ctx, x, y, '#296e8c', 2, 1);
      }
    }
    // Crisp specular ripple bars
    const ry1 = 6 + (v % 2) * 3;
    const rx1 = 4 + v * 5;
    px(ctx, rx1 % 24, ry1, '#8bd2e6', 6, 1);
    px(ctx, (rx1 + 2) % 24, ry1 + 1, '#c8effa', 3, 1);
    px(ctx, (rx1 + 14) % 24, 21 - (v % 2) * 2, '#8bd2e6', 5, 1);
    return c;
  }

  private buildAsphalt(v: number, withStripe: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#4f5256', 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const n = hashXY(x, y, v * 19);
        if (n > 0.9) px(ctx, x, y, '#606469');
        else if (n < 0.12) px(ctx, x, y, '#3e4145');
      }
    }
    // Hairline crack
    if (v === 1 || v === 3) {
      px(ctx, 8, 4, '#2f3236', 1, 5);
      px(ctx, 9, 9, '#2f3236', 1, 4);
      px(ctx, 10, 13, '#2f3236', 2, 1);
    }
    if (withStripe) {
      pOutlineRect(ctx, 4, 13, 24, 6, '#e8bf4c', '#7a5d1c');
      px(ctx, 6, 14, '#f5d878', 20, 1);
      px(ctx, 11, 14, '#b89432', 2, 4);
    }
    return c;
  }

  private buildConcrete(v: number, warm: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    const base = warm ? '#b8a892' : '#969894';
    const hi = warm ? '#cbbea9' : '#acaead';
    const sh = warm ? '#8c7d68' : '#737673';
    px(ctx, 0, 0, base, 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const n = hashXY(x, y, v * 13);
        if (n > 0.92) px(ctx, x, y, hi);
        else if (n < 0.08) px(ctx, x, y, sh);
      }
    }
    // Panel seam bevel
    px(ctx, 0, 0, hi, 31, 1);
    px(ctx, 0, 0, hi, 1, 31);
    px(ctx, 0, 31, sh, 32, 1);
    px(ctx, 31, 0, sh, 1, 32);
    if (v === 2) {
      px(ctx, 20, 20, '#788f3d', 3, 2);
      px(ctx, 21, 19, '#8dc43f', 2, 1);
    }
    return c;
  }

  private buildGravel(v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#968a73', 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const n = hashXY(x, y, v * 37);
        if (n > 0.8) px(ctx, x, y, '#ada087');
        else if (n > 0.68) px(ctx, x, y, '#7d725e');
        else if (n < 0.09) px(ctx, x, y, '#c2b59c');
      }
    }
    return c;
  }

  private buildBridgeDeck(v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#85603e', 32, 32);
    for (let x = 0; x < 32; x += 6) {
      px(ctx, x, 0, '#4f3622', 1, 32);
      px(ctx, x + 1, 0, '#9c734c', 1, 32);
      px(ctx, x + 2, 0, '#8a6340', 3, 32);
      px(ctx, x + 5, 0, '#6e4d2e', 1, 32);
      // Rivets / nails
      px(ctx, x + 2, 3, '#3b2b1d', 1, 1);
      px(ctx, x + 2, 28, '#3b2b1d', 1, 1);
    }
    // Cross metal brace
    px(ctx, 0, 14, '#5e6b75', 32, 4);
    px(ctx, 0, 14, '#8b99a3', 32, 1);
    if (v % 2 === 0) px(ctx, 12, 15, '#c48d3a', 2, 2);
    return c;
  }

  private buildHazard(_v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#dea935', 32, 32);
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if (((x + y) >> 2) % 2 === 0) px(ctx, x, y, '#36322d');
      }
    }
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(0, 0, 32, 1);
    ctx.fillRect(0, 31, 32, 1);
    return c;
  }

  private buildCourtyardStone(v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#d9d3c3', 32, 32);
    for (let gy = 0; gy < 32; gy += 16) {
      for (let gx = 0; gx < 32; gx += 16) {
        const alt = ((gx + gy) / 16 + v) % 2 === 0;
        pOutlineRect(ctx, gx, gy, 16, 16, alt ? '#e2dcd0' : '#d2cbb9', '#9c9584');
        px(ctx, gx + 1, gy + 1, '#f2eee4', 13, 1);
        px(ctx, gx + 1, gy + 1, '#f2eee4', 1, 13);
      }
    }
    return c;
  }

  private buildCeramicTile(
    v: number,
    base: string,
    grout: string,
    hi: string,
  ): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, grout, 32, 32);
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const x = tx * 16;
        const y = ty * 16;
        px(ctx, x + 1, y + 1, base, 14, 14);
        px(ctx, x + 1, y + 1, hi, 13, 1);
        px(ctx, x + 1, y + 1, hi, 1, 13);
        if ((tx + ty + v) % 2 === 0) {
          px(ctx, x + 4, y + 4, hi, 3, 1);
          px(ctx, x + 5, y + 5, hi, 2, 1);
        }
      }
    }
    return c;
  }

  private buildWoodPlanks(v: number, warm: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    const cols = warm
      ? ['#b87e48', '#a8703e', '#c28952', '#9c6637']
      : ['#c9a06c', '#bd925d', '#d1aa78', '#b08552'];
    const seam = warm ? '#52341c' : '#634326';
    const hi = warm ? '#d8a26a' : '#e0bd8c';

    for (let row = 0; row < 4; row++) {
      const y = row * 8;
      const fill = cols[(row + v) % 4];
      px(ctx, 0, y, fill, 32, 7);
      px(ctx, 0, y, hi, 32, 1);
      px(ctx, 0, y + 7, seam, 32, 1);
      // Grain lines
      px(ctx, 4, y + 3, seam, 9, 1);
      px(ctx, 19, y + 4, seam, 8, 1);
      // Plank butt joint + nails
      const split = ((row * 13 + v * 7) % 22) + 5;
      px(ctx, split, y, seam, 1, 8);
      px(ctx, split - 2, y + 2, '#3d2817');
      px(ctx, split + 2, y + 5, '#3d2817');
    }
    return c;
  }

  // Lush pixel-art forest hedge border matching Image 1 & 2 perimeter depth
  private buildForestHedge(v: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    px(ctx, 0, 0, '#294c24', 32, 32);
    const blobs = [
      [8, 8, 9], [22, 10, 10], [10, 22, 10], [24, 24, 9], [16, 15, 9],
    ];
    blobs.forEach(([bx, by, r], i) => {
      const ox = bx + ((v + i) % 3) - 1;
      const oy = by + ((v * 2 + i) % 3) - 1;
      ctx.fillStyle = '#1e3a1c';
      ctx.fillRect(ox - r, oy - r + 2, r * 2, r * 2 - 2);
      ctx.fillStyle = '#33632c';
      ctx.fillRect(ox - r + 1, oy - r + 1, r * 2 - 2, r * 2 - 4);
      ctx.fillStyle = '#4f8c36';
      ctx.fillRect(ox - r + 3, oy - r + 2, r * 2 - 6, Math.max(4, r - 2));
      ctx.fillStyle = '#73b541';
      ctx.fillRect(ox - 2, oy - r + 2, 5, 3);
    });
    return c;
  }

  private buildHospitalWall(_v: number, exterior: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32);
    // Top roof cap
    px(ctx, 0, 0, exterior ? '#4b6875' : '#677e8a', 32, 20);
    px(ctx, 1, 1, exterior ? '#6f8f9c' : '#8da3ad', 30, 18);
    px(ctx, 2, 2, exterior ? '#9ab6c2' : '#b2c5cc', 28, 3);
    // Sunlit brick-trimmed front face
    px(ctx, 0, 20, '#d8d6ca', 32, 11);
    px(ctx, 0, 20, '#f2f0e6', 32, 2);
    px(ctx, 0, 28, '#9aa6ab', 32, 3);
    px(ctx, 0, 31, OUTLINE, 32, 1);
    return c;
  }

  // ===========================================================================
  // ORGANIC SMALL DECALS (grass tufts, mushrooms, flowers, pebbles, stumps, rocks)
  // ===========================================================================
  public getDecal(kind: 'stump' | 'rock' | 'mushroom' | 'flower_patch' | 'boards' | 'brazier' | 'banner_green' | 'banner_teal' | 'banner_red'): HTMLCanvasElement {
    const key = `dec_${kind}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    let c: HTMLCanvasElement;
    if (kind === 'stump') {
      const [cv, ctx] = makePixelCanvas(20, 20);
      // Shadow
      px(ctx, 2, 14, 'rgba(30,45,18,0.35)', 16, 4);
      // Roots & bark
      px(ctx, 3, 9, OUTLINE, 14, 8);
      px(ctx, 2, 13, OUTLINE, 16, 4);
      px(ctx, 4, 10, '#855834', 12, 6);
      px(ctx, 3, 13, '#6e4526', 14, 3);
      px(ctx, 6, 10, '#9c6c42', 2, 5);
      px(ctx, 12, 11, '#5e391e', 2, 5);
      // Cut top face with annual rings
      pOutlineRect(ctx, 3, 4, 14, 7, '#d9ab71', OUTLINE);
      px(ctx, 5, 6, '#b8864c', 10, 3);
      px(ctx, 7, 7, '#d9ab71', 6, 1);
      px(ctx, 9, 7, '#8f6234', 2, 1);
      c = cv;
    } else if (kind === 'rock') {
      const [cv, ctx] = makePixelCanvas(22, 18);
      px(ctx, 2, 12, 'rgba(28,40,18,0.32)', 18, 4);
      px(ctx, 4, 4, OUTLINE, 14, 11);
      px(ctx, 2, 7, OUTLINE, 18, 8);
      px(ctx, 5, 5, '#9d9c92', 12, 9);
      px(ctx, 3, 8, '#8a897e', 16, 6);
      px(ctx, 5, 5, '#c4c2b8', 8, 3);
      px(ctx, 7, 6, '#d9d7ce', 4, 2);
      px(ctx, 12, 10, '#6a6a60', 6, 3);
      // Moss tuft
      px(ctx, 4, 11, '#5c942c', 4, 2);
      px(ctx, 5, 10, '#78b836', 2, 1);
      c = cv;
    } else if (kind === 'mushroom') {
      const [cv, ctx] = makePixelCanvas(12, 12);
      px(ctx, 4, 7, OUTLINE, 4, 4);
      px(ctx, 5, 7, '#f2e8cf', 2, 3);
      px(ctx, 2, 3, OUTLINE, 8, 5);
      px(ctx, 3, 2, OUTLINE, 6, 2);
      px(ctx, 3, 3, '#d9382e', 6, 4);
      px(ctx, 4, 3, '#f25c4e', 3, 2);
      px(ctx, 4, 4, '#fff7e6', 1, 1);
      px(ctx, 7, 5, '#fff7e6', 1, 1);
      c = cv;
    } else if (kind === 'flower_patch') {
      const [cv, ctx] = makePixelCanvas(18, 14);
      px(ctx, 3, 5, '#fff8d6', 3, 3);
      px(ctx, 4, 6, '#eab22e');
      px(ctx, 11, 4, '#ff9eb0', 3, 3);
      px(ctx, 12, 5, '#ffe066');
      px(ctx, 7, 9, '#a5deff', 3, 3);
      px(ctx, 8, 10, '#fff7cf');
      c = cv;
    } else if (kind === 'boards') {
      const [cv, ctx] = makePixelCanvas(32, 16);
      for (let i = 0; i < 4; i++) {
        pOutlineRect(ctx, i * 8, 1, 8, 14, i % 2 === 0 ? '#a87442' : '#966538', OUTLINE);
        px(ctx, i * 8 + 1, 2, '#c4905c', 6, 2);
        px(ctx, i * 8 + 2, 4, '#4f351e');
        px(ctx, i * 8 + 5, 11, '#4f351e');
      }
      c = cv;
    } else if (kind === 'brazier') {
      const [cv, ctx] = makePixelCanvas(20, 22);
      px(ctx, 2, 15, 'rgba(30,22,14,0.4)', 16, 5);
      // Stone ring
      pOutlineRect(ctx, 3, 10, 14, 8, '#7a756c', OUTLINE);
      px(ctx, 4, 11, '#9c968b', 12, 3);
      px(ctx, 5, 12, '#3d281a', 10, 4);
      // Logs
      px(ctx, 5, 12, '#694024', 10, 2);
      px(ctx, 6, 13, '#d95326', 8, 2);
      // Animated flame drawn dynamically in engine!
      c = cv;
    } else {
      const col = kind === 'banner_green' ? '#3d9949' : kind === 'banner_teal' ? '#2c8fa3' : '#b83c34';
      const hi = kind === 'banner_green' ? '#63c46e' : kind === 'banner_teal' ? '#58c0d4' : '#de6156';
      const [cv, ctx] = makePixelCanvas(12, 20);
      px(ctx, 1, 1, '#5e3f26', 10, 2);
      px(ctx, 2, 3, OUTLINE, 8, 15);
      px(ctx, 3, 3, col, 6, 13);
      px(ctx, 4, 4, hi, 2, 10);
      // Gold emblem
      px(ctx, 5, 7, '#f5d26a', 2, 4);
      px(ctx, 4, 8, '#f5d26a', 4, 2);
      // Swallowtail notch
      ctx.clearRect(5, 15, 2, 3);
      c = cv;
    }

    this.cache.set(key, c);
    return c;
  }

  // ===========================================================================
  // 3/4 VILLAGE BUILDINGS (Traditional brick + modern wood + golden/slate roofs)
  // Inspired closely by Reference Image 1!
  // ===========================================================================
  public getBuilding(
    spriteKey: string,
    wTiles: number,
    hTiles: number,
    enterable: boolean,
  ): HTMLCanvasElement {
    const key = `bld_${spriteKey}_${wTiles}x${hTiles}_${enterable ? 'e' : 'n'}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const W = wTiles * 32;
    const H = hTiles * 32;
    const [c, ctx] = makePixelCanvas(W, H + 10);

    const isHouse = spriteKey.startsWith('house_') || spriteKey === 'corner_shop';
    if (!isHouse) {
      this.drawIndustrialBuilding(ctx, spriteKey, W, H);
      this.cache.set(key, c);
      return c;
    }

    // Palette per house type (matching Image 1's golden roofs, stone/brick bases & timber frames)
    const cfg =
      spriteKey === 'house_terracotta'
        ? {
            roofHi: '#f0c46c',
            roofMid: '#e0a94c',
            roofLo: '#c2832e',
            roofEdge: '#8f5a1b',
            wallTop: '#d6c4aa',
            wallBrick: '#b0563c',
            brickSh: '#8a3e28',
            banner: 'banner_green' as const,
          }
        : spriteKey === 'house_blue'
          ? {
              roofHi: '#7aa0bf',
              roofMid: '#5a7f9e',
              roofLo: '#3e5e7a',
              roofEdge: '#294054',
              wallTop: '#e3dcd0',
              wallBrick: '#9e543d',
              brickSh: '#7d3e2c',
              banner: 'banner_teal' as const,
            }
          : spriteKey === 'corner_shop'
            ? {
                roofHi: '#ebad5c',
                roofMid: '#d68a3e',
                roofLo: '#b56828',
                roofEdge: '#7a4217',
                wallTop: '#dfd0b8',
                wallBrick: '#ad4f36',
                brickSh: '#823622',
                banner: 'banner_red' as const,
              }
            : {
                roofHi: '#9ec068',
                roofMid: '#7f9e4d',
                roofLo: '#607a36',
                roofEdge: '#435723',
                wallTop: '#ebe2cf',
                wallBrick: '#a86042',
                brickSh: '#82462d',
                banner: 'banner_teal' as const,
              };

    const roofBottom = Math.floor(H * 0.54);
    const wallTopY = roofBottom - 2;
    const wallH = H - wallTopY;

    // 1. Lower Wall (Traditional Iranian Brick + Dressed Stone Plinth + Half-Timber Wood!)
    px(ctx, 4, wallTopY, OUTLINE, W - 8, wallH);
    px(ctx, 5, wallTopY, cfg.wallTop, W - 10, wallH - 1);

    // Brick band across middle facade
    const brickStartY = wallTopY + 14;
    px(ctx, 5, brickStartY, cfg.wallBrick, W - 10, wallH - 22);
    for (let by = brickStartY; by < H - 10; by += 5) {
      px(ctx, 5, by, '#d6c4aa', W - 10, 1);
      const off = ((by / 5) | 0) % 2 === 0 ? 0 : 4;
      for (let bx = 5 + off; bx < W - 6; bx += 9) {
        px(ctx, bx, by + 1, '#d6c4aa', 1, 4);
        if (seeded(bx * 7 + by * 13) > 0.65) px(ctx, bx + 2, by + 2, cfg.brickSh, 5, 2);
      }
    }

    // Dressed stone foundation plinth
    const baseY = H - 11;
    px(ctx, 4, baseY, '#756c5e', W - 8, 10);
    for (let bx = 5; bx < W - 8; bx += 11) {
      const sw = Math.min(10, W - 6 - bx);
      pOutlineRect(ctx, bx, baseY, sw, 6, seeded(bx * 3) > 0.5 ? '#9c9282' : '#8a8070', '#544d42');
      px(ctx, bx + 1, baseY + 1, '#bab0a0', sw - 2, 1);
      pOutlineRect(ctx, bx + 2, baseY + 5, Math.max(4, sw - 2), 6, '#847b6c', '#544d42');
    }

    // Modern warm wood half-timber beams (corners, belt beam, cross struts)
    const wood = '#6b472b';
    const woodHi = '#8f623c';
    px(ctx, 4, wallTopY, wood, 5, wallH);
    px(ctx, 5, wallTopY, woodHi, 1, wallH - 1);
    px(ctx, W - 9, wallTopY, wood, 5, wallH);
    px(ctx, W - 8, wallTopY, woodHi, 1, wallH - 1);
    // Mid horizontal beam
    px(ctx, 5, brickStartY - 2, wood, W - 10, 4);
    px(ctx, 5, brickStartY - 2, woodHi, W - 10, 1);
    // Vertical timber studs
    for (let tx = 36; tx < W - 30; tx += 36) {
      px(ctx, tx, wallTopY, wood, 4, brickStartY - wallTopY);
    }

    // Deep recessed eave shadow right beneath roof
    px(ctx, 5, wallTopY, 'rgba(42, 28, 18, 0.38)', W - 10, 5);

    // 2. Shuttered Indigo Windows (matching Reference Image 1!)
    const winXs = wTiles >= 5 ? [20, W - 46] : [18];
    winXs.forEach((wx) => {
      const wy = wallTopY + 12;
      // Wooden shutters flanking window
      pOutlineRect(ctx, wx - 6, wy, 7, 18, '#7a5232', OUTLINE);
      pOutlineRect(ctx, wx + 19, wy, 7, 18, '#7a5232', OUTLINE);
      px(ctx, wx - 4, wy + 2, '#996a43', 3, 14);
      px(ctx, wx + 21, wy + 2, '#996a43', 3, 14);
      // Window frame & glowing interior panes
      pOutlineRect(ctx, wx, wy, 20, 18, '#4a321f', OUTLINE);
      px(ctx, wx + 2, wy + 2, '#2d1f3a', 16, 14);
      // Warm amber candle hint inside
      px(ctx, wx + 3, wy + 9, '#5e3c6b', 14, 6);
      px(ctx, wx + 5, wy + 10, '#f2b84b', 4, 4);
      // Crisp mullions
      px(ctx, wx + 9, wy + 2, '#6b472b', 2, 14);
      px(ctx, wx + 2, wy + 8, '#6b472b', 16, 2);
      // Glass reflection pixel
      px(ctx, wx + 3, wy + 3, '#a9c7de', 2, 2);
      // Sill + flower box
      pOutlineRect(ctx, wx - 2, wy + 17, 24, 4, '#6b472b', OUTLINE);
      if (spriteKey !== 'corner_shop') {
        px(ctx, wx + 2, wy + 16, '#48822b', 16, 2);
        px(ctx, wx + 4, wy + 15, '#e8554e', 2, 2);
        px(ctx, wx + 11, wy + 15, '#f5d259', 2, 2);
        px(ctx, wx + 15, wy + 15, '#ff9eb0', 2, 2);
      }
    });

    // 3. Front Doorway with deep purple shadow & warm porch veranda
    const doorW = 24;
    const doorH = 30;
    const doorX = Math.floor(W / 2 - doorW / 2);
    const doorY = H - doorH;

    // Small wooden porch awning over door
    pOutlineRect(ctx, doorX - 10, doorY - 5, doorW + 20, 8, '#9e6b3d', OUTLINE);
    for (let pxX = doorX - 8; pxX < doorX + doorW + 8; pxX += 4) {
      px(ctx, pxX, doorY - 4, '#6e4724', 1, 6);
      px(ctx, pxX + 1, doorY - 4, '#bd8954', 2, 2);
    }

    // Arch / rectangular timber frame
    pOutlineRect(ctx, doorX - 2, doorY + 2, doorW + 4, doorH - 2, '#5c3c22', OUTLINE);
    if (enterable) {
      // Deep inviting interior purple doorway glow matching Image 1!
      px(ctx, doorX + 1, doorY + 5, '#2b1e3b', doorW - 2, doorH - 5);
      px(ctx, doorX + 3, doorY + 12, '#4a315e', doorW - 6, doorH - 12);
      px(ctx, doorX + 1, doorY + 5, '#7c4c28', 4, doorH - 5); // slightly ajar door leaf
      px(ctx, doorX + 3, doorY + 18, '#f5cf64', 1, 2); // brass handle
      // Welcome mat + step
      pOutlineRect(ctx, doorX - 2, H - 3, doorW + 4, 5, '#c48f5a', OUTLINE);
    } else {
      // Closed planked oak door
      px(ctx, doorX + 1, doorY + 5, '#7a4b29', doorW - 2, doorH - 5);
      for (let lx = doorX + 5; lx < doorX + doorW - 2; lx += 5) {
        px(ctx, lx, doorY + 5, '#4d2e18', 1, doorH - 5);
      }
      px(ctx, doorX + 2, doorY + 10, '#4f351e', doorW - 4, 2);
      px(ctx, doorX + 2, doorY + 22, '#4f351e', doorW - 4, 2);
      px(ctx, doorX + doorW - 6, doorY + 17, '#f2ca5c', 2, 2);
    }

    // Shop striped awning & wooden shelf of colorful potion/supply bottles (Image 1 bottom-right!)
    if (spriteKey === 'corner_shop') {
      const awY = wallTopY + 1;
      for (let sx = 10; sx < W - 12; sx += 12) {
        const red = ((sx / 12) | 0) % 2 === 0;
        pOutlineRect(ctx, sx, awY, 13, 12, red ? '#b83c34' : '#f4eee0', OUTLINE);
        px(ctx, sx + 1, awY + 1, red ? '#de6257' : '#ffffff', 11, 2);
      }
      // Outdoor apothecary shelf packed with bright bottles
      const shX = W - 54;
      const shY = H - 24;
      pOutlineRect(ctx, shX, shY, 44, 18, '#6e4726', OUTLINE);
      px(ctx, shX + 2, shY + 2, '#3b2414', 40, 6);
      px(ctx, shX + 2, shY + 10, '#3b2414', 40, 6);
      const bCols = ['#4ec4f5', '#f55c54', '#5fe078', '#f5cf4f', '#d975f5'];
      for (let bi = 0; bi < 6; bi++) {
        px(ctx, shX + 4 + bi * 6, shY + 3, bCols[bi % 5], 3, 5);
        px(ctx, shX + 5 + bi * 6, shY + 2, '#ffffff', 1, 1);
        px(ctx, shX + 5 + bi * 6, shY + 11, bCols[(bi + 2) % 5], 3, 5);
        px(ctx, shX + 6 + bi * 6, shY + 10, '#ffffff', 1, 1);
      }
    }

    // Cloth banner hanging beside doorway
    const bSprite = this.getDecal(cfg.banner);
    ctx.drawImage(bSprite, doorX - 18, doorY + 4);

    // 4. Layered Golden/Slate Pitched Roof with tuft/shingle rows, ridge cap, dormers & chimney!
    // Roof overhang outline
    px(ctx, 0, 2, OUTLINE, W, roofBottom + 2);
    // Upper slope (facing away, slightly brighter sunlit ridge)
    const ridgeY = Math.floor(roofBottom * 0.44);
    for (let y = 3; y < roofBottom + 2; y++) {
      const t = y < ridgeY ? y / Math.max(1, ridgeY) : (y - ridgeY) / Math.max(1, roofBottom - ridgeY);
      const col =
        y < ridgeY
          ? t < 0.35 ? cfg.roofLo : cfg.roofMid
          : t < 0.25 ? cfg.roofHi : t < 0.7 ? cfg.roofMid : cfg.roofLo;
      px(ctx, 2, y, col, W - 4, 1);
    }

    // Textured hand-drawn roof shingle tufts (signature look of Image 1!)
    for (let y = 6; y < roofBottom; y += 6) {
      const off = ((y / 6) | 0) % 2 === 0 ? 0 : 4;
      for (let x = 2 + off; x < W - 4; x += 8) {
        px(ctx, x, y, cfg.roofEdge, 6, 1);
        px(ctx, x + 2, y + 1, cfg.roofEdge, 2, 1);
        px(ctx, x + 1, y - 3, cfg.roofHi, 3, 1);
      }
    }

    // Crisp horizontal ridge cap beam
    px(ctx, 1, ridgeY - 3, OUTLINE, W - 2, 6);
    px(ctx, 2, ridgeY - 2, cfg.roofHi, W - 4, 2);
    px(ctx, 2, ridgeY, cfg.roofLo, W - 4, 2);

    // Gable/dormer window(s) popping out of the roof (exact Image 1 charm!)
    const dormerXs = wTiles >= 5 ? [Math.floor(W * 0.26), Math.floor(W * 0.66)] : [Math.floor(W * 0.45)];
    dormerXs.forEach((dx) => {
      const dy = ridgeY + 5;
      // Triangular gable cap
      for (let row = 0; row < 8; row++) {
        px(ctx, dx - row, dy - 7 + row, OUTLINE, row * 2 + 12, 2);
        px(ctx, dx - row + 2, dy - 6 + row, row < 4 ? cfg.roofHi : cfg.roofMid, Math.max(2, row * 2 + 8), 1);
      }
      // Dormer face & tiny window
      pOutlineRect(ctx, dx - 3, dy + 1, 18, 15, '#e0d2ba', OUTLINE);
      pOutlineRect(ctx, dx + 1, dy + 4, 10, 9, '#2b1e38', OUTLINE);
      px(ctx, dx + 5, dy + 5, '#6b472b', 2, 7);
      px(ctx, dx + 2, dy + 6, '#9fc4de', 2, 2);
    });

    // Brick chimney on right side of roof
    const chX = W - 36;
    const chY = 4;
    pOutlineRect(ctx, chX, chY, 18, 22, '#9e543d', OUTLINE);
    for (let cy = chY + 4; cy < chY + 20; cy += 4) {
      px(ctx, chX + 1, cy, '#d4c3aa', 16, 1);
    }
    pOutlineRect(ctx, chX - 2, chY - 2, 22, 6, '#8f8678', OUTLINE);
    px(ctx, chX + 2, chY - 1, '#3b2e26', 14, 3);

    // Roof bottom eaves trim shadow
    px(ctx, 0, roofBottom + 1, OUTLINE, W, 3);
    px(ctx, 2, roofBottom + 1, cfg.roofEdge, W - 4, 2);

    this.cache.set(key, c);
    return c;
  }

  private drawIndustrialBuilding(
    ctx: CanvasRenderingContext2D,
    spriteKey: string,
    W: number,
    H: number,
  ) {
    const roofH = Math.floor(H * 0.62);
    const roofMain =
      spriteKey === 'control_room' ? '#58788a' : spriteKey === 'guard_booth' ? '#858078' : '#7a6354';
    const roofHi =
      spriteKey === 'control_room' ? '#7ea0b5' : spriteKey === 'guard_booth' ? '#a6a096' : '#9c7f6c';
    const wallBrick = spriteKey === 'control_room' ? '#606d75' : '#964c38';

    // Lower brick/concrete wall
    pOutlineRect(ctx, 3, roofH - 2, W - 6, H - roofH + 2, wallBrick, OUTLINE);
    if (spriteKey !== 'control_room') {
      for (let by = roofH + 4; by < H - 4; by += 6) {
        px(ctx, 4, by, '#c4b39c', W - 8, 1);
      }
    }
    // Steel rolling shutter door
    const sw = Math.min(48, Math.floor(W * 0.36));
    const sx = Math.floor(W / 2 - sw / 2);
    pOutlineRect(ctx, sx, roofH + 8, sw, H - roofH - 8, '#4a5259', OUTLINE);
    for (let sy = roofH + 12; sy < H - 3; sy += 4) {
      px(ctx, sx + 2, sy, '#6e7780', sw - 4, 1);
      px(ctx, sx + 2, sy + 2, '#343a40', sw - 4, 1);
    }

    // Industrial yellow/cyan accent stripe
    const stripe = spriteKey === 'control_room' ? '#49b8e0' : '#e0a938';
    px(ctx, 4, roofH, stripe, W - 8, 4);

    // Corrugated steel roof with crisp pixel ribs
    pOutlineRect(ctx, 0, 2, W, roofH, roofMain, OUTLINE);
    for (let rx = 4; rx < W - 4; rx += 8) {
      px(ctx, rx, 4, roofHi, 3, roofH - 4);
      px(ctx, rx + 5, 4, 'rgba(30,24,20,0.22)', 2, roofH - 4);
    }
    // Roof vents / skylights
    for (let vx = 18; vx < W - 36; vx += 46) {
      pOutlineRect(ctx, vx, 14, 24, 16, '#89b7c9', OUTLINE);
      px(ctx, vx + 3, 17, '#c7e8f5', 7, 4);
      px(ctx, vx + 11, 16, '#3e5461', 2, 12);
    }

    // Factory smokestacks
    if (spriteKey === 'factory_main') {
      [26, 56].forEach((cx) => {
        pOutlineRect(ctx, cx - 10, 6, 20, 20, '#59504a', OUTLINE);
        px(ctx, cx - 7, 9, '#2e2621', 14, 14);
        px(ctx, cx - 9, 4, '#a64d36', 18, 4);
      });
    }
  }

  // ===========================================================================
  // CRISP PIXEL-ART TREES, FOLIAGE, VEHICLES, PROPS (all outlined in #2a221b)
  // ===========================================================================
  public getProp(spriteKey: string, wTiles = 1, hTiles = 1): HTMLCanvasElement {
    const key = `pr_${spriteKey}_${wTiles}x${hTiles}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    let c: HTMLCanvasElement;
    if (spriteKey === 'tree_oak') c = this.buildOakTree();
    else if (spriteKey === 'tree_cypress') c = this.buildPineTree();
    else if (spriteKey === 'bush' || spriteKey === 'planter') c = this.buildBush(spriteKey === 'planter');
    else if (spriteKey === 'barrel' || spriteKey === 'oil_drum') c = this.buildBarrel(spriteKey === 'oil_drum');
    else if (spriteKey === 'crate') c = this.buildCrate();
    else if (spriteKey === 'lantern' || spriteKey === 'lamp_post') c = this.buildLanternPost();
    else if (spriteKey === 'bench') c = this.buildPicnicTable();
    else if (spriteKey === 'fence_v_wood' || spriteKey === 'fence_h_wood') c = this.buildWoodFence(spriteKey === 'fence_v_wood');
    else if (spriteKey === 'fence_v_metal') c = this.buildMetalFence();
    else if (spriteKey === 'car_red' || spriteKey === 'car_blue' || spriteKey === 'truck_broken' || spriteKey === 'ambulance') {
      c = this.buildVehicle(spriteKey, wTiles * 32);
    } else if (spriteKey.startsWith('container_')) {
      c = this.buildContainer(spriteKey, wTiles * 32, hTiles * 32);
    } else if (spriteKey === 'storage_tank') {
      c = this.buildStorageTank();
    } else if (spriteKey === 'pipe_row') {
      c = this.buildPipeRow(wTiles * 32);
    } else if (spriteKey === 'lab_pod') {
      c = this.buildLabPod();
    } else if (spriteKey === 'med_bed') {
      c = this.getInteriorFurniture('bed');
    } else if (spriteKey === 'med_desk' || spriteKey === 'lab_bench') {
      c = this.getInteriorFurniture('desk');
    } else if (spriteKey === 'med_shelf') {
      c = this.getInteriorFurniture('bookshelf');
    } else {
      c = this.buildCrate();
    }

    this.cache.set(key, c);
    return c;
  }

  // Lush pixel oak tree matching Reference Image 1
  private buildOakTree(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(44, 52);
    // Trunk with roots
    px(ctx, 18, 32, OUTLINE, 8, 18);
    px(ctx, 16, 46, OUTLINE, 12, 4);
    px(ctx, 19, 32, '#7d5230', 6, 17);
    px(ctx, 20, 32, '#9e6b42', 2, 16);
    px(ctx, 17, 47, '#633f24', 10, 2);

    // Clustered leaf puffs (dark outline → shadow → mid → sunlit lime highlight)
    const puffs = [
      [14, 24, 10], [30, 24, 10], [22, 16, 13], [16, 13, 9], [28, 13, 9], [22, 26, 11],
    ];
    puffs.forEach(([x, y, r]) => {
      ctx.fillStyle = OUTLINE;
      ctx.beginPath(); ctx.arc(x, y, r + 1.2, 0, Math.PI * 2); ctx.fill();
    });
    puffs.forEach(([x, y, r]) => {
      ctx.fillStyle = '#2d5c25';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
    puffs.forEach(([x, y, r]) => {
      ctx.fillStyle = '#488c31';
      ctx.beginPath(); ctx.arc(x - 1, y - 2, r - 1.8, 0, Math.PI * 2); ctx.fill();
    });
    // Sunlit top pixel clusters
    [[14, 11, 5], [23, 8, 6], [28, 12, 4], [19, 17, 4]].forEach(([x, y, r]) => {
      ctx.fillStyle = '#75b83b';
      ctx.fillRect(x - r, y - 2, r * 2, 4);
      ctx.fillStyle = '#9dd452';
      ctx.fillRect(x - r + 1, y - 3, Math.max(2, r), 2);
    });
    // Occasional tiny fruit/blossom flecks
    px(ctx, 15, 20, '#e85b48');
    px(ctx, 28, 19, '#e85b48');
    px(ctx, 22, 11, '#f7d86c');
    return c;
  }

  // Tiered conifer/pine tree combining Reference Image 1 & 2's crisp layered boughs
  private buildPineTree(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(36, 52);
    // Trunk
    pOutlineRect(ctx, 15, 38, 6, 12, '#6b4528', OUTLINE);
    px(ctx, 16, 39, '#8c5e3a', 2, 10);

    // 4 layered jagged conifer tiers
    const tiers = [
      { y: 29, hw: 15, h: 12 },
      { y: 20, hw: 13, h: 12 },
      { y: 11, hw: 10, h: 11 },
      { y: 3, hw: 7, h: 10 },
    ];
    tiers.forEach(({ y, hw, h }) => {
      for (let row = 0; row < h; row++) {
        const w = Math.floor(3 + (row / h) * hw * 2);
        const x = Math.floor(18 - w / 2);
        px(ctx, x - 1, y + row, OUTLINE, w + 2, 2);
      }
    });
    tiers.forEach(({ y, hw, h }) => {
      for (let row = 0; row < h; row++) {
        const w = Math.floor(2 + (row / h) * (hw - 1) * 2);
        const x = Math.floor(18 - w / 2);
        const col =
          row < 3 ? '#5ea13c' : row < h - 3 ? '#326b32' : '#1e4522';
        px(ctx, x, y + row, col, w, 1);
        if (row < 5 && w > 5) px(ctx, x + 1, y + row, '#76bc46', Math.floor(w * 0.42), 1);
      }
    });
    return c;
  }

  private buildBush(isPlanter: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(26, 22);
    if (isPlanter) {
      pOutlineRect(ctx, 2, 10, 22, 11, '#a86b3e', OUTLINE);
      px(ctx, 4, 12, '#7d4d2a', 18, 3);
    }
    const baseY = isPlanter ? 8 : 11;
    px(ctx, 3, baseY - 3, OUTLINE, 20, 12);
    px(ctx, 6, baseY - 6, OUTLINE, 14, 12);
    px(ctx, 4, baseY - 2, '#2d5c25', 18, 10);
    px(ctx, 7, baseY - 5, '#468731', 12, 9);
    px(ctx, 8, baseY - 4, '#73b541', 7, 4);
    px(ctx, 16, baseY, '#99cf4e', 3, 2);
    // Tiny flowers/berries
    px(ctx, 8, baseY + 2, '#e85548');
    px(ctx, 15, baseY - 1, '#f7d85c');
    px(ctx, 19, baseY + 3, '#e85548');
    return c;
  }

  private buildBarrel(oilDrum: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(20, 24);
    px(ctx, 2, 17, 'rgba(30,24,18,0.35)', 16, 5);
    if (oilDrum) {
      pOutlineRect(ctx, 3, 3, 14, 18, '#b84232', OUTLINE);
      px(ctx, 4, 4, '#d95c4a', 4, 16);
      px(ctx, 3, 8, '#363b40', 14, 2);
      px(ctx, 3, 14, '#363b40', 14, 2);
      pOutlineRect(ctx, 3, 2, 14, 5, '#8f3124', OUTLINE);
    } else {
      // Classic wooden oak barrel with iron bands (matching Image 1!)
      pOutlineRect(ctx, 3, 3, 14, 18, '#8a5832', OUTLINE);
      px(ctx, 5, 4, '#b07846', 4, 16);
      px(ctx, 12, 4, '#6e4324', 4, 16);
      px(ctx, 3, 7, '#4d4843', 14, 2);
      px(ctx, 3, 15, '#4d4843', 14, 2);
      pOutlineRect(ctx, 3, 2, 14, 5, '#9e6b3e', OUTLINE);
      px(ctx, 5, 3, '#c48f5a', 8, 2);
    }
    return c;
  }

  private buildCrate(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(24, 24);
    px(ctx, 2, 18, 'rgba(30,24,18,0.35)', 20, 4);
    pOutlineRect(ctx, 2, 2, 20, 19, '#a87442', OUTLINE);
    // Top lid bevel
    px(ctx, 3, 3, '#c9945c', 18, 6);
    px(ctx, 3, 9, '#5e3d20', 18, 1);
    // Horizontal plank seams
    px(ctx, 4, 13, '#6e4827', 16, 1);
    px(ctx, 4, 17, '#6e4827', 16, 1);
    // Corner cross-bracing
    px(ctx, 4, 10, '#855830', 3, 9);
    px(ctx, 17, 10, '#855830', 3, 9);
    // Nails
    px(ctx, 5, 4, '#3d2a1b'); px(ctx, 18, 4, '#3d2a1b');
    px(ctx, 5, 19, '#3d2a1b'); px(ctx, 18, 19, '#3d2a1b');
    return c;
  }

  // Image 1-inspired L-shaped timber hanging lantern post
  private buildLanternPost(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(24, 38);
    px(ctx, 4, 32, 'rgba(30,22,14,0.35)', 12, 4);
    // Vertical timber post
    pOutlineRect(ctx, 5, 5, 5, 30, '#6e482a', OUTLINE);
    px(ctx, 6, 6, '#96663e', 1, 28);
    // Horizontal arm
    pOutlineRect(ctx, 5, 4, 14, 4, '#6e482a', OUTLINE);
    px(ctx, 10, 8, '#54351e', 2, 2);
    // Chain & iron lantern cage
    px(ctx, 16, 8, '#383430', 1, 4);
    pOutlineRect(ctx, 13, 12, 7, 9, '#3a3430', OUTLINE);
    px(ctx, 14, 14, '#f7b940', 5, 5);
    px(ctx, 15, 15, '#fff3b8', 3, 3);
    px(ctx, 12, 11, '#4f4842', 9, 2);
    return c;
  }

  // Cozy village wooden table + bench + mugs/bottles (exact Image 1 courtyard vibe!)
  private buildPicnicTable(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(38, 30);
    px(ctx, 3, 24, 'rgba(30,22,14,0.28)', 32, 4);
    // Table legs
    px(ctx, 6, 15, '#4f331d', 3, 10);
    px(ctx, 29, 15, '#4f331d', 3, 10);
    // Tabletop
    pOutlineRect(ctx, 3, 5, 32, 13, '#a67242', OUTLINE);
    px(ctx, 4, 6, '#c48f5a', 30, 3);
    px(ctx, 4, 11, '#6b4524', 30, 1);
    px(ctx, 4, 15, '#7c512c', 30, 2);
    // Mug, bread, small bottle
    pOutlineRect(ctx, 9, 7, 5, 6, '#d9cfc0', OUTLINE);
    px(ctx, 10, 8, '#6e4024', 3, 2);
    pOutlineRect(ctx, 20, 6, 4, 7, '#58b8d6', OUTLINE);
    px(ctx, 21, 5, '#e6d8be', 2, 1);
    pOutlineRect(ctx, 26, 9, 6, 4, '#d9a44b', OUTLINE);
    // Front wooden bench
    pOutlineRect(ctx, 6, 21, 26, 5, '#966338', OUTLINE);
    px(ctx, 7, 22, '#ba8552', 24, 1);
    return c;
  }

  private buildWoodFence(vertical: boolean): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32, 32);
    if (vertical) {
      pOutlineRect(ctx, 13, 0, 6, 32, '#8c5e3a', OUTLINE);
      px(ctx, 14, 0, '#b07b4f', 2, 32);
      pOutlineRect(ctx, 12, 2, 8, 5, '#6e4728', OUTLINE);
      pOutlineRect(ctx, 12, 24, 8, 5, '#6e4728', OUTLINE);
    } else {
      // Posts + double rails matching Image 1!
      pOutlineRect(ctx, 0, 10, 32, 5, '#9e6d42', OUTLINE);
      pOutlineRect(ctx, 0, 18, 32, 5, '#8c5d36', OUTLINE);
      px(ctx, 1, 11, '#bf8c5e', 30, 1);
      pOutlineRect(ctx, 2, 7, 6, 19, '#7a502e', OUTLINE);
      pOutlineRect(ctx, 24, 7, 6, 19, '#7a502e', OUTLINE);
      px(ctx, 3, 8, '#a67244', 2, 16);
      px(ctx, 25, 8, '#a67244', 2, 16);
    }
    return c;
  }

  private buildMetalFence(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(32, 32);
    px(ctx, 14, 0, OUTLINE, 4, 32);
    px(ctx, 15, 0, '#7c8a96', 2, 32);
    pOutlineRect(ctx, 12, 2, 8, 6, '#53606b', OUTLINE);
    pOutlineRect(ctx, 12, 24, 8, 6, '#53606b', OUTLINE);
    px(ctx, 14, 3, '#9fb0bd', 2, 2);
    return c;
  }

  private buildVehicle(spriteKey: string, W: number): HTMLCanvasElement {
    const H = 30;
    const [c, ctx] = makePixelCanvas(W, H);
    const body =
      spriteKey === 'car_red'
        ? '#c44237'
        : spriteKey === 'car_blue'
          ? '#3b6f9c'
          : spriteKey === 'ambulance'
            ? '#f0f2f0'
            : '#8c7d6b';
    const hi =
      spriteKey === 'car_red'
        ? '#e86f64'
        : spriteKey === 'car_blue'
          ? '#659bc7'
          : spriteKey === 'ambulance'
            ? '#ffffff'
            : '#ab9c88';

    // Tires
    px(ctx, 8, 22, OUTLINE, 10, 7);
    px(ctx, W - 18, 22, OUTLINE, 10, 7);
    px(ctx, 10, 24, '#595f66', 6, 3);
    px(ctx, W - 16, 24, '#595f66', 6, 3);
    // Main chassis
    pOutlineRect(ctx, 2, 8, W - 4, 16, body, OUTLINE);
    px(ctx, 4, 9, hi, W - 8, 2);
    // Cabin roof
    pOutlineRect(ctx, Math.floor(W * 0.2), 2, Math.floor(W * 0.56), 11, body, OUTLINE);
    px(ctx, Math.floor(W * 0.22), 3, hi, Math.floor(W * 0.52), 2);
    // Crisp windows
    pOutlineRect(ctx, Math.floor(W * 0.25), 5, Math.floor(W * 0.44), 6, '#7cb2cf', OUTLINE);
    px(ctx, Math.floor(W * 0.28), 6, '#c7e9fa', 5, 2);
    px(ctx, Math.floor(W * 0.48), 5, body, 2, 6);
    if (spriteKey === 'ambulance') {
      px(ctx, 12, 12, '#d9362e', 3, 9);
      px(ctx, 9, 15, '#d9362e', 9, 3);
      px(ctx, Math.floor(W * 0.36), 0, '#e63946', 8, 3);
    }
    // Headlights & taillight
    px(ctx, W - 4, 11, '#fff2b2', 3, 4);
    px(ctx, W - 4, 18, '#fff2b2', 3, 4);
    px(ctx, 2, 12, '#ff6652', 2, 4);
    return c;
  }

  private buildContainer(spriteKey: string, W: number, H: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(W, H);
    const col =
      spriteKey === 'container_rust' ? '#a65138' : spriteKey === 'container_blue' ? '#3d6e91' : '#cf9b36';
    const hi =
      spriteKey === 'container_rust' ? '#c96f53' : spriteKey === 'container_blue' ? '#5f96bd' : '#e8bb58';
    const sh =
      spriteKey === 'container_rust' ? '#703322' : spriteKey === 'container_blue' ? '#24465e' : '#966c1f';
    pOutlineRect(ctx, 2, 4, W - 4, H - 6, col, OUTLINE);
    for (let x = 6; x < W - 6; x += 6) {
      px(ctx, x, 6, hi, 2, H - 10);
      px(ctx, x + 3, 6, sh, 2, H - 10);
    }
    px(ctx, 3, 5, hi, W - 6, 3);
    return c;
  }

  private buildStorageTank(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(56, 56);
    ctx.fillStyle = OUTLINE;
    ctx.beginPath(); ctx.arc(28, 28, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a8a296';
    ctx.beginPath(); ctx.arc(28, 28, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d6d0c4';
    ctx.beginPath(); ctx.arc(24, 24, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f0ece2';
    ctx.beginPath(); ctx.arc(21, 21, 8, 0, Math.PI * 2); ctx.fill();
    pOutlineRect(ctx, 22, 22, 12, 12, '#7d786d', OUTLINE);
    px(ctx, 25, 25, '#e0a938', 6, 6);
    return c;
  }

  private buildPipeRow(W: number): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(W, 20);
    pOutlineRect(ctx, 0, 4, W, 12, '#75828c', OUTLINE);
    px(ctx, 1, 5, '#b2c0c9', W - 2, 3);
    px(ctx, 1, 12, '#4a555e', W - 2, 3);
    for (let x = 14; x < W - 8; x += 28) {
      pOutlineRect(ctx, x, 2, 6, 16, '#5c6870', OUTLINE);
      px(ctx, x + 1, 3, '#97a6b0', 2, 14);
    }
    return c;
  }

  private buildLabPod(): HTMLCanvasElement {
    const [c, ctx] = makePixelCanvas(30, 38);
    pOutlineRect(ctx, 5, 26, 20, 10, '#465863', OUTLINE);
    pOutlineRect(ctx, 6, 4, 18, 24, '#3da8cc', OUTLINE);
    px(ctx, 8, 6, '#9be3f5', 5, 20);
    px(ctx, 12, 10, '#e8fcff', 2, 4);
    px(ctx, 16, 16, '#e8fcff', 2, 2);
    pOutlineRect(ctx, 4, 2, 22, 5, '#596d7a', OUTLINE);
    return c;
  }

  // ===========================================================================
  // WELL, CHEST, INTERACTABLES (crisp pixel art matching Image 1!)
  // ===========================================================================
  public getWell(): HTMLCanvasElement {
    const key = 'int_well';
    const hit = this.cache.get(key);
    if (hit) return hit;
    const [c, ctx] = makePixelCanvas(42, 48);
    px(ctx, 5, 40, 'rgba(30,22,14,0.34)', 32, 6);
    // Stone ring
    pOutlineRect(ctx, 6, 25, 30, 18, '#968f80', OUTLINE);
    px(ctx, 8, 27, '#bab2a0', 26, 3);
    pOutlineRect(ctx, 9, 27, 24, 9, '#2c7d9e', OUTLINE);
    px(ctx, 11, 29, '#67c3e0', 10, 2);
    // Timber posts
    pOutlineRect(ctx, 8, 12, 4, 18, '#6e482a', OUTLINE);
    pOutlineRect(ctx, 30, 12, 4, 18, '#6e482a', OUTLINE);
    px(ctx, 12, 18, '#4a301d', 18, 2);
    // Golden shingled roof matching village houses!
    pOutlineRect(ctx, 3, 4, 36, 11, '#d99e42', OUTLINE);
    px(ctx, 5, 5, '#f0c46c', 32, 3);
    px(ctx, 5, 11, '#a66b21', 32, 3);
    for (let x = 7; x < 34; x += 6) px(ctx, x, 9, '#855117', 4, 1);
    // Rope & bucket
    px(ctx, 20, 15, '#d4bc8c', 2, 12);
    pOutlineRect(ctx, 18, 23, 6, 5, '#8c5e3a', OUTLINE);
    this.cache.set(key, c);
    return c;
  }

  public getChest(glow = true): HTMLCanvasElement {
    const key = `int_chest_${glow ? 1 : 0}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    const [c, ctx] = makePixelCanvas(26, 22);
    px(ctx, 2, 17, 'rgba(30,22,14,0.34)', 22, 4);
    pOutlineRect(ctx, 2, 4, 22, 15, '#8a5229', OUTLINE);
    px(ctx, 3, 5, '#b87642', 20, 5);
    // Gold brass bands & lock
    px(ctx, 5, 4, '#d9a43b', 3, 15);
    px(ctx, 18, 4, '#d9a43b', 3, 15);
    pOutlineRect(ctx, 10, 9, 6, 6, glow ? '#f7d55e' : '#a8a296', OUTLINE);
    px(ctx, 12, 11, '#4a3519', 2, 2);
    this.cache.set(key, c);
    return c;
  }

  // ===========================================================================
  // INTERIOR FURNITURE & ORNATE PERSIAN RUG (pixel-art crisp)
  // ===========================================================================
  public getPersianRug(): HTMLCanvasElement {
    const key = 'int_rug';
    const hit = this.cache.get(key);
    if (hit) return hit;
    const [c, ctx] = makePixelCanvas(112, 76);
    pOutlineRect(ctx, 0, 0, 112, 76, '#872429', OUTLINE);
    // Deep indigo border
    ctx.strokeStyle = '#1e2f47';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 102, 66);
    // Golden geometric frame
    ctx.strokeStyle = '#dfb054';
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 9, 94, 58);
    // Tiny border diamonds
    for (let x = 14; x < 98; x += 8) {
      px(ctx, x, 4, '#f0cb75', 2, 2);
      px(ctx, x, 70, '#f0cb75', 2, 2);
    }
    // Central medallion
    px(ctx, 40, 26, '#1e2f47', 32, 24);
    px(ctx, 44, 22, '#1e2f47', 24, 32);
    px(ctx, 44, 28, '#dfb054', 24, 20);
    px(ctx, 48, 31, '#872429', 16, 14);
    px(ctx, 53, 35, '#f2d37c', 6, 6);
    this.cache.set(key, c);
    return c;
  }

  public getInteriorFurniture(kind: string): HTMLCanvasElement {
    const key = `furn_${kind}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    let c: HTMLCanvasElement;
    if (kind === 'sofa') {
      const [cv, ctx] = makePixelCanvas(58, 28);
      pOutlineRect(ctx, 2, 2, 54, 24, '#3d6b80', OUTLINE);
      pOutlineRect(ctx, 6, 8, 46, 16, '#588ea6', OUTLINE);
      px(ctx, 8, 9, '#73adc7', 20, 4);
      px(ctx, 30, 9, '#73adc7', 20, 4);
      px(ctx, 29, 9, '#2e5161', 1, 14);
      c = cv;
    } else if (kind === 'table' || kind === 'desk') {
      const [cv, ctx] = makePixelCanvas(50, 30);
      pOutlineRect(ctx, 2, 2, 46, 26, '#8f5e36', OUTLINE);
      px(ctx, 4, 4, '#b88352', 42, 4);
      px(ctx, 4, 14, '#6b4425', 42, 1);
      if (kind === 'desk') {
        pOutlineRect(ctx, 16, 7, 16, 12, '#f5ebd6', OUTLINE);
        px(ctx, 18, 10, '#6e6254', 10, 1);
        px(ctx, 18, 13, '#6e6254', 8, 1);
        pOutlineRect(ctx, 36, 7, 6, 7, '#f2b84b', OUTLINE);
      } else {
        pOutlineRect(ctx, 12, 8, 6, 6, '#e0d6c2', OUTLINE);
        pOutlineRect(ctx, 28, 9, 8, 5, '#d99e42', OUTLINE);
      }
      c = cv;
    } else if (kind === 'bookshelf') {
      const [cv, ctx] = makePixelCanvas(64, 24);
      pOutlineRect(ctx, 2, 2, 60, 20, '#6b4425', OUTLINE);
      px(ctx, 4, 4, '#362112', 56, 16);
      const bCols = ['#c43b31', '#3b7ea3', '#529446', '#e0b042', '#7c4c91', '#d97836'];
      for (let i = 0; i < 11; i++) {
        px(ctx, 5 + i * 5, 5, bCols[i % bCols.length], 4, 14);
        px(ctx, 6 + i * 5, 6, '#ffffff', 1, 2);
      }
      px(ctx, 4, 11, '#6b4425', 56, 2);
      c = cv;
    } else if (kind === 'bed') {
      const [cv, ctx] = makePixelCanvas(44, 60);
      pOutlineRect(ctx, 2, 2, 40, 56, '#6e4526', OUTLINE);
      px(ctx, 4, 6, '#f2ede2', 36, 48);
      // Quilted blanket
      pOutlineRect(ctx, 4, 22, 36, 32, '#417899', OUTLINE);
      px(ctx, 6, 24, '#609bbd', 32, 4);
      px(ctx, 6, 32, '#2f5a75', 32, 2);
      // Pillow
      pOutlineRect(ctx, 8, 8, 28, 12, '#ffffff', '#9aa3a8');
      c = cv;
    } else if (kind === 'kitchen_counter') {
      const [cv, ctx] = makePixelCanvas(76, 24);
      pOutlineRect(ctx, 2, 2, 72, 20, '#d9cfc0', OUTLINE);
      px(ctx, 4, 4, '#efe9dd', 68, 3);
      pOutlineRect(ctx, 18, 6, 18, 12, '#9ab0bd', OUTLINE);
      px(ctx, 26, 7, '#5a6b75', 2, 5);
      pOutlineRect(ctx, 48, 6, 18, 12, '#3a3f45', OUTLINE);
      px(ctx, 51, 9, '#d95338', 4, 4);
      px(ctx, 59, 9, '#d95338', 4, 4);
      c = cv;
    } else if (kind === 'wardrobe') {
      const [cv, ctx] = makePixelCanvas(46, 24);
      pOutlineRect(ctx, 2, 2, 42, 20, '#7a4e2d', OUTLINE);
      px(ctx, 22, 3, '#3b2413', 2, 18);
      px(ctx, 18, 11, '#f2c45a', 2, 2);
      px(ctx, 26, 11, '#f2c45a', 2, 2);
      c = cv;
    } else if (kind === 'chair') {
      const [cv, ctx] = makePixelCanvas(18, 18);
      pOutlineRect(ctx, 2, 2, 14, 14, '#a67242', OUTLINE);
      px(ctx, 4, 4, '#c7935e', 10, 4);
      c = cv;
    } else if (kind === 'safe') {
      const [cv, ctx] = makePixelCanvas(24, 22);
      pOutlineRect(ctx, 2, 2, 20, 18, '#4d5863', OUTLINE);
      px(ctx, 4, 4, '#6b7885', 16, 3);
      pOutlineRect(ctx, 8, 8, 8, 8, '#f5b842', OUTLINE);
      px(ctx, 11, 11, '#3b2d14', 2, 2);
      c = cv;
    } else if (kind === 'radio') {
      const [cv, ctx] = makePixelCanvas(22, 16);
      pOutlineRect(ctx, 2, 2, 18, 12, '#4a3c30', OUTLINE);
      px(ctx, 4, 4, '#68e882', 8, 5);
      px(ctx, 14, 5, '#d4c3aa', 3, 3);
      c = cv;
    } else if (kind === 'bathtub') {
      const [cv, ctx] = makePixelCanvas(46, 26);
      pOutlineRect(ctx, 2, 2, 42, 22, '#f0f4f7', OUTLINE);
      pOutlineRect(ctx, 6, 6, 34, 14, '#7ac6e0', '#8faab8');
      px(ctx, 9, 8, '#c7effc', 12, 3);
      c = cv;
    } else if (kind === 'plant') {
      const [cv, ctx] = makePixelCanvas(22, 26);
      pOutlineRect(ctx, 6, 15, 10, 9, '#b85a3a', OUTLINE);
      px(ctx, 4, 6, OUTLINE, 14, 10);
      px(ctx, 5, 7, '#3c8534', 12, 8);
      px(ctx, 7, 4, '#6ab83d', 8, 6);
      c = cv;
    } else if (kind === 'lamp') {
      const [cv, ctx] = makePixelCanvas(16, 18);
      px(ctx, 6, 10, '#59422c', 4, 7);
      pOutlineRect(ctx, 3, 3, 10, 8, '#fae298', OUTLINE);
      px(ctx, 5, 5, '#fff9db', 6, 3);
      c = cv;
    } else {
      c = this.buildCrate();
    }

    this.cache.set(key, c);
    return c;
  }
}
