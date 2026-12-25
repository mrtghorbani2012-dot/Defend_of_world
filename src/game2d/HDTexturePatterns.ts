/**
 * High-resolution procedural Canvas2D surface pattern library (128x128 & 256x256).
 * Generates crisp, painterly organic & architectural textures so the 2D top-down
 * world looks rich, sharp, and refined at Retina / full HD resolution with zero chunky pixels.
 */

function seeded(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export class HDTexturePatterns {
  private cache = new Map<string, HTMLCanvasElement>();

  private makeCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    return [c, ctx];
  }

  public getTileCanvas(tileCode: number): HTMLCanvasElement {
    const key = `tile_${tileCode}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    let canvas: HTMLCanvasElement;
    switch (tileCode) {
      case 0:
        canvas = this.buildGrass(false);
        break;
      case 1:
        canvas = this.buildGrass(true);
        break;
      case 2:
        canvas = this.buildWalkway();
        break;
      case 3:
        canvas = this.buildCobblestone();
        break;
      case 5:
        canvas = this.buildWater();
        break;
      case 6:
        canvas = this.buildAsphalt(false);
        break;
      case 7:
        canvas = this.buildAsphalt(true);
        break;
      case 8:
        canvas = this.buildConcrete('#7c848a', false);
        break;
      case 9:
        canvas = this.buildGravel();
        break;
      case 10:
        canvas = this.buildSteelBridge();
        break;
      case 11:
        canvas = this.buildHazard();
        break;
      case 12:
        canvas = this.buildCourtyardPaving();
        break;
      case 13:
        canvas = this.buildHospitalTile('#dce6e9', '#c2d2d6');
        break;
      case 14:
        canvas = this.buildHospitalTile('#d3e3db', '#b7ccc2');
        break;
      case 15:
        canvas = this.buildHospitalTile('#c6dce4', '#a7c3cd');
        break;
      case 16:
        canvas = this.buildHospitalTile('#e2e0d4', '#cbc7b7');
        break;
      case 17:
        canvas = this.buildWoodFloor(false);
        break;
      case 18:
        canvas = this.buildPerimeterHedge();
        break;
      case 19:
        canvas = this.buildHospitalWall(true);
        break;
      case 20:
        canvas = this.buildHospitalWall(false);
        break;
      default:
        canvas = this.buildGrass(false);
    }

    this.cache.set(key, canvas);
    return canvas;
  }

  public getFloorThemeCanvas(theme: 'wood' | 'warm_wood' | 'tile' | 'shop'): HTMLCanvasElement {
    const key = `floor_${theme}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    let c: HTMLCanvasElement;
    if (theme === 'warm_wood') c = this.buildWoodFloor(true);
    else if (theme === 'tile') c = this.buildHospitalTile('#e3dac8', '#cec3ad');
    else if (theme === 'shop') c = this.buildConcrete('#8a8278', true);
    else c = this.buildWoodFloor(false);

    this.cache.set(key, c);
    return c;
  }

  public getPersianRug(): HTMLCanvasElement {
    const key = 'persian_rug';
    const cached = this.cache.get(key);
    if (cached) return cached;

    const [c, ctx] = this.makeCanvas(256, 176);
    // Deep crimson base
    ctx.fillStyle = '#7e2428';
    ctx.fillRect(0, 0, 256, 176);
    // Outer indigo border
    ctx.strokeStyle = '#1f2e42';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 238, 158);
    // Gold ornamental border
    ctx.strokeStyle = '#d8a852';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 216, 136);
    ctx.strokeStyle = '#e7c980';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 28, 200, 120);
    // Inner cream frame
    ctx.fillStyle = '#922e31';
    ctx.fillRect(36, 36, 184, 104);
    // Geometric diamond motifs along border
    for (let x = 28; x <= 228; x += 20) {
      this.drawDiamond(ctx, x, 10, 4, '#e6bd6c');
      this.drawDiamond(ctx, x, 166, 4, '#e6bd6c');
    }
    for (let y = 28; y <= 148; y += 20) {
      this.drawDiamond(ctx, 10, y, 4, '#e6bd6c');
      this.drawDiamond(ctx, 246, y, 4, '#e6bd6c');
    }
    // Central medallion
    ctx.save();
    ctx.translate(128, 88);
    ctx.fillStyle = '#1f2e42';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(48, 0);
    ctx.lineTo(0, 34);
    ctx.lineTo(-48, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e4bd6d';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#d9a44b';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(24, 0);
    ctx.lineTo(0, 18);
    ctx.lineTo(-24, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7e2428';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Fine weave sheen
    ctx.fillStyle = 'rgba(255,248,220,0.035)';
    for (let y = 0; y < 176; y += 3) {
      ctx.fillRect(0, y, 256, 1);
    }

    this.cache.set(key, c);
    return c;
  }

  private drawDiamond(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    fill: string,
  ) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  }

  private buildGrass(withFlowers: boolean): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#4e7d42';
    ctx.fillRect(0, 0, 128, 128);

    // Soft organic moss & sunlight patches
    for (let i = 0; i < 24; i++) {
      const x = seeded(i * 4.1) * 128;
      const y = seeded(i * 9.3) * 128;
      const r = 10 + seeded(i * 15.7) * 22;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(104, 152, 74, 0.34)' : 'rgba(54, 96, 46, 0.28)');
      g.addColorStop(1, 'rgba(78, 125, 66, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Fine grass tufts
    for (let i = 0; i < 280; i++) {
      const x = seeded(i * 13.7 + 1) * 128;
      const y = seeded(i * 19.1 + 2) * 128;
      const h = 3 + seeded(i * 5.9) * 5;
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(122,174,88,0.65)' : i % 3 === 1 ? 'rgba(46,84,38,0.55)' : 'rgba(92,140,68,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (seeded(i * 3.3) - 0.5) * 3.5, y - h);
      ctx.stroke();
    }

    if (withFlowers) {
      for (let i = 0; i < 9; i++) {
        const x = 12 + seeded(i * 29.3) * 104;
        const y = 12 + seeded(i * 41.7) * 104;
        const petal = i % 3 === 0 ? '#f8e68f' : i % 3 === 1 ? '#fffbf0' : '#f0a6b4';
        ctx.fillStyle = petal;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#d9982c';
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return c;
  }

  private buildWalkway(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#b99f7c';
    ctx.fillRect(0, 0, 128, 128);
    // Warm compacted earth grain
    for (let i = 0; i < 200; i++) {
      const x = seeded(i * 11.7) * 128;
      const y = seeded(i * 23.3) * 128;
      const r = 0.8 + seeded(i * 7.1) * 1.9;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(138, 112, 82, 0.35)' : 'rgba(225, 206, 178, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flat stepping stones
    const stones = [
      [26, 28, 22, 16],
      [76, 36, 26, 18],
      [42, 78, 24, 17],
      [94, 92, 22, 16],
    ];
    stones.forEach(([x, y, w, h], idx) => {
      ctx.fillStyle = 'rgba(72, 58, 42, 0.25)';
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 3, w, h, 7);
      ctx.fill();
      ctx.fillStyle = idx % 2 === 0 ? '#d2c2aa' : '#c7b59a';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,248,236,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    return c;
  }

  private buildCobblestone(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#5c554b';
    ctx.fillRect(0, 0, 128, 128);
    const rows = 4;
    const cols = 4;
    const rh = 128 / rows;
    const cw = 128 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const idx = r * 19 + col * 11 + 50;
        const x = col * cw + off + 2;
        const y = r * rh + 2;
        const w = cw - 4;
        const h = rh - 4;
        const lum = 148 + Math.floor((seeded(idx) - 0.5) * 28);
        const grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, `rgb(${lum + 14}, ${lum + 8}, ${lum - 4})`);
        grad.addColorStop(1, `rgb(${lum - 8}, ${lum - 12}, ${lum - 20})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,250,236,0.2)';
        ctx.fillRect(x + 3, y + 2, w - 6, 3);
      }
    }
    return c;
  }

  private buildWater(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, '#2a6f8c');
    g.addColorStop(0.5, '#3381a1');
    g.addColorStop(1, '#235e78');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    // Crisp specular ripples
    ctx.strokeStyle = 'rgba(195, 238, 250, 0.28)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const y = 12 + i * 15;
      const xOff = seeded(i * 7.3) * 40;
      ctx.beginPath();
      ctx.moveTo(xOff, y);
      ctx.quadraticCurveTo(xOff + 24, y - 4, xOff + 48, y);
      ctx.stroke();
    }
    return c;
  }

  private buildAsphalt(withStripe: boolean): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#3f444a';
    ctx.fillRect(0, 0, 128, 128);
    // Fine mineral speckle
    for (let i = 0; i < 360; i++) {
      const x = seeded(i * 17.3) * 128;
      const y = seeded(i * 29.1) * 128;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(10,12,15,0.16)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    // Hairline crack
    ctx.strokeStyle = 'rgba(22,25,29,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(18, 12);
    ctx.lineTo(36, 40);
    ctx.lineTo(29, 64);
    ctx.lineTo(52, 92);
    ctx.stroke();
    if (withStripe) {
      ctx.fillStyle = '#dfbd54';
      ctx.beginPath();
      ctx.roundRect(14, 58, 100, 12, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(40,42,46,0.16)';
      ctx.fillRect(36, 58, 8, 12);
      ctx.fillRect(88, 58, 6, 12);
    }
    return c;
  }

  private buildConcrete(baseHex: string, subtleWarm: boolean): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 200; i++) {
      const x = seeded(i * 14.3) * 128;
      const y = seeded(i * 21.7) * 128;
      ctx.fillStyle = subtleWarm
        ? i % 2 === 0
          ? 'rgba(255,245,230,0.06)'
          : 'rgba(60,50,40,0.08)'
        : i % 2 === 0
          ? 'rgba(255,255,255,0.05)'
          : 'rgba(30,36,42,0.08)';
      ctx.fillRect(x, y, 2.2, 2.2);
    }
    ctx.strokeStyle = 'rgba(36,40,44,0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, 126.5, 126.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(126, 2);
    ctx.moveTo(2, 2);
    ctx.lineTo(2, 126);
    ctx.stroke();
    return c;
  }

  private buildGravel(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#68635b';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      const x = seeded(i * 9.7) * 128;
      const y = seeded(i * 16.3) * 128;
      const r = 1 + seeded(i * 22.1) * 2.4;
      ctx.fillStyle =
        i % 3 === 0 ? '#817a70' : i % 3 === 1 ? '#534e47' : '#948b7e';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  private buildSteelBridge(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#667580';
    ctx.fillRect(0, 0, 128, 128);
    // Diamond plate ribs
    ctx.fillStyle = '#7e8f9c';
    for (let y = 0; y < 128; y += 16) {
      ctx.fillRect(0, y, 128, 4);
      for (let x = 8; x < 128; x += 24) {
        ctx.fillStyle = '#9aaab6';
        ctx.beginPath();
        ctx.arc(x, y + 10, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7e8f9c';
    }
    ctx.strokeStyle = '#3f4c54';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 126);
    return c;
  }

  private buildHazard(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#c89e2e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#2d3236';
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i - 48, 128);
      ctx.lineTo(i - 64, 128);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 126, 126);
    return c;
  }

  private buildCourtyardPaving(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#cdd6d9';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#a4b3b8';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 128; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 0; y <= 128; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(2, 2, 60, 4);
    ctx.fillRect(66, 66, 60, 4);
    return c;
  }

  private buildHospitalTile(baseHex: string, groutHex: string): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = groutHex;
    ctx.lineWidth = 2;
    for (let x = 0; x <= 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 128);
      ctx.stroke();
    }
    for (let y = 0; y <= 128; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }
    // Subtle ceramic sheen reflection
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, 'rgba(255,255,255,0.24)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(180,210,220,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return c;
  }

  private buildWoodFloor(dark: boolean): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    const rows = 4;
    const rh = 128 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const lum = dark ? 92 : 148;
      const varL = Math.floor((seeded(r * 17.3) - 0.5) * 16);
      ctx.fillStyle = `rgb(${lum + varL + 22}, ${lum + varL - 6}, ${lum + varL - 36})`;
      ctx.fillRect(0, y, 128, rh);
      // Wood grain streaks
      ctx.strokeStyle = dark ? 'rgba(42,26,14,0.28)' : 'rgba(95,62,34,0.2)';
      ctx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        ctx.moveTo(0, y + 4 + g * 5);
        ctx.bezierCurveTo(42, y + 2 + g * 5, 86, y + 7 + g * 5, 128, y + 4 + g * 5);
        ctx.stroke();
      }
      // Seam lines
      ctx.strokeStyle = 'rgba(40,26,14,0.38)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
      const splitX = ((r * 57) % 96) + 16;
      ctx.beginPath();
      ctx.moveTo(splitX, y);
      ctx.lineTo(splitX, y + rh);
      ctx.stroke();
    }
    return c;
  }

  private buildPerimeterHedge(): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    ctx.fillStyle = '#243c24';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 42; i++) {
      const x = seeded(i * 12.1) * 128;
      const y = seeded(i * 19.7) * 128;
      const r = 10 + seeded(i * 8.3) * 16;
      ctx.fillStyle = i % 3 === 0 ? '#325431' : i % 3 === 1 ? '#294729' : '#3d6639';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  private buildHospitalWall(exterior: boolean): HTMLCanvasElement {
    const [c, ctx] = this.makeCanvas(128);
    // Crisp top-down architectural wall cap with bevel
    ctx.fillStyle = exterior ? '#465e69' : '#586d78';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = exterior ? '#65818d' : '#7a929e';
    ctx.fillRect(8, 8, 112, 112);
    // Bottom face hint for 2.5D depth
    ctx.fillStyle = exterior ? '#c5d6dc' : '#d6e3e8';
    ctx.fillRect(0, 96, 128, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(8, 8, 112, 6);
    return c;
  }
}
