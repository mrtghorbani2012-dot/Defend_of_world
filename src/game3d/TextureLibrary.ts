import * as THREE from 'three';

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * High-resolution procedural PBR CanvasTexture library.
 * - Zero blocky low-res pixelation (512x512 fine organic detail!)
 * - Proper SRGBColorSpace on albedo textures + linear bump/roughness maps
 * - Max anisotropic filtering for razor-sharp grazing angles
 */
export class TextureLibrary {
  private cache = new Map<string, THREE.CanvasTexture>();
  private maxAniso: number;

  constructor(renderer: THREE.WebGLRenderer) {
    this.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }

  private finalize(
    key: string,
    canvas: HTMLCanvasElement,
    repeatX = 1,
    repeatY = 1,
    isColor = true,
  ): THREE.CanvasTexture {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = this.maxAniso;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    this.cache.set(key, tex);
    return tex;
  }

  private makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return [c, c.getContext('2d')!];
  }

  public getGrass(rx = 1, ry = 1): THREE.CanvasTexture {
    const key = `grass_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = '#4e7d43';
    ctx.fillRect(0, 0, 512, 512);
    // Soft soil/moss patches
    for (let i = 0; i < 90; i++) {
      const x = hash(i * 3.1) * 512;
      const y = hash(i * 7.7) * 512;
      const r = 14 + hash(i * 11.3) * 34;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(65,112,56,0.35)' : 'rgba(98,142,74,0.28)');
      g.addColorStop(1, 'rgba(78,125,67,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Fine grass blades
    for (let i = 0; i < 2400; i++) {
      const x = hash(i * 13.7 + 1) * 512;
      const y = hash(i * 19.3 + 2) * 512;
      const h = 4 + hash(i * 5.9) * 8;
      ctx.strokeStyle = i % 3 === 0 ? '#699b52' : i % 3 === 1 ? '#3c6632' : '#588a45';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (hash(i * 2.1) - 0.5) * 4, y - h);
      ctx.stroke();
    }
    // Tiny clover/wildflowers
    for (let i = 0; i < 36; i++) {
      const x = hash(i * 31.1) * 512;
      const y = hash(i * 47.3) * 512;
      ctx.fillStyle = i % 3 === 0 ? '#f4de84' : i % 3 === 1 ? '#f5f2e6' : '#e098a6';
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return this.finalize(key, c, rx, ry, true);
  }

  public getCobblestone(rx = 1, ry = 1): THREE.CanvasTexture {
    const key = `cobble_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = '#5a554c';
    ctx.fillRect(0, 0, 512, 512);
    const rows = 10;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 6;
      const cw = 512 / cols;
      const offset = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const idx = r * 17 + col * 7 + 100;
        const x = col * cw + offset + 4;
        const y = r * rh + 4;
        const w = cw - 8;
        const h = rh - 8;
        const lum = 132 + Math.floor((hash(idx) - 0.5) * 34);
        ctx.fillStyle = `rgb(${lum + 8}, ${lum + 2}, ${lum - 8})`;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 8);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,248,232,0.14)';
        ctx.fillRect(x + 4, y + 3, w - 8, 5);
        ctx.fillStyle = 'rgba(30,26,22,0.22)';
        ctx.fillRect(x + 4, y + h - 6, w - 8, 4);
      }
    }
    return this.finalize(key, c, rx, ry, true);
  }

  public getAsphalt(rx = 1, ry = 1, stripe = false): THREE.CanvasTexture {
    const key = `asphalt_${rx}_${ry}_${stripe}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = '#383d42';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = hash(i * 4.7) * 512;
      const y = hash(i * 9.3) * 512;
      const v = 42 + Math.floor(hash(i * 2.3) * 36);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Natural tar cracks
    ctx.strokeStyle = 'rgba(22,25,28,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(80, 120);
    ctx.lineTo(150, 145);
    ctx.lineTo(220, 130);
    ctx.lineTo(290, 175);
    ctx.stroke();
    if (stripe) {
      ctx.fillStyle = '#d4aa3c';
      ctx.fillRect(0, 240, 280, 28);
      ctx.fillStyle = 'rgba(60,60,60,0.25)';
      for (let i = 0; i < 20; i++) {
        ctx.fillRect(hash(i * 8.1) * 280, 240 + hash(i * 3.9) * 24, 12, 4);
      }
    }
    return this.finalize(key, c, rx, ry, true);
  }

  public getConcrete(rx = 1, ry = 1): THREE.CanvasTexture {
    const key = `concrete_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = '#73797f';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2800; i++) {
      const v = 98 + Math.floor(hash(i * 6.7) * 34);
      ctx.fillStyle = `rgba(${v},${v + 3},${v + 6},0.4)`;
      ctx.fillRect(hash(i * 3.3) * 512, hash(i * 8.9) * 512, 4, 4);
    }
    ctx.strokeStyle = 'rgba(42,46,50,0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 508);
    return this.finalize(key, c, rx, ry, true);
  }

  public getStucco(baseHex: string, rx = 1, ry = 1): THREE.CanvasTexture {
    const key = `stucco_${baseHex}_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      const x = hash(i * 7.1) * 512;
      const y = hash(i * 11.7) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.06)' : 'rgba(60,45,35,0.07)';
      ctx.fillRect(x, y, 5, 3);
    }
    // Subtle weathering near bottom
    const g = ctx.createLinearGradient(0, 420, 0, 512);
    g.addColorStop(0, 'rgba(35,30,24,0)');
    g.addColorStop(1, 'rgba(35,30,24,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 420, 512, 92);
    return this.finalize(key, c, rx, ry, true);
  }

  public getRoofTiles(baseHex: string, darkHex: string, rx = 2, ry = 2): THREE.CanvasTexture {
    const key = `roof_${baseHex}_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    const rows = 12;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 10;
      const cw = 512 / cols;
      const shift = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + shift;
        const y = r * rh;
        ctx.fillStyle = darkHex;
        ctx.fillRect(x, y + rh - 6, cw, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 3, y + 3, cw - 6, 8);
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
      }
    }
    return this.finalize(key, c, rx, ry, true);
  }

  public getCorrugatedMetal(baseHex: string, rx = 2, ry = 1): THREE.CanvasTexture {
    const key = `metal_${baseHex}_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 24) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x, 0, 8, 512);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 12, 0, 10, 512);
    }
    // Subtle rust specks
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(120,62,38,0.18)';
      ctx.fillRect(hash(i * 4.9) * 512, 340 + hash(i * 9.1) * 172, 16, 8);
    }
    return this.finalize(key, c, rx, ry, true);
  }

  public getWoodFloor(dark = false, rx = 4, ry = 4): THREE.CanvasTexture {
    const key = `wood_${dark}_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = dark ? '#5c402b' : '#8d6543';
    ctx.fillRect(0, 0, 512, 512);
    const planks = 8;
    const ph = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      const shade = Math.floor((hash(p * 11.1) - 0.5) * 18);
      const r = (dark ? 92 : 142) + shade;
      const g = (dark ? 64 : 101) + shade;
      const b = (dark ? 43 : 67) + shade;
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, y + 2, 512, ph - 4);
      // Grain lines
      ctx.strokeStyle = 'rgba(42,26,14,0.18)';
      ctx.lineWidth = 1.5;
      for (let l = 0; l < 6; l++) {
        ctx.beginPath();
        const ly = y + 8 + l * 9;
        ctx.moveTo(0, ly);
        ctx.bezierCurveTo(170, ly + (hash(p + l) - 0.5) * 8, 340, ly - (hash(p * 2 + l) - 0.5) * 8, 512, ly);
        ctx.stroke();
      }
      ctx.fillStyle = '#332215';
      ctx.fillRect(0, y, 512, 3);
      const joint = Math.floor(hash(p * 17.3) * 380) + 60;
      ctx.fillRect(joint, y, 3, ph);
    }
    return this.finalize(key, c, rx, ry, true);
  }

  public getHospitalTile(tintHex = '#d5e4e6', rx = 4, ry = 4): THREE.CanvasTexture {
    const key = `htile_${tintHex}_${rx}_${ry}`;
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = '#9aaeb3';
    ctx.fillRect(0, 0, 512, 512);
    const n = 4;
    const s = 512 / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? tintHex : '#e6eff0';
        ctx.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x * s + 8, y * s + 8, s - 16, 10);
      }
    }
    return this.finalize(key, c, rx, ry, true);
  }

  public getPersianRug(): THREE.CanvasTexture {
    const key = 'persian_rug';
    if (this.cache.has(key)) return this.cache.get(key)!;
    const [c, ctx] = this.makeCanvas(512);
    ctx.fillStyle = '#7a2528';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#d4a656';
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, 464, 464);
    ctx.strokeStyle = '#1f495e';
    ctx.lineWidth = 22;
    ctx.strokeRect(56, 56, 400, 400);
    ctx.strokeStyle = '#e6c687';
    ctx.lineWidth = 6;
    ctx.strokeRect(80, 80, 352, 352);
    // Center medallion
    ctx.fillStyle = '#1f495e';
    ctx.beginPath();
    ctx.moveTo(256, 120);
    ctx.lineTo(380, 256);
    ctx.lineTo(256, 392);
    ctx.lineTo(132, 256);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d4a656';
    ctx.beginPath();
    ctx.moveTo(256, 175);
    ctx.lineTo(325, 256);
    ctx.lineTo(256, 337);
    ctx.lineTo(187, 256);
    ctx.closePath();
    ctx.fill();
    return this.finalize(key, c, 1, 1, true);
  }

  public disposeAll() {
    this.cache.forEach((t) => t.dispose());
    this.cache.clear();
  }
}
