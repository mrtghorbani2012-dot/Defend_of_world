/**
 * Expressive 3/4 front-facing 16-bit RPG character sprites (22x30 native pixels).
 * Drawn with warm dark-brown outlines (#2a221b), crisp shading, distinct silhouettes,
 * authentic headscarves for female NPCs (Sara & Ms. Naderi), 4 facing directions,
 * and 3-frame walk cycles — matching the craftsmanship of Reference Image 2.
 */

import { Direction } from '../game/data/types';
import { makePixelCanvas, OUTLINE } from './PixelArtAtlas';

interface CharacterLook {
  skin: string;
  skinSh: string;
  hair: string;
  hairHi: string;
  headscarf?: string;
  headscarfHi?: string;
  cap?: string;
  coat: string;
  coatHi: string;
  coatSh: string;
  shirt: string;
  scarf?: string;
  pants: string;
  boots: string;
  backpack?: string;
  beard?: string;
  glasses?: boolean;
  apron?: string;
  cane?: boolean;
  clipboard?: boolean;
  stethoscope?: boolean;
  isInfected?: boolean;
  eyeCol?: string;
  bulk?: number;
}

const LOOKS: Record<string, CharacterLook> = {
  player: {
    skin: '#ecc59e',
    skinSh: '#d1a279',
    hair: '#3b281d',
    hairHi: '#593d2d',
    coat: '#26617d',
    coatHi: '#3d82a3',
    coatSh: '#1a4257',
    shirt: '#e8e0cf',
    scarf: '#e07231',
    pants: '#3b4754',
    boots: '#593c28',
    backpack: '#8c6239',
  },
  npc_sara: {
    skin: '#f0caa6',
    skinSh: '#d4a67d',
    hair: '#3b261c',
    hairHi: '#593b2c',
    headscarf: '#e6dcc5',
    headscarfHi: '#f5efe0',
    coat: '#d96b52',
    coatHi: '#ed8a72',
    coatSh: '#a84b36',
    shirt: '#f5eee0',
    pants: '#384654',
    boots: '#5e3d28',
    backpack: '#99643d',
  },
  npc_staff: {
    skin: '#edc7a1',
    skinSh: '#cfa078',
    hair: '#2e221d',
    hairHi: '#4a3830',
    headscarf: '#4c8e99',
    headscarfHi: '#6cb2bd',
    coat: '#eff3f5',
    coatHi: '#ffffff',
    coatSh: '#c6d1d6',
    shirt: '#29485e',
    pants: '#354857',
    boots: '#3d332c',
    glasses: true,
    clipboard: true,
  },
  npc_doctor: {
    skin: '#e8bf99',
    skinSh: '#c99b73',
    hair: '#423934',
    hairHi: '#786e68',
    coat: '#f0f4f7',
    coatHi: '#ffffff',
    coatSh: '#c2cdd4',
    shirt: '#32739c',
    pants: '#3d4852',
    boots: '#2d2926',
    stethoscope: true,
  },
  npc_elder: {
    skin: '#e3b891',
    skinSh: '#c2946d',
    hair: '#d9dde0',
    hairHi: '#f2f5f7',
    beard: '#d9dde0',
    coat: '#8c6642',
    coatHi: '#b08458',
    coatSh: '#61452a',
    shirt: '#efe7d6',
    pants: '#4a433d',
    boots: '#4d3624',
    cane: true,
  },
  npc_merchant: {
    skin: '#e6b88e',
    skinSh: '#c4936a',
    hair: '#2e231c',
    hairHi: '#4d3b2e',
    beard: '#2e231c',
    coat: '#e8dec8',
    coatHi: '#f7f1e3',
    coatSh: '#bfb299',
    shirt: '#e8dec8',
    apron: '#3a7d52',
    pants: '#4f463c',
    boots: '#523824',
  },
  npc_mechanic: {
    skin: '#e0b38a',
    skinSh: '#bf9068',
    hair: '#2d241e',
    hairHi: '#473930',
    cap: '#365878',
    coat: '#426178',
    coatHi: '#5e829c',
    coatSh: '#2b4254',
    shirt: '#d99e3b',
    pants: '#344c5e',
    boots: '#3a2b20',
  },
  inf_normal: {
    skin: '#b0b89e',
    skinSh: '#8a9478',
    hair: '#3e3d33',
    hairHi: '#575447',
    coat: '#5f6b4b',
    coatHi: '#788561',
    coatSh: '#404a32',
    shirt: '#8f9482',
    pants: '#45473e',
    boots: '#332e27',
    isInfected: true,
  },
  inf_fast: {
    skin: '#b8aa98',
    skinSh: '#948573',
    hair: '#3d2822',
    hairHi: '#5c3d34',
    coat: '#8c4e3d',
    coatHi: '#b06954',
    coatSh: '#5e3226',
    shirt: '#c7b8a3',
    pants: '#403430',
    boots: '#2d2320',
    isInfected: true,
  },
  inf_tank: {
    skin: '#9ca89e',
    skinSh: '#748278',
    hair: '#2a2e30',
    hairHi: '#42474a',
    coat: '#42525c',
    coatHi: '#5c707d',
    coatSh: '#29343b',
    shirt: '#69747a',
    pants: '#30383d',
    boots: '#222629',
    isInfected: true,
    bulk: 2,
  },
  inf_special: {
    skin: '#b8c4bc',
    skinSh: '#8e9e94',
    hair: '#3a4242',
    hairHi: '#556161',
    coat: '#c4cfcc',
    coatHi: '#dee8e5',
    coatSh: '#8f9e9a',
    shirt: '#547378',
    pants: '#3e4d4f',
    boots: '#2b3333',
    isInfected: true,
  },
};

function px(ctx: CanvasRenderingContext2D, x: number, y: number, col: string, w = 1, h = 1) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export class PixelSpriteCharacters {
  private cache = new Map<string, HTMLCanvasElement>();

  public getSprite(
    lookId: string,
    dir: Direction,
    frame: 0 | 1 | 2,
    alert = false,
    crouching = false,
  ): HTMLCanvasElement {
    const key = `${lookId}_${dir}_${frame}_${alert ? 1 : 0}_${crouching ? 1 : 0}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const look = LOOKS[lookId] ?? LOOKS.player;
    const bulk = look.bulk ?? 0;
    const W = 24 + bulk * 2;
    const H = 30;
    const [c, ctx] = makePixelCanvas(W, H);
    const flip = dir === 'left';

    if (flip) {
      ctx.save();
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }

    const drawDir: 'down' | 'up' | 'side' = dir === 'down' ? 'down' : dir === 'up' ? 'up' : 'side';
    const cx = Math.floor(W / 2);
    const bob = frame === 0 ? 0 : -1;
    const crouchY = crouching ? 3 : 0;
    const bodyY = 12 + bob + crouchY;
    const headY = 2 + bob + crouchY + (look.isInfected ? 1 : 0);

    // 1. Legs & boots with animated stride
    const legSpread = frame === 1 ? -2 : frame === 2 ? 2 : 0;
    const legTop = bodyY + 9;
    const legH = Math.max(4, 28 - legTop);
    if (drawDir === 'side') {
      const l1 = cx - 2 + legSpread;
      const l2 = cx - 2 - legSpread;
      px(ctx, l2 - 1, legTop, OUTLINE, 5, legH);
      px(ctx, l2, legTop, look.pants, 3, legH - 2);
      px(ctx, l2, legTop + legH - 2, look.boots, 4, 2);

      px(ctx, l1 - 1, legTop, OUTLINE, 5, legH);
      px(ctx, l1, legTop, look.pants, 3, legH - 2);
      px(ctx, l1, legTop + legH - 2, look.boots, 4, 2);
    } else {
      const leftLift = frame === 1 ? -1 : 0;
      const rightLift = frame === 2 ? -1 : 0;
      // Left leg
      px(ctx, cx - 5, legTop + leftLift, OUTLINE, 5, legH);
      px(ctx, cx - 4, legTop + leftLift, look.pants, 3, legH - 2);
      px(ctx, cx - 4, legTop + leftLift + legH - 2, look.boots, 3, 2);
      // Right leg
      px(ctx, cx, legTop + rightLift, OUTLINE, 5, legH);
      px(ctx, cx + 1, legTop + rightLift, look.pants, 3, legH - 2);
      px(ctx, cx + 1, legTop + rightLift + legH - 2, look.boots, 3, 2);
    }

    // 2. Backpack (visible behind shoulders)
    if (look.backpack && drawDir === 'up') {
      px(ctx, cx - 6, bodyY + 1, OUTLINE, 12, 9);
      px(ctx, cx - 5, bodyY + 2, look.backpack, 10, 7);
      px(ctx, cx - 4, bodyY + 2, '#c48f5a', 8, 2);
      px(ctx, cx - 1, bodyY + 5, '#f2c45a', 2, 2);
    } else if (look.backpack && drawDir === 'side') {
      px(ctx, cx - 7, bodyY + 1, OUTLINE, 5, 8);
      px(ctx, cx - 6, bodyY + 2, look.backpack, 3, 6);
    }

    // 3. Torso / Coat / Jacket
    const tw = (drawDir === 'side' ? 9 : 12) + bulk * 2;
    const tx = cx - Math.floor(tw / 2);
    px(ctx, tx - 1, bodyY, OUTLINE, tw + 2, 11);
    px(ctx, tx, bodyY + 1, look.coat, tw, 9);
    // Sunlit top shoulder highlight
    px(ctx, tx, bodyY + 1, look.coatHi, tw, 2);
    // Side/bottom shadow
    px(ctx, tx, bodyY + 8, look.coatSh, tw, 2);

    if (drawDir === 'down') {
      // Shirt collar opening or apron
      px(ctx, cx - 2, bodyY + 1, look.shirt, 4, 7);
      if (look.apron) {
        px(ctx, tx + 1, bodyY + 4, look.apron, tw - 2, 6);
        px(ctx, tx + 2, bodyY + 2, look.apron, tw - 4, 2);
      }
      if (look.stethoscope) {
        px(ctx, cx - 3, bodyY + 1, '#3b4248', 1, 4);
        px(ctx, cx + 2, bodyY + 1, '#3b4248', 1, 4);
        px(ctx, cx - 2, bodyY + 5, '#9ab2bd', 4, 1);
      }
      if (look.scarf) {
        px(ctx, cx - 4, bodyY, look.scarf, 8, 3);
        px(ctx, cx - 3, bodyY, '#f7a25e', 6, 1);
        px(ctx, cx + 1, bodyY + 3, look.scarf, 2, 4);
      }
      // Belt detail
      if (!look.apron && !look.isInfected) {
        px(ctx, tx, bodyY + 8, '#3b2b1d', tw, 1);
        px(ctx, cx - 1, bodyY + 8, '#e8bd54', 2, 1);
      }
    } else if (drawDir === 'side' && look.scarf) {
      px(ctx, cx - 3, bodyY, look.scarf, 7, 3);
      px(ctx, cx - 5, bodyY + 2, look.scarf, 3, 2);
    }

    // 4. Arms (infected reach forward menacingly!)
    const armSwing = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    if (drawDir === 'side') {
      if (look.isInfected) {
        // Outstretched zombie arm
        px(ctx, cx + 2, bodyY + 2, OUTLINE, 8, 4);
        px(ctx, cx + 3, bodyY + 3, look.coat, 4, 2);
        px(ctx, cx + 7, bodyY + 3, look.skin, 2, 2);
      } else {
        px(ctx, cx - 1 + armSwing, bodyY + 2, OUTLINE, 4, 7);
        px(ctx, cx + armSwing, bodyY + 3, look.coatHi, 2, 4);
        px(ctx, cx + armSwing, bodyY + 7, look.skin, 2, 2);
      }
    } else {
      // Left arm
      px(ctx, tx - 3, bodyY + 2 - armSwing, OUTLINE, 3, 7);
      px(ctx, tx - 2, bodyY + 2 - armSwing, look.coat, 2, 5);
      px(ctx, tx - 2, bodyY + 7 - armSwing, look.skin, 2, 2);
      // Right arm
      px(ctx, tx + tw, bodyY + 2 + armSwing, OUTLINE, 3, 7);
      px(ctx, tx + tw, bodyY + 2 + armSwing, look.coat, 2, 5);
      px(ctx, tx + tw, bodyY + 7 + armSwing, look.skin, 2, 2);

      // Special props: elder cane, Ms. Naderi clipboard
      if (look.cane) {
        px(ctx, tx + tw + 2, bodyY + 6, '#5e3c20', 2, 12);
        px(ctx, tx + tw + 1, bodyY + 5, '#8c5e3a', 3, 2);
      }
      if (look.clipboard && drawDir === 'down') {
        px(ctx, tx + tw - 2, bodyY + 5, OUTLINE, 5, 6);
        px(ctx, tx + tw - 1, bodyY + 6, '#f7f1e3', 3, 4);
      }
    }

    // 5. Head, Hair / Woven Headscarf & Expressive Face
    const hw = 10;
    const hh = 10;
    const hx = cx - 5;
    // Head outline
    px(ctx, hx - 1, headY + 1, OUTLINE, hw + 2, hh);
    px(ctx, hx, headY, OUTLINE, hw, hh + 1);

    if (look.headscarf) {
      // Authentic draped headscarf/shawl wrapping head & sides gracefully
      px(ctx, hx, headY + 1, look.headscarf, hw, hh);
      px(ctx, hx + 1, headY + 1, look.headscarfHi ?? look.headscarf, hw - 2, 2);
      // Scarf drape over shoulders
      px(ctx, hx - 1, headY + 8, OUTLINE, hw + 2, 4);
      px(ctx, hx, headY + 8, look.headscarf, hw, 3);
      if (drawDir === 'down') {
        // Warm framed face
        px(ctx, hx + 2, headY + 3, look.skin, 6, 5);
        px(ctx, hx + 2, headY + 7, look.skinSh, 6, 1);
      } else if (drawDir === 'side') {
        px(ctx, hx + 5, headY + 3, look.skin, 4, 5);
      }
    } else {
      // Bare head with hair on top/sides
      px(ctx, hx, headY + 1, look.skin, hw, hh - 1);
      if (drawDir !== 'up') {
        px(ctx, hx + 1, headY + 8, look.skinSh, hw - 2, 1);
      }
      // Hair crown
      px(ctx, hx, headY + 1, look.hair, hw, drawDir === 'up' ? 8 : 3);
      px(ctx, hx + 1, headY + 1, look.hairHi, hw - 3, 1);
      if (drawDir !== 'up') {
        px(ctx, hx, headY + 3, look.hair, 2, 3);
        if (drawDir === 'down') px(ctx, hx + hw - 2, headY + 3, look.hair, 2, 3);
        else px(ctx, hx, headY + 3, look.hair, 4, 5);
      }
      // Mechanic cap
      if (look.cap) {
        px(ctx, hx - 1, headY, OUTLINE, hw + 2, 4);
        px(ctx, hx, headY + 1, look.cap, hw, 2);
        px(ctx, hx + 2, headY + 1, '#6694ba', hw - 4, 1);
        if (drawDir === 'down') px(ctx, hx + 1, headY + 3, '#22384c', hw - 2, 1);
        else if (drawDir === 'side') px(ctx, hx + 6, headY + 3, '#22384c', 5, 1);
      }
    }

    // Beard for Elder & Merchant
    if (look.beard && drawDir === 'down') {
      px(ctx, hx + 2, headY + 7, look.beard, 6, 3);
      px(ctx, hx + 3, headY + 9, look.beard, 4, 1);
    }

    // Eyes (glowing amber/red for infected!)
    const eyeCol = look.isInfected ? (alert ? '#ff3d3d' : '#ffbf3b') : '#241b15';
    if (drawDir === 'down') {
      px(ctx, hx + 2, headY + 5, eyeCol, 2, look.isInfected ? 2 : 2);
      px(ctx, hx + 6, headY + 5, eyeCol, 2, look.isInfected ? 2 : 2);
      if (!look.isInfected) {
        px(ctx, hx + 2, headY + 5, '#ffffff', 1, 1);
        px(ctx, hx + 6, headY + 5, '#ffffff', 1, 1);
        // Subtle rosy cheeks on Sara
        if (lookId === 'npc_sara') {
          px(ctx, hx + 1, headY + 7, '#f29e8f', 1, 1);
          px(ctx, hx + 8, headY + 7, '#f29e8f', 1, 1);
        }
      }
      if (look.glasses) {
        px(ctx, hx + 1, headY + 5, '#a8e2f5', 3, 1);
        px(ctx, hx + 6, headY + 5, '#a8e2f5', 3, 1);
        px(ctx, hx + 4, headY + 5, '#3b4a52', 2, 1);
      }
    } else if (drawDir === 'side') {
      px(ctx, hx + 7, headY + 5, eyeCol, 2, 2);
      if (!look.isInfected) px(ctx, hx + 8, headY + 5, '#ffffff', 1, 1);
    }

    if (flip) ctx.restore();

    this.cache.set(key, c);
    return c;
  }
}
