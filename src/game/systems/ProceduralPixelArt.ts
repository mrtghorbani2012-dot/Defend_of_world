import Phaser from 'phaser';
import { validateSpriteSheetCanvas } from '../utils/assetValidation';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Deterministic pseudo-random for rich pixel dithering */
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function registerCanvas(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement) {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, canvas);
}

// =============================================================================
// CHARACTER SPRITESHEET GENERATOR (32x48, 4 cols x 4 rows)
// Rows: 0=down, 1=left, 2=right, 3=up
// Cols: 0=idle, 1=walkA (left leg fwd), 2=idle2 (subtle breath), 3=walkB (right leg fwd)
// =============================================================================
interface CharPalette {
  hair: string;
  hairHi: string;
  skin: string;
  skinShade: string;
  eye: string;
  coat: string;
  coatDark: string;
  coatHi: string;
  accent?: string;
  accentDark?: string;
  pants: string;
  pantsDark: string;
  boots: string;
  glove?: string;
  satchel?: string;
  outline: string;
  hunched?: boolean;
  torn?: boolean;
  glasses?: boolean;
  beard?: string;
  apron?: string;
  stethoscope?: boolean;
  broad?: boolean;
}

function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: number, // 0=down, 1=left, 2=right, 3=up
  frame: number, // 0=idle, 1=stepA, 2=idle2, 3=stepB
  p: CharPalette,
) {
  const isStepA = frame === 1;
  const isStepB = frame === 3;
  const isWalking = isStepA || isStepB;
  const bob = isWalking ? -1 : frame === 2 ? 1 : 0;
  const hunch = p.hunched ? 2 : 0;
  const wShift = p.broad ? 1 : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fillRect(ox + 8, oy + 42, 16, 4);
  ctx.fillRect(ox + 10, oy + 41, 12, 6);

  const cx = ox + 16;
  const feetY = oy + 43;

  // Alternating leg strides (clearly visible walk animation!)
  let leftLegX = cx - 5;
  let rightLegX = cx + 1;
  let leftLegY = feetY - 12;
  let rightLegY = feetY - 12;
  let leftFootDrop = 0;
  let rightFootDrop = 0;
  let armSwingL = 0;
  let armSwingR = 0;

  if (dir === 0 || dir === 3) {
    // Front / back walking stride: lift & extend alternating legs clearly
    if (isStepA) {
      leftLegY -= 3;
      leftFootDrop = -2;
      rightLegY += 1;
      rightFootDrop = 1;
      armSwingL = 2;
      armSwingR = -2;
    } else if (isStepB) {
      rightLegY -= 3;
      rightFootDrop = -2;
      leftLegY += 1;
      leftFootDrop = 1;
      armSwingL = -2;
      armSwingR = 2;
    }
  } else {
    // Side walking stride (left=1, right=2): scissors leg spread!
    const spread = isStepA ? 4 : isStepB ? -4 : 0;
    leftLegX = cx - 2 + spread;
    rightLegX = cx - 2 - spread;
    leftFootDrop = isStepA ? -1 : isStepB ? 0 : 0;
    rightFootDrop = isStepB ? -1 : isStepA ? 0 : 0;
    armSwingL = isStepA ? -3 : isStepB ? 3 : 0;
    armSwingR = -armSwingL;
  }

  // --- LEGS & BOOTS ---
  if (dir === 0 || dir === 3) {
    // Left Leg
    px(ctx, leftLegX - 1, leftLegY, 6, 10, p.outline);
    px(ctx, leftLegX, leftLegY, 4, 9, p.pants);
    px(ctx, leftLegX, leftLegY, 1, 9, p.pantsDark);
    // Left Boot
    px(ctx, leftLegX - 1, feetY - 4 + leftFootDrop, 6, 5, p.outline);
    px(ctx, leftLegX, feetY - 3 + leftFootDrop, 4, 3, p.boots);
    px(ctx, leftLegX, feetY - 1 + leftFootDrop, 4, 1, '#2b1b10');

    // Right Leg
    px(ctx, rightLegX - 1, rightLegY, 6, 10, p.outline);
    px(ctx, rightLegX, rightLegY, 4, 9, p.pants);
    px(ctx, rightLegX + 3, rightLegY, 1, 9, p.pantsDark);
    // Right Boot
    px(ctx, rightLegX - 1, feetY - 4 + rightFootDrop, 6, 5, p.outline);
    px(ctx, rightLegX, feetY - 3 + rightFootDrop, 4, 3, p.boots);
    px(ctx, rightLegX, feetY - 1 + rightFootDrop, 4, 1, '#2b1b10');
  } else {
    // Back leg first
    px(ctx, rightLegX - 2, rightLegY + rightFootDrop, 6, 11, p.outline);
    px(ctx, rightLegX - 1, rightLegY + rightFootDrop, 4, 8, p.pantsDark);
    px(ctx, rightLegX - 1, feetY - 4 + rightFootDrop, 6, 4, p.outline);
    px(ctx, rightLegX, feetY - 3 + rightFootDrop, 4, 2, p.boots);

    // Front leg
    px(ctx, leftLegX - 2, leftLegY + leftFootDrop, 6, 11, p.outline);
    px(ctx, leftLegX - 1, leftLegY + leftFootDrop, 4, 8, p.pants);
    px(ctx, leftLegX - 1, feetY - 4 + leftFootDrop, 6, 4, p.outline);
    px(ctx, leftLegX + (dir === 2 ? 0 : -1), feetY - 3 + leftFootDrop, 5, 2, p.boots);
  }

  // --- TORSO / JACKET ---
  const torsoY = oy + 20 + bob + hunch;
  const torsoW = (dir === 0 || dir === 3 ? 14 : 10) + wShift * 2;
  const torsoX = cx - Math.floor(torsoW / 2);

  // Back arm (side view)
  if (dir === 1 || dir === 2) {
    const bx = cx - 2 + Math.round(armSwingR * 0.8);
    px(ctx, bx - 1, torsoY + 2, 5, 10, p.outline);
    px(ctx, bx, torsoY + 3, 3, 6, p.coatDark);
    px(ctx, bx, torsoY + 9, 3, 3, p.glove ?? p.skinShade);
  }

  // Coat outline & fill
  px(ctx, torsoX - 1, torsoY - 1, torsoW + 2, 14, p.outline);
  px(ctx, torsoX, torsoY, torsoW, 12, p.coat);
  px(ctx, torsoX, torsoY, 2, 12, p.coatHi);
  px(ctx, torsoX + torsoW - 2, torsoY, 2, 12, p.coatDark);
  px(ctx, torsoX, torsoY + 10, torsoW, 2, p.coatDark);

  // Torn hem detail for infected
  if (p.torn) {
    px(ctx, torsoX + 2, torsoY + 10, 2, 3, p.coatDark);
    px(ctx, torsoX + 6, torsoY + 11, 2, 2, p.pantsDark);
    px(ctx, torsoX + 4, torsoY + 5, 2, 2, p.coatDark);
  }

  // Center zipper / buttons / apron / stethoscope
  if (dir === 0) {
    if (p.apron) {
      px(ctx, torsoX + 2, torsoY + 2, torsoW - 4, 10, p.apron);
      px(ctx, torsoX + 2, torsoY + 2, 1, 10, '#3a2d24');
      px(ctx, torsoX + torsoW - 3, torsoY + 2, 1, 10, '#3a2d24');
    } else {
      px(ctx, cx - 1, torsoY + 1, 2, 10, p.coatDark);
      px(ctx, cx, torsoY + 3, 1, 1, '#d8d2c5');
      px(ctx, cx, torsoY + 6, 1, 1, '#d8d2c5');
    }
    if (p.stethoscope) {
      px(ctx, cx - 4, torsoY + 1, 1, 6, '#38464e');
      px(ctx, cx + 3, torsoY + 1, 1, 6, '#38464e');
      px(ctx, cx - 3, torsoY + 6, 6, 1, '#38464e');
      px(ctx, cx + 2, torsoY + 7, 2, 2, '#99a8b2');
    }
  }

  // Cross-body satchel strap & pouch (Hero signature!)
  if (p.satchel) {
    if (dir === 0) {
      for (let i = 0; i < 10; i++) {
        px(ctx, torsoX + 2 + Math.floor(i * 0.9), torsoY + 1 + i, 2, 2, p.satchel);
      }
      px(ctx, torsoX + torsoW - 2, torsoY + 8, 5, 5, p.outline);
      px(ctx, torsoX + torsoW - 1, torsoY + 9, 3, 3, p.satchel);
    } else if (dir === 3) {
      for (let i = 0; i < 10; i++) {
        px(ctx, torsoX + torsoW - 4 - Math.floor(i * 0.9), torsoY + 1 + i, 2, 2, p.satchel);
      }
      px(ctx, torsoX - 2, torsoY + 8, 5, 5, p.outline);
      px(ctx, torsoX - 1, torsoY + 9, 3, 3, p.satchel);
    } else if (dir === 1 || dir === 2) {
      const sideX = dir === 1 ? torsoX + torsoW - 2 : torsoX - 2;
      px(ctx, sideX, torsoY + 7, 4, 5, p.outline);
      px(ctx, sideX + 1, torsoY + 8, 2, 3, p.satchel);
    }
  }

  // Arms (front / back view)
  if (dir === 0 || dir === 3) {
    const laY = torsoY + 1 + armSwingL;
    const raY = torsoY + 1 + armSwingR;
    // Left Arm
    px(ctx, torsoX - 4, laY, 4, 10, p.outline);
    px(ctx, torsoX - 3, laY + 1, 2, 6, p.coat);
    px(ctx, torsoX - 3, laY + 7, 2, 2, p.glove ?? p.skin);
    // Right Arm
    px(ctx, torsoX + torsoW, raY, 4, 10, p.outline);
    px(ctx, torsoX + torsoW + 1, raY + 1, 2, 6, p.coatDark);
    px(ctx, torsoX + torsoW + 1, raY + 7, 2, 2, p.glove ?? p.skin);
  } else {
    // Front arm swinging clearly
    const fx = cx - 2 + Math.round(armSwingL * 0.9);
    const reachOut = p.hunched ? (dir === 2 ? 3 : -3) : 0;
    px(ctx, fx - 1 + reachOut, torsoY + 2, 5, 9, p.outline);
    px(ctx, fx + reachOut, torsoY + 3, 3, 5, p.coat);
    px(ctx, fx + reachOut, torsoY + 8, 3, 2, p.glove ?? p.skin);
  }

  // --- SCARF / ACCENT ---
  if (p.accent) {
    const scarfY = torsoY - 1;
    px(ctx, torsoX - 1, scarfY, torsoW + 2, 4, p.outline);
    px(ctx, torsoX, scarfY, torsoW, 3, p.accent);
    px(ctx, torsoX + 1, scarfY, torsoW - 2, 1, p.accentDark ?? p.accent);
    // Scarf fluttering tail on walk
    const tailOffset = isStepA ? -1 : isStepB ? 1 : 0;
    if (dir === 0) {
      px(ctx, torsoX + 2, scarfY + 3, 3, 5, p.outline);
      px(ctx, torsoX + 3, scarfY + 3, 2, 4, p.accent);
    } else if (dir === 3) {
      px(ctx, torsoX + 4 + tailOffset, scarfY + 3, 4, 6, p.outline);
      px(ctx, torsoX + 5 + tailOffset, scarfY + 3, 2, 5, p.accent);
    } else if (dir === 1) {
      px(ctx, torsoX + torsoW - 1, scarfY + 1 + tailOffset, 5, 3, p.outline);
      px(ctx, torsoX + torsoW, scarfY + 2 + tailOffset, 3, 1, p.accent);
    } else if (dir === 2) {
      px(ctx, torsoX - 4, scarfY + 1 + tailOffset, 5, 3, p.outline);
      px(ctx, torsoX - 3, scarfY + 2 + tailOffset, 3, 1, p.accent);
    }
  }

  // --- HEAD & HAIR ---
  const headY = oy + 6 + bob + hunch;
  const headX = cx - 7 + (p.hunched && dir === 2 ? 1 : p.hunched && dir === 1 ? -1 : 0);

  // Head outline
  px(ctx, headX, headY + 2, 14, 12, p.outline);
  px(ctx, headX + 1, headY, 12, 14, p.outline);
  // Face / skin fill
  px(ctx, headX + 1, headY + 2, 12, 11, p.skin);
  px(ctx, headX + 1, headY + 11, 12, 2, p.skinShade);

  if (dir === 0) {
    // Down-facing: eyes, nose blush, hair
    px(ctx, headX + 3, headY + 7, 2, 3, p.eye);
    px(ctx, headX + 9, headY + 7, 2, 3, p.eye);
    if (!p.hunched) {
      px(ctx, headX + 3, headY + 7, 1, 1, '#ffffff');
      px(ctx, headX + 9, headY + 7, 1, 1, '#ffffff');
    }
    if (p.glasses) {
      px(ctx, headX + 2, headY + 6, 4, 1, '#26323a');
      px(ctx, headX + 8, headY + 6, 4, 1, '#26323a');
      px(ctx, headX + 6, headY + 7, 2, 1, '#26323a');
      px(ctx, headX + 2, headY + 9, 4, 1, '#26323a');
      px(ctx, headX + 8, headY + 9, 4, 1, '#26323a');
    }
    if (p.beard) {
      px(ctx, headX + 2, headY + 10, 10, 3, p.beard);
      px(ctx, headX + 5, headY + 11, 4, 1, '#dcd5cb');
    } else if (p.hunched) {
      px(ctx, headX + 5, headY + 11, 4, 1, '#4d544f');
    } else {
      px(ctx, headX + 5, headY + 11, 4, 1, p.skinShade);
    }
    // Hair top + messy bangs
    px(ctx, headX, headY - 1, 14, 6, p.outline);
    px(ctx, headX + 1, headY, 12, 4, p.hair);
    px(ctx, headX + 2, headY + 1, 5, 2, p.hairHi);
    px(ctx, headX + 1, headY + 4, 3, 2, p.hair);
    px(ctx, headX + 5, headY + 4, 2, 1, p.hair);
    px(ctx, headX + 10, headY + 4, 3, 2, p.hair);
    // Side messy tufts
    px(ctx, headX - 1, headY + 2, 2, 4, p.hair);
    px(ctx, headX + 13, headY + 2, 2, 4, p.hair);
  } else if (dir === 3) {
    // Up-facing: full back of hair
    px(ctx, headX, headY - 1, 14, 12, p.outline);
    px(ctx, headX + 1, headY, 12, 10, p.hair);
    px(ctx, headX + 2, headY + 1, 6, 3, p.hairHi);
    px(ctx, headX + 1, headY + 9, 12, 2, '#1f1510');
    px(ctx, headX - 1, headY + 2, 2, 4, p.hair);
    px(ctx, headX + 13, headY + 2, 2, 4, p.hair);
  } else {
    // Side facing (1=left, 2=right)
    const isLeft = dir === 1;
    px(ctx, headX, headY - 1, 14, 6, p.outline);
    px(ctx, headX + 1, headY, 12, 4, p.hair);
    px(ctx, headX + 2, headY + 1, 5, 2, p.hairHi);
    // Side hair covering back of head
    const backX = isLeft ? headX + 8 : headX + 1;
    px(ctx, backX, headY + 3, 5, 7, p.hair);
    // Single visible side eye
    const eyeX = isLeft ? headX + 3 : headX + 9;
    px(ctx, eyeX, headY + 7, 2, 3, p.eye);
    if (!p.hunched) {
      px(ctx, eyeX, headY + 7, 1, 1, '#ffffff');
    }
    if (p.beard) {
      const bx = isLeft ? headX + 1 : headX + 6;
      px(ctx, bx, headY + 10, 7, 3, p.beard);
    }
    if (p.glasses) {
      px(ctx, eyeX - 1, headY + 6, 4, 1, '#26323a');
      px(ctx, eyeX - 1, headY + 9, 4, 1, '#26323a');
    }
  }
}

function buildCharacterSheet(scene: Phaser.Scene, key: string, palette: CharPalette) {
  const fw = 32;
  const fh = 48;
  const [canvas, ctx] = makeCanvas(fw * 4, fh * 4);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      drawCharacterFrame(ctx, col * fw, row * fh, row, col, palette);
    }
  }
  const report = validateSpriteSheetCanvas(key, canvas, fw, fh);
  if (!report.valid) {
    console.warn('Invalid generated spritesheet:', report);
  }
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, {
    frameWidth: fw,
    frameHeight: fh,
  });
}

// =============================================================================
// TERRAIN TILES (32x32)
// =============================================================================
function buildTerrainTiles(scene: Phaser.Scene) {
  const T = 32;

  // 0: Lush residential grass
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#4e8a45');
    for (let i = 0; i < 48; i++) {
      const x = Math.floor(hash(i * 3.1) * T);
      const y = Math.floor(hash(i * 7.7) * T);
      px(ctx, x, y, 2, 1, i % 3 === 0 ? '#5ea052' : '#427839');
    }
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(hash(i * 19.3) * (T - 2));
      const y = Math.floor(hash(i * 11.9) * (T - 3));
      px(ctx, x, y, 1, 3, '#6cb35c');
      px(ctx, x + 1, y + 1, 1, 2, '#3a6b33');
    }
    registerCanvas(scene, 'tile_0', c);
  }

  // 1: Wildflower grass
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#4e8a45');
    for (let i = 0; i < 36; i++) {
      px(ctx, Math.floor(hash(i * 4.3) * T), Math.floor(hash(i * 9.1) * T), 2, 1, '#5ca050');
    }
    const flowers = [
      { x: 6, y: 7, col: '#f7d86b' },
      { x: 21, y: 12, col: '#f2f0e6' },
      { x: 11, y: 23, col: '#e88b9c' },
      { x: 24, y: 25, col: '#f7d86b' },
    ];
    flowers.forEach((f) => {
      px(ctx, f.x, f.y + 2, 1, 2, '#2d5c27');
      px(ctx, f.x - 1, f.y, 3, 2, f.col);
      px(ctx, f.x, f.y, 1, 1, '#e89d30');
    });
    registerCanvas(scene, 'tile_1', c);
  }

  // 2: Warm dirt path
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#b59268');
    for (let i = 0; i < 65; i++) {
      const x = Math.floor(hash(i * 2.7 + 10) * T);
      const y = Math.floor(hash(i * 5.9 + 4) * T);
      px(ctx, x, y, 2, 1, i % 3 === 0 ? '#c9a87c' : i % 3 === 1 ? '#9d7c54' : '#ab8960');
    }
    // Small pebbles
    px(ctx, 7, 11, 2, 2, '#8b745d');
    px(ctx, 22, 21, 3, 2, '#8b745d');
    px(ctx, 23, 21, 1, 1, '#c4b39d');
    registerCanvas(scene, 'tile_2', c);
  }

  // 3: Cobblestone road
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#6e6a63'); // Mortar
    const stones = [
      [1, 1, 9, 6], [11, 1, 10, 6], [22, 1, 9, 6],
      [1, 8, 6, 7], [8, 8, 11, 7], [20, 8, 11, 7],
      [1, 16, 10, 6], [12, 16, 9, 6], [22, 16, 9, 6],
      [1, 23, 7, 8], [9, 23, 12, 8], [22, 23, 9, 8],
    ];
    stones.forEach(([x, y, w, h], idx) => {
      const shade = idx % 3 === 0 ? '#9c968b' : idx % 3 === 1 ? '#a8a196' : '#8f897f';
      px(ctx, x, y, w, h, shade);
      px(ctx, x + 1, y, w - 2, 1, '#bdb6aa');
      px(ctx, x, y + h - 1, w, 1, '#7a756c');
    });
    registerCanvas(scene, 'tile_3', c);
  }

  // 4: Tall grass edge
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#396b34');
    for (let i = 0; i < 32; i++) {
      px(ctx, Math.floor(hash(i * 6.3) * T), Math.floor(hash(i * 3.9) * T), 2, 3, '#4c8744');
    }
    registerCanvas(scene, 'tile_4', c);
  }

  // 5: Shimmering water (pond / canal)
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#2d6c87');
    for (let y = 0; y < T; y += 4) {
      px(ctx, 0, y, T, 2, y % 8 === 0 ? '#327896' : '#29617a');
    }
    px(ctx, 4, 6, 8, 1, '#68b2cf');
    px(ctx, 18, 14, 9, 1, '#68b2cf');
    px(ctx, 7, 24, 10, 1, '#5ca2bf');
    px(ctx, 22, 27, 6, 1, '#7bc4de');
    registerCanvas(scene, 'tile_5', c);
  }

  // 6: Cracked industrial asphalt
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#3f444a');
    for (let i = 0; i < 80; i++) {
      const x = Math.floor(hash(i * 5.2 + 21) * T);
      const y = Math.floor(hash(i * 8.4 + 13) * T);
      px(ctx, x, y, 1, 1, i % 2 === 0 ? '#4a5058' : '#35393e');
    }
    // Hairline crack
    px(ctx, 8, 10, 4, 1, '#2b2e33');
    px(ctx, 11, 11, 3, 1, '#2b2e33');
    px(ctx, 14, 12, 2, 1, '#2b2e33');
    registerCanvas(scene, 'tile_6', c);
  }

  // 7: Asphalt road lane stripe
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#3f444a');
    for (let i = 0; i < 50; i++) {
      px(ctx, Math.floor(hash(i * 3.8) * T), Math.floor(hash(i * 7.2) * T), 1, 1, '#4a5058');
    }
    px(ctx, 4, 14, 24, 4, '#d9ab3e');
    px(ctx, 6, 14, 5, 1, '#edd07e');
    px(ctx, 15, 17, 6, 1, '#a88128');
    registerCanvas(scene, 'tile_7', c);
  }

  // 8: Industrial concrete yard slab
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#6c7378');
    px(ctx, 0, 0, T, 1, '#828a90');
    px(ctx, 0, 0, 1, T, '#828a90');
    px(ctx, 0, T - 1, T, 1, '#52585d');
    px(ctx, T - 1, 0, 1, T, '#52585d');
    for (let i = 0; i < 40; i++) {
      px(ctx, Math.floor(hash(i * 4.4) * (T - 2)) + 1, Math.floor(hash(i * 9.7) * (T - 2)) + 1, 2, 1, i % 2 === 0 ? '#777e84' : '#60676c');
    }
    registerCanvas(scene, 'tile_8', c);
  }

  // 9: Gravel / oil-stained industrial ground
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#5e5b54');
    for (let i = 0; i < 80; i++) {
      const x = Math.floor(hash(i * 3.7 + 7) * T);
      const y = Math.floor(hash(i * 6.9 + 11) * T);
      px(ctx, x, y, 2, 1, i % 4 === 0 ? '#757168' : i % 4 === 1 ? '#4d4a44' : '#69655d');
    }
    registerCanvas(scene, 'tile_9', c);
  }

  // 10: Steel bridge deck
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#5c6a73');
    for (let y = 0; y < T; y += 8) {
      px(ctx, 0, y, T, 1, '#3b454d');
      px(ctx, 0, y + 1, T, 1, '#798994');
    }
    // Diamond plate rivets
    for (let y = 4; y < T; y += 8) {
      for (let x = 4; x < T; x += 8) {
        px(ctx, x, y, 2, 1, '#8c9ca6');
        px(ctx, x + 1, y + 1, 1, 1, '#434f57');
      }
    }
    registerCanvas(scene, 'tile_10', c);
  }

  // 11: Hazard floor border (yellow/black industrial stripes)
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#5f666c');
    for (let i = -T; i < T * 2; i += 8) {
      ctx.fillStyle = '#c99b2a';
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 4, 0);
      ctx.lineTo(i + 4 - 8, 6);
      ctx.lineTo(i - 8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(i, T - 6);
      ctx.lineTo(i + 4, T - 6);
      ctx.lineTo(i + 4 - 8, T);
      ctx.lineTo(i - 8, T);
      ctx.closePath();
      ctx.fill();
    }
    registerCanvas(scene, 'tile_11', c);
  }

  // 12: Hospital courtyard paving
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#c2c8c9');
    px(ctx, 0, 0, 16, 16, '#cfd5d6');
    px(ctx, 16, 16, 16, 16, '#cfd5d6');
    px(ctx, 15, 0, 1, T, '#9ea8ab');
    px(ctx, 0, 15, T, 1, '#9ea8ab');
    px(ctx, 31, 0, 1, T, '#9ea8ab');
    px(ctx, 0, 31, T, 1, '#9ea8ab');
    registerCanvas(scene, 'tile_12', c);
  }

  // 13: Hospital lobby ceramic tile
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#d8e3e6');
    px(ctx, 0, 0, 15, 15, '#e6f0f2');
    px(ctx, 16, 16, 15, 15, '#e6f0f2');
    px(ctx, 15, 0, 1, T, '#b5c7cc');
    px(ctx, 0, 15, T, 1, '#b5c7cc');
    registerCanvas(scene, 'tile_13', c);
  }

  // 14: Treatment room mint tile
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#c3dfd9');
    px(ctx, 0, 0, 15, 15, '#d4ebe6');
    px(ctx, 16, 16, 15, 15, '#d4ebe6');
    px(ctx, 15, 0, 1, T, '#9bc2ba');
    px(ctx, 0, 15, T, 1, '#9bc2ba');
    registerCanvas(scene, 'tile_14', c);
  }

  // 15: Research Lab clean blue-white tile
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#c8dce8');
    px(ctx, 0, 0, 15, 15, '#dcebf2');
    px(ctx, 16, 16, 15, 15, '#dcebf2');
    px(ctx, 15, 0, 1, T, '#9cb8c9');
    px(ctx, 0, 15, T, 1, '#9cb8c9');
    registerCanvas(scene, 'tile_15', c);
  }

  // 16: Pharmacy warm slate tile
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#cdc7be');
    px(ctx, 0, 0, 15, 15, '#dad5cd');
    px(ctx, 16, 16, 15, 15, '#dad5cd');
    px(ctx, 15, 0, 1, T, '#aba397');
    px(ctx, 0, 15, T, 1, '#aba397');
    registerCanvas(scene, 'tile_16', c);
  }

  // 17: Doctor's office wood planks
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#9e744e');
    for (let y = 0; y < T; y += 8) {
      px(ctx, 0, y, T, 7, y % 16 === 0 ? '#aa7f56' : '#946b47');
      px(ctx, 0, y + 7, T, 1, '#6e4e33');
    }
    px(ctx, 10, 0, 1, 8, '#6e4e33');
    px(ctx, 22, 8, 1, 8, '#6e4e33');
    px(ctx, 7, 16, 1, 8, '#6e4e33');
    px(ctx, 26, 24, 1, 8, '#6e4e33');
    registerCanvas(scene, 'tile_17', c);
  }

  // 18: Perimeter dense hedge / rock border (impassable)
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, T, '#1f3622');
    for (let i = 0; i < 36; i++) {
      const x = Math.floor(hash(i * 5.7) * 26) + 1;
      const y = Math.floor(hash(i * 8.1) * 24) + 1;
      px(ctx, x, y, 5, 5, i % 3 === 0 ? '#2f5432' : i % 3 === 1 ? '#3b663d' : '#264528');
    }
    px(ctx, 0, 28, T, 4, '#182b1a');
    registerCanvas(scene, 'tile_18', c);
  }

  // 19: Hospital exterior wall
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, 10, '#4f6d78'); // Cap
    px(ctx, 0, 1, T, 2, '#6c8d99');
    px(ctx, 0, 10, T, 18, '#b5c2c7'); // Facade
    px(ctx, 0, 10, T, 2, '#cad5d9');
    px(ctx, 0, 22, T, 2, '#2a8c82'); // Medical teal stripe
    px(ctx, 0, 28, T, 4, '#6a787d'); // Plinth
    px(ctx, 15, 10, 1, 18, '#9aa8ad');
    registerCanvas(scene, 'tile_19', c);
  }

  // 20: Interior partition wall
  {
    const [c, ctx] = makeCanvas(T, T);
    px(ctx, 0, 0, T, 12, '#3d4f59');
    px(ctx, 0, 1, T, 2, '#5a707c');
    px(ctx, 0, 12, T, 16, '#c8d0d4');
    px(ctx, 0, 28, T, 4, '#5a6970');
    registerCanvas(scene, 'tile_20', c);
  }
}

// =============================================================================
// DETAILED MULTI-TILE BUILDINGS
// =============================================================================
function buildHouse(
  scene: Phaser.Scene,
  key: string,
  roofMain: string,
  roofDark: string,
  roofHi: string,
  wallColor: string,
  wallShade: string,
  isShop = false,
) {
  const W = 160;
  const H = 128;
  const [c, ctx] = makeCanvas(W, H);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(6, H - 10, W - 4, 10);

  // Pitched tiled roof (top half)
  px(ctx, 4, 8, W - 8, 56, '#1f1814'); // Outline
  px(ctx, 6, 10, W - 12, 52, roofMain);
  // Roof shingle rows
  for (let y = 14; y < 60; y += 8) {
    px(ctx, 6, y, W - 12, 2, roofDark);
    for (let x = 10 + ((y / 8) % 2) * 6; x < W - 10; x += 14) {
      px(ctx, x, y + 2, 10, 4, roofHi);
      px(ctx, x + 10, y + 2, 2, 5, roofDark);
    }
  }
  // Ridge beam
  px(ctx, 6, 8, W - 12, 5, roofDark);
  px(ctx, 8, 9, W - 16, 2, roofHi);
  // Roof overhang shadow
  px(ctx, 8, 62, W - 16, 4, 'rgba(0,0,0,0.28)');

  // Chimney
  px(ctx, 118, 2, 18, 26, '#261b18');
  px(ctx, 120, 4, 14, 22, '#8c5344');
  px(ctx, 120, 4, 14, 4, '#b06d5c');
  px(ctx, 118, 2, 18, 4, '#4d322c');

  // Masonry Walls
  px(ctx, 8, 62, W - 16, 58, '#261e1a');
  px(ctx, 10, 62, W - 20, 54, wallColor);
  px(ctx, 10, 62, 6, 54, wallShade);
  px(ctx, W - 16, 62, 6, 54, wallShade);
  // Stone foundation plinth
  px(ctx, 10, 106, W - 20, 10, '#787166');
  for (let x = 14; x < W - 14; x += 16) {
    px(ctx, x, 106, 1, 10, '#59534b');
    px(ctx, x + 2, 108, 12, 3, '#8f877b');
  }

  // Front wooden door centered
  px(ctx, 65, 80, 28, 36, '#2b1c14');
  px(ctx, 68, 83, 22, 33, isShop ? '#4c6d75' : '#7a4b2a');
  px(ctx, 70, 86, 18, 12, isShop ? '#a8d5e5' : '#633c20');
  px(ctx, 70, 100, 18, 12, '#633c20');
  px(ctx, 84, 98, 3, 3, '#e8b948'); // Brass knob
  // Door step
  px(ctx, 62, 115, 34, 6, '#9c968c');

  if (isShop) {
    // Striped red-and-cream shop awning
    for (let x = 12; x < W - 12; x += 12) {
      px(ctx, x, 64, 6, 18, '#b83c32');
      px(ctx, x + 6, 64, 6, 18, '#f0e6d2');
      px(ctx, x, 80, 6, 3, '#7d241d');
      px(ctx, x + 6, 80, 6, 3, '#cfc3a9');
    }
    // Display windows
    [22, 104].forEach((wx) => {
      px(ctx, wx, 84, 34, 22, '#2b1c14');
      px(ctx, wx + 2, 86, 30, 18, '#f5d88f');
      px(ctx, wx + 4, 94, 8, 8, '#c75a42');
      px(ctx, wx + 15, 92, 7, 10, '#4d9c6c');
      px(ctx, wx + 24, 95, 6, 7, '#4c7db8');
      px(ctx, wx + 4, 88, 6, 2, '#fff8db');
    });
  } else {
    // Cozy shuttered windows with flower boxes
    [24, 106].forEach((wx) => {
      px(ctx, wx - 4, 78, 36, 24, '#36261d');
      px(ctx, wx - 2, 80, 5, 20, '#4a6b54');
      px(ctx, wx + 25, 80, 5, 20, '#4a6b54');
      px(ctx, wx + 4, 80, 20, 20, '#f2cc77'); // Warm lit interior
      px(ctx, wx + 13, 80, 2, 20, '#4d3629');
      px(ctx, wx + 4, 89, 20, 2, '#4d3629');
      px(ctx, wx + 6, 82, 5, 2, '#fff6cf');
      // Flower box
      px(ctx, wx + 2, 100, 24, 5, '#6e4526');
      px(ctx, wx + 4, 98, 20, 3, '#3f7d3a');
      px(ctx, wx + 6, 97, 3, 2, '#e35d6a');
      px(ctx, wx + 13, 97, 3, 2, '#f5d04c');
      px(ctx, wx + 19, 97, 3, 2, '#e35d6a');
    });
  }

  registerCanvas(scene, key, c);
}

function buildIndustrialBuilding(
  scene: Phaser.Scene,
  key: string,
  W: number,
  H: number,
  wallCol: string,
  roofCol: string,
  accent: string,
  hasSmokestacks = false,
) {
  const [c, ctx] = makeCanvas(W, H);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(6, H - 10, W - 2, 10);

  // Smokestacks on main factory
  if (hasSmokestacks) {
    [28, 60].forEach((sx) => {
      px(ctx, sx, 0, 20, 34, '#24292e');
      px(ctx, sx + 2, 2, 16, 30, '#596066');
      px(ctx, sx + 2, 6, 16, 5, '#a84432');
      px(ctx, sx + 4, 2, 4, 30, '#727a82');
    });
  }

  const roofTop = hasSmokestacks ? 22 : 6;
  // Roof
  px(ctx, 4, roofTop, W - 8, 42, '#23282e');
  px(ctx, 6, roofTop + 2, W - 12, 38, roofCol);
  for (let x = 10; x < W - 10; x += 12) {
    px(ctx, x, roofTop + 2, 2, 38, 'rgba(0,0,0,0.22)');
    px(ctx, x + 2, roofTop + 2, 2, 38, 'rgba(255,255,255,0.06)');
  }
  // Skylight vents
  for (let x = 22; x < W - 36; x += 48) {
    px(ctx, x, roofTop + 12, 28, 12, '#34414d');
    px(ctx, x + 2, roofTop + 14, 24, 8, '#5f7e8f');
  }

  // Corrugated steel wall
  const wallY = roofTop + 42;
  const wallH = H - wallY - 8;
  px(ctx, 6, wallY, W - 12, wallH + 2, '#1f2326');
  px(ctx, 8, wallY, W - 16, wallH, wallCol);
  for (let x = 12; x < W - 12; x += 8) {
    px(ctx, x, wallY, 2, wallH, 'rgba(0,0,0,0.16)');
  }
  // Accent stripe
  px(ctx, 8, wallY + 6, W - 16, 6, accent);
  px(ctx, 8, wallY + wallH - 6, W - 16, 6, '#393e42');

  // Roll-up shutter bay door
  const doorW = Math.min(48, Math.floor(W * 0.34));
  const doorX = Math.floor(W / 2 - doorW / 2);
  const doorH = Math.max(28, wallH - 14);
  const doorY = wallY + wallH - doorH;
  px(ctx, doorX - 2, doorY - 2, doorW + 4, doorH + 2, '#1d2226');
  px(ctx, doorX, doorY, doorW, doorH, '#4e565e');
  for (let y = doorY + 4; y < doorY + doorH; y += 5) {
    px(ctx, doorX, y, doorW, 1, '#31373d');
  }

  // Side observation windows
  if (W >= 120) {
    px(ctx, 18, wallY + 18, 24, 14, '#242a30');
    px(ctx, 20, wallY + 20, 20, 10, '#80b3bd');
    px(ctx, W - 42, wallY + 18, 24, 14, '#242a30');
    px(ctx, W - 40, wallY + 20, 20, 10, '#80b3bd');
  }

  registerCanvas(scene, key, c);
}

// =============================================================================
// PROPS, TREES, VEHICLES, MEDICAL & INDUSTRIAL OBJECTS
// =============================================================================
function buildProps(scene: Phaser.Scene) {
  // Oak Tree (48x64)
  {
    const [c, ctx] = makeCanvas(48, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.fillRect(10, 52, 28, 8);
    // Trunk
    px(ctx, 18, 36, 12, 22, '#2d1c12');
    px(ctx, 20, 36, 8, 20, '#6e472b');
    px(ctx, 20, 36, 3, 20, '#875938');
    // Layered rich canopy clusters
    const clusters = [
      [10, 16, 28, 22, '#1f421d'],
      [8, 12, 32, 20, '#2e632b'],
      [12, 6, 24, 18, '#3d8038'],
      [6, 18, 16, 14, '#2c5c29'],
      [26, 18, 16, 14, '#285426'],
      [14, 8, 14, 10, '#59a64c'],
      [22, 12, 12, 8, '#4e9643'],
      [10, 16, 8, 6, '#59a64c'],
    ];
    clusters.forEach(([x, y, w, h, col]) => px(ctx, x as number, y as number, w as number, h as number, col as string));
    registerCanvas(scene, 'tree_oak', c);
  }

  // Cypress Tree (32x64)
  {
    const [c, ctx] = makeCanvas(32, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(8, 54, 16, 6);
    px(ctx, 13, 44, 6, 14, '#4f331e');
    px(ctx, 6, 20, 20, 26, '#1f4222');
    px(ctx, 8, 12, 16, 32, '#2c5e31');
    px(ctx, 10, 6, 12, 28, '#3a7a40');
    px(ctx, 12, 2, 8, 16, '#4d9652');
    px(ctx, 11, 14, 5, 10, '#57a85d');
    registerCanvas(scene, 'tree_cypress', c);
  }

  // Bush (32x32)
  {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(4, 24, 24, 6);
    px(ctx, 4, 12, 24, 16, '#1d3d1b');
    px(ctx, 6, 10, 20, 15, '#2f662b');
    px(ctx, 9, 8, 14, 10, '#4a8f41');
    px(ctx, 8, 14, 3, 2, '#e36475');
    px(ctx, 20, 12, 3, 2, '#f5d25d');
    registerCanvas(scene, 'bush', c);
  }

  // Wooden Fences (Horizontal & Vertical)
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 0, 14, 32, 4, '#6e492c');
    px(ctx, 0, 22, 32, 4, '#593a22');
    [4, 14, 24].forEach((x) => {
      px(ctx, x, 8, 5, 22, '#2b1b10');
      px(ctx, x + 1, 9, 3, 20, '#966842');
      px(ctx, x + 1, 9, 3, 3, '#b88558');
    });
    registerCanvas(scene, 'fence_h_wood', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 12, 0, 8, 32, '#2b1b10');
    px(ctx, 13, 0, 6, 32, '#875c38');
    px(ctx, 13, 0, 2, 32, '#ab7a50');
    px(ctx, 10, 6, 12, 4, '#694427');
    px(ctx, 10, 20, 12, 4, '#694427');
    registerCanvas(scene, 'fence_v_wood', c);
  }

  // Metal Chain-Link Fence (Vertical)
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 14, 0, 4, 32, '#434b52');
    px(ctx, 15, 0, 2, 32, '#7c8894');
    for (let y = 2; y < 30; y += 6) {
      px(ctx, 10, y, 12, 1, '#9ba8b5');
      px(ctx, 12, y + 3, 8, 1, '#58626b');
    }
    registerCanvas(scene, 'fence_v_metal', c);
  }

  // Warm Street Lantern (32x48)
  {
    const [c, ctx] = makeCanvas(32, 48);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(10, 42, 12, 4);
    px(ctx, 14, 14, 4, 30, '#2c353d');
    px(ctx, 15, 14, 2, 30, '#4f5d6b');
    px(ctx, 11, 8, 10, 8, '#1e2429');
    px(ctx, 12, 9, 8, 6, '#ffd275');
    px(ctx, 14, 10, 4, 4, '#fff4cc');
    ctx.fillStyle = 'rgba(255, 210, 117, 0.22)';
    ctx.fillRect(4, 2, 24, 20);
    registerCanvas(scene, 'lantern', c);
  }

  // Industrial Lamp Post
  {
    const [c, ctx] = makeCanvas(32, 48);
    px(ctx, 14, 10, 4, 34, '#363d45');
    px(ctx, 12, 6, 12, 6, '#262b30');
    px(ctx, 14, 8, 8, 3, '#a6dbe8');
    ctx.fillStyle = 'rgba(166, 219, 232, 0.16)';
    ctx.fillRect(6, 6, 24, 18);
    registerCanvas(scene, 'lamp_post', c);
  }

  // Bench (32x32)
  {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(2, 24, 28, 6);
    px(ctx, 2, 10, 28, 12, '#332014');
    px(ctx, 4, 12, 24, 4, '#9e6b43');
    px(ctx, 4, 17, 24, 4, '#875835');
    px(ctx, 5, 22, 3, 6, '#2e353d');
    px(ctx, 24, 22, 3, 6, '#2e353d');
    registerCanvas(scene, 'bench', c);
  }

  // Well (32x40)
  {
    const [c, ctx] = makeCanvas(32, 40);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(2, 32, 28, 6);
    // Stone base
    px(ctx, 4, 20, 24, 16, '#2c2b28');
    px(ctx, 6, 22, 20, 12, '#8c887e');
    px(ctx, 8, 22, 16, 5, '#3b7f9c'); // Water inside
    // Roof posts & mini roof
    px(ctx, 6, 8, 3, 14, '#5e3d24');
    px(ctx, 23, 8, 3, 14, '#5e3d24');
    px(ctx, 2, 2, 28, 10, '#2b1b12');
    px(ctx, 4, 4, 24, 6, '#a6503a');
    px(ctx, 6, 4, 20, 2, '#c96f55');
    registerCanvas(scene, 'well', c);
  }

  // Wooden Crate / Barrel / Sign / Chest / Supply Box / Coin Bag
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 4, 8, 24, 22, '#2e1d11');
    px(ctx, 6, 10, 20, 18, '#a67446');
    px(ctx, 6, 10, 20, 3, '#c79563');
    px(ctx, 6, 18, 20, 2, '#694526');
    px(ctx, 14, 10, 2, 18, '#694526');
    registerCanvas(scene, 'crate', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 7, 8, 18, 22, '#2b1b12');
    px(ctx, 9, 10, 14, 18, '#875532');
    px(ctx, 9, 14, 14, 2, '#434b52');
    px(ctx, 9, 22, 14, 2, '#434b52');
    px(ctx, 11, 10, 4, 18, '#a66d46');
    registerCanvas(scene, 'barrel', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 14, 16, 4, 14, '#4d321c');
    px(ctx, 4, 6, 24, 14, '#2b1b12');
    px(ctx, 6, 8, 20, 10, '#c29864');
    px(ctx, 8, 11, 16, 2, '#5c3f24');
    px(ctx, 8, 14, 10, 2, '#5c3f24');
    registerCanvas(scene, 'sign', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 4, 10, 24, 18, '#261a10');
    px(ctx, 6, 12, 20, 14, '#8f592c');
    px(ctx, 6, 12, 20, 5, '#b8763e');
    px(ctx, 6, 17, 20, 2, '#d9aa3f'); // Gold clasp band
    px(ctx, 14, 16, 4, 6, '#f2c94c'); // Lock
    registerCanvas(scene, 'chest', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 4, 10, 24, 18, '#1e2b2b');
    px(ctx, 6, 12, 20, 14, '#e6edea');
    px(ctx, 13, 14, 6, 10, '#cf3e3e');
    px(ctx, 10, 17, 12, 4, '#cf3e3e');
    registerCanvas(scene, 'supply_box', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 9, 10, 14, 18, '#3d2a12');
    px(ctx, 11, 12, 10, 14, '#d9a430');
    px(ctx, 11, 12, 10, 4, '#f5d264');
    px(ctx, 13, 9, 6, 3, '#a66f1b');
    registerCanvas(scene, 'coin_bag', c);
  }

  // Cars & Broken Trucks & Ambulance
  const drawCar = (key: string, body: string, roof: string, isAmb = false, isTruck = false) => {
    const [c, ctx] = makeCanvas(64, 40);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(4, 30, 56, 8);
    // Body
    px(ctx, 4, 14, 56, 18, '#1d2226');
    px(ctx, 6, 16, 52, 14, body);
    // Cab / Roof
    px(ctx, isTruck ? 34 : 14, 6, isTruck ? 22 : 34, 12, '#1d2226');
    px(ctx, isTruck ? 36 : 16, 8, isTruck ? 18 : 30, 8, roof);
    // Windows
    px(ctx, isTruck ? 38 : 18, 9, 12, 6, '#7cb2c7');
    if (!isTruck) px(ctx, 34, 9, 10, 6, '#7cb2c7');
    // Wheels
    px(ctx, 12, 28, 10, 8, '#14171a');
    px(ctx, 42, 28, 10, 8, '#14171a');
    px(ctx, 15, 30, 4, 4, '#8d969e');
    px(ctx, 45, 30, 4, 4, '#8d969e');
    // Headlights
    px(ctx, 56, 18, 3, 5, '#ffe699');
    if (isAmb) {
      px(ctx, 20, 18, 10, 4, '#cf3a3a');
      px(ctx, 23, 15, 4, 10, '#cf3a3a');
      px(ctx, 36, 4, 6, 3, '#e84141');
      px(ctx, 42, 4, 6, 3, '#3b82f6');
    }
    registerCanvas(scene, key, c);
  };
  drawCar('car_red', '#b8423a', '#d46159');
  drawCar('car_blue', '#3a688c', '#5487ad');
  drawCar('truck_broken', '#6b6457', '#4e5861', false, true);
  drawCar('ambulance', '#e8eef0', '#ffffff', true, false);

  // Shipping Containers (64x48)
  const drawContainer = (key: string, main: string, dark: string, hi: string) => {
    const [c, ctx] = makeCanvas(64, 48);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(4, 40, 58, 8);
    px(ctx, 2, 4, 60, 40, '#1f2326');
    px(ctx, 4, 6, 56, 16, hi);
    px(ctx, 4, 22, 56, 20, main);
    for (let x = 8; x < 56; x += 6) {
      px(ctx, x, 8, 2, 34, dark);
    }
    px(ctx, 4, 21, 56, 2, dark);
    registerCanvas(scene, key, c);
  };
  drawContainer('container_rust', '#9c4c36', '#703121', '#bd644a');
  drawContainer('container_blue', '#386382', '#234259', '#4f82a6');
  drawContainer('container_yellow', '#bd9530', '#8c6b1c', '#d9b44e');

  // Storage Tank (64x64)
  {
    const [c, ctx] = makeCanvas(64, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(6, 54, 52, 8);
    px(ctx, 6, 10, 52, 48, '#262d33');
    px(ctx, 8, 12, 48, 44, '#8d9aa3');
    px(ctx, 12, 12, 12, 44, '#b5c3cc');
    px(ctx, 44, 12, 12, 44, '#67747d');
    px(ctx, 8, 8, 48, 10, '#a6b5bf');
    px(ctx, 8, 28, 48, 4, '#b87630'); // Hazard stripe
    registerCanvas(scene, 'storage_tank', c);
  }

  // Pipe Row (96x32)
  {
    const [c, ctx] = makeCanvas(96, 32);
    px(ctx, 0, 12, 96, 12, '#24292e');
    px(ctx, 0, 14, 96, 8, '#7a8791');
    px(ctx, 0, 14, 96, 2, '#a8b7c2');
    [16, 48, 80].forEach((x) => px(ctx, x, 10, 6, 16, '#4c5761'));
    registerCanvas(scene, 'pipe_row', c);
  }

  // Oil Drum
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 8, 8, 16, 22, '#1f2326');
    px(ctx, 10, 10, 12, 18, '#366882');
    px(ctx, 10, 14, 12, 2, '#b0c2cc');
    px(ctx, 10, 22, 12, 2, '#b0c2cc');
    registerCanvas(scene, 'oil_drum', c);
  }

  // Generator (Off / On) & Electric Panel
  const drawGen = (key: string, on: boolean) => {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 2, 6, 28, 24, '#1f2326');
    px(ctx, 4, 8, 24, 20, '#4f5d66');
    px(ctx, 6, 10, 20, 6, on ? '#3bbf6e' : '#c94a38');
    px(ctx, 6, 19, 10, 7, '#2d353b');
    px(ctx, 18, 19, 8, 7, '#d9ab3e');
    if (on) {
      px(ctx, 8, 12, 16, 2, '#c8ffe0');
    }
    registerCanvas(scene, key, c);
  };
  drawGen('generator_off', false);
  drawGen('generator_on', true);

  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 6, 4, 20, 26, '#1f2326');
    px(ctx, 8, 6, 16, 22, '#6f7c85');
    px(ctx, 10, 9, 12, 10, '#2a333b');
    px(ctx, 12, 11, 3, 3, '#f2c94c');
    px(ctx, 17, 11, 3, 3, '#4fd1c5');
    px(ctx, 11, 22, 10, 2, '#cf4836');
    registerCanvas(scene, 'electric_panel', c);
  }

  // Gates & Electronic Doors
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 2, 2, 28, 28, '#262b30');
    px(ctx, 4, 4, 24, 24, '#59636b');
    for (let x = 8; x < 26; x += 5) px(ctx, x, 6, 2, 20, '#2e3438');
    px(ctx, 12, 13, 8, 7, '#d9a430'); // Padlock
    registerCanvas(scene, 'gate_metal', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 2, 2, 28, 28, '#1d2830');
    px(ctx, 4, 4, 24, 24, '#446373');
    px(ctx, 6, 6, 20, 4, '#2a8c82');
    px(ctx, 12, 14, 8, 6, '#e04f4f'); // Locked red light
    registerCanvas(scene, 'gate_electronic', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 2, 2, 28, 28, '#1e2c33');
    px(ctx, 4, 4, 24, 24, '#6b8e9e');
    px(ctx, 15, 4, 2, 24, '#2e4652');
    px(ctx, 22, 14, 4, 5, '#e85d5d');
    registerCanvas(scene, 'door_electronic', c);
  }

  // Medical & Lab Furniture
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 4, 4, 24, 26, '#2f3d42');
    px(ctx, 6, 6, 20, 22, '#e8f2f2');
    px(ctx, 8, 8, 16, 6, '#ffffff'); // Pillow
    px(ctx, 6, 15, 20, 12, '#5ca89f'); // Blanket
    registerCanvas(scene, 'med_bed', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 2, 8, 28, 18, '#3d2c1e');
    px(ctx, 4, 10, 24, 14, '#8f6742');
    px(ctx, 6, 12, 8, 6, '#e8f0f2'); // Paper
    px(ctx, 18, 13, 6, 4, '#2d7a78'); // Monitor/pad
    registerCanvas(scene, 'med_desk', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 4, 2, 24, 28, '#2b363b');
    px(ctx, 6, 4, 20, 24, '#7d9299');
    [8, 16, 22].forEach((y) => {
      px(ctx, 8, y, 16, 2, '#3d4f57');
      px(ctx, 9, y - 3, 4, 3, '#d95757');
      px(ctx, 15, y - 3, 4, 3, '#4fb39b');
      px(ctx, 20, y - 3, 3, 3, '#e8c456');
    });
    registerCanvas(scene, 'med_shelf', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 2, 8, 28, 18, '#2c3d45');
    px(ctx, 4, 10, 24, 14, '#c7dce3');
    px(ctx, 8, 6, 4, 8, '#3ab0a4'); // Flask
    px(ctx, 18, 5, 6, 9, '#5e88b8');
    registerCanvas(scene, 'lab_bench', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 40);
    px(ctx, 6, 4, 20, 32, '#283c45');
    px(ctx, 8, 6, 16, 6, '#597480');
    px(ctx, 8, 12, 16, 18, '#62d1c4');
    px(ctx, 10, 14, 4, 14, '#aef5ed');
    px(ctx, 8, 30, 16, 4, '#597480');
    registerCanvas(scene, 'lab_pod', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 6, 6, 20, 22, '#2e3b42');
    px(ctx, 8, 8, 16, 18, '#a6b7bf');
    px(ctx, 10, 12, 12, 2, '#5c6c75');
    px(ctx, 10, 18, 12, 2, '#5c6c75');
    px(ctx, 18, 11, 3, 3, '#e6b843');
    registerCanvas(scene, 'cabinet', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 6, 8, 20, 18, '#4a3520');
    px(ctx, 8, 10, 16, 14, '#f2e4c2');
    px(ctx, 10, 13, 12, 2, '#b0483e');
    px(ctx, 10, 17, 10, 2, '#4d5d6b');
    registerCanvas(scene, 'dossier', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 4, 6, 24, 22, '#232f38');
    px(ctx, 6, 8, 20, 12, '#3d7d8c');
    px(ctx, 8, 10, 16, 8, '#7ce8de');
    px(ctx, 8, 22, 16, 4, '#586975');
    registerCanvas(scene, 'terminal', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 2, 4, 28, 24, '#1b2733');
    px(ctx, 4, 6, 24, 14, '#246d7a');
    px(ctx, 6, 8, 20, 10, '#f5c453');
    px(ctx, 8, 10, 16, 2, '#ffffff');
    px(ctx, 6, 22, 20, 4, '#465d70');
    registerCanvas(scene, 'terminal_final', c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    px(ctx, 4, 12, 24, 16, '#6e4e34');
    px(ctx, 6, 14, 20, 12, '#8c6543');
    px(ctx, 6, 10, 20, 6, '#3d7d38');
    px(ctx, 10, 8, 4, 4, '#f5d04c');
    px(ctx, 18, 8, 4, 4, '#e36475');
    registerCanvas(scene, 'planter', c);
  }

  // Decoy chime effect sprite
  {
    const [c, ctx] = makeCanvas(24, 24);
    ctx.strokeStyle = '#ffcb57';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 16, 16);
    px(ctx, 8, 8, 8, 8, '#ffab36');
    px(ctx, 10, 10, 4, 4, '#fff2b2');
    registerCanvas(scene, 'decoy_ring', c);
  }
}

export function generateAllPixelAssets(scene: Phaser.Scene) {
  buildTerrainTiles(scene);

  // Region 1 Buildings
  buildHouse(scene, 'house_terracotta', '#b5563c', '#823926', '#d47457', '#dfd2ba', '#c7b89d');
  buildHouse(scene, 'house_blue', '#4c6d8c', '#324a61', '#6c91b5', '#d6dde3', '#b8c4cc');
  buildHouse(scene, 'house_cream', '#5d7a52', '#3f5737', '#7ea170', '#e3d7be', '#c7b99b');
  buildHouse(scene, 'corner_shop', '#b8423a', '#822b25', '#d66058', '#e3d5b8', '#c9b896', true);

  // Region 2 Buildings
  buildIndustrialBuilding(scene, 'guard_booth', 96, 96, '#7a858c', '#4b5459', '#d9a430');
  buildIndustrialBuilding(scene, 'warehouse_west', 160, 128, '#667178', '#41494f', '#b55c3c');
  buildIndustrialBuilding(scene, 'warehouse_north', 192, 128, '#5f6b73', '#3b434a', '#4c7ea1');
  buildIndustrialBuilding(scene, 'control_room', 160, 128, '#717d85', '#495259', '#2e9e90');
  buildIndustrialBuilding(scene, 'factory_main', 224, 160, '#6e5f58', '#453b37', '#d9a430', true);

  buildProps(scene);

  // PROTAGONIST (Teal jacket, orange scarf, beige pants, brown boots, gloves, satchel!)
  buildCharacterSheet(scene, 'player_sheet', {
    hair: '#3b2416',
    hairHi: '#5e3c26',
    skin: '#f0c097',
    skinShade: '#d49a6e',
    eye: '#261a14',
    coat: '#1f7a8c',
    coatDark: '#14505e',
    coatHi: '#399eb0',
    accent: '#e86f2c',
    accentDark: '#ff9c5e',
    pants: '#d4c09e',
    pantsDark: '#ab9572',
    boots: '#5c3a21',
    glove: '#473020',
    satchel: '#7c4d2b',
    outline: '#161b1f',
  });

  // HUMAN INFECTED VARIANTS (Strictly human, pale skin, torn civilian clothing, hunched!)
  buildCharacterSheet(scene, 'infected_normal', {
    hair: '#2b2520',
    hairHi: '#453b34',
    skin: '#b6bfb0',
    skinShade: '#8d9688',
    eye: '#d6a43e',
    coat: '#5c6652',
    coatDark: '#414a39',
    coatHi: '#707d65',
    pants: '#4e524a',
    pantsDark: '#363a33',
    boots: '#362c24',
    outline: '#141714',
    hunched: true,
    torn: true,
  });

  buildCharacterSheet(scene, 'infected_fast', {
    hair: '#38241d',
    hairHi: '#57392e',
    skin: '#bac2b5',
    skinShade: '#91998b',
    eye: '#e08b36',
    coat: '#7a4f43',
    coatDark: '#54352c',
    coatHi: '#966456',
    pants: '#474340',
    pantsDark: '#2e2b29',
    boots: '#2e241d',
    outline: '#141312',
    hunched: true,
    torn: true,
  });

  buildCharacterSheet(scene, 'infected_tank', {
    hair: '#242424',
    hairHi: '#3d3d3d',
    skin: '#a9b3a6',
    skinShade: '#7d877a',
    eye: '#c7b848',
    coat: '#46525c',
    coatDark: '#2f3840',
    coatHi: '#5d6c78',
    pants: '#3b4045',
    pantsDark: '#25292e',
    boots: '#241f1c',
    outline: '#111314',
    hunched: true,
    torn: true,
    broad: true,
  });

  buildCharacterSheet(scene, 'infected_special', {
    hair: '#2e2629',
    hairHi: '#4a3d42',
    skin: '#b8c4bc',
    skinShade: '#8c9990',
    eye: '#f0b848',
    coat: '#b0b8b6', // Torn stained lab coat
    coatDark: '#7d8784',
    coatHi: '#ced6d4',
    pants: '#3e4d57',
    pantsDark: '#28333b',
    boots: '#242220',
    outline: '#121517',
    hunched: true,
    torn: true,
  });

  // NPCs (Warm, distinct human survivors)
  buildCharacterSheet(scene, 'npc_survivor', {
    hair: '#3d251b',
    hairHi: '#633c2b',
    skin: '#efc29c',
    skinShade: '#d19d74',
    eye: '#261a14',
    coat: '#c45b4d',
    coatDark: '#8c3b30',
    coatHi: '#de786a',
    accent: '#f0d8a8',
    pants: '#44596b',
    pantsDark: '#2e3d4a',
    boots: '#4f3320',
    outline: '#181414',
  });

  buildCharacterSheet(scene, 'npc_elder', {
    hair: '#c8cccf',
    hairHi: '#e6eaed',
    skin: '#e8bc96',
    skinShade: '#c9976f',
    eye: '#29221d',
    coat: '#3d6b4b',
    coatDark: '#294a33',
    coatHi: '#568f67',
    pants: '#5c5347',
    pantsDark: '#403930',
    boots: '#3d2a1d',
    beard: '#d9dde0',
    glasses: true,
    outline: '#171715',
  });

  buildCharacterSheet(scene, 'npc_merchant', {
    hair: '#291f1a',
    hairHi: '#4a382f',
    skin: '#e0aa7e',
    skinShade: '#ba845b',
    eye: '#211814',
    coat: '#7a3b48',
    coatDark: '#542630',
    coatHi: '#995260',
    apron: '#c7b28d',
    pants: '#4a4e54',
    pantsDark: '#313438',
    boots: '#4a3220',
    beard: '#33241c',
    outline: '#171412',
  });

  buildCharacterSheet(scene, 'npc_mechanic', {
    hair: '#2e241d',
    hairHi: '#4d3d31',
    skin: '#deb087',
    skinShade: '#ba8860',
    eye: '#211a14',
    coat: '#416580',
    coatDark: '#2b465c',
    coatHi: '#5b84a3',
    accent: '#d99e30',
    pants: '#3b4a57',
    pantsDark: '#27313b',
    boots: '#3d2a1a',
    glove: '#4d4137',
    outline: '#15181c',
  });

  buildCharacterSheet(scene, 'npc_doctor', {
    hair: '#2c3036',
    hairHi: '#7a818c',
    skin: '#e0b088',
    skinShade: '#ba8862',
    eye: '#211d1a',
    coat: '#e6eef0',
    coatDark: '#b8c6c9',
    coatHi: '#ffffff',
    pants: '#2e6e78',
    pantsDark: '#1e4a52',
    boots: '#33363b',
    glasses: true,
    stethoscope: true,
    outline: '#161b1f',
  });

  buildCharacterSheet(scene, 'npc_staff', {
    hair: '#382520',
    hairHi: '#5c3c34',
    skin: '#edc4a0',
    skinShade: '#c99c77',
    eye: '#241a18',
    coat: '#d8e3e6',
    coatDark: '#a7b8bd',
    coatHi: '#f5fbfc',
    accent: '#4a85a8',
    pants: '#44545e',
    pantsDark: '#2d3940',
    boots: '#383635',
    outline: '#15191c',
  });
}
