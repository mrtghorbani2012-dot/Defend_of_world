import * as THREE from 'three';
import { TextureLibrary } from './TextureLibrary';
import { InfectedVariant, NPCKind } from '../game/data/types';

function setShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Composite 3-12 part PBR procedural 3D model factory.
 * Every prop, building, vehicle, tree, and character is grounded at y = 0.
 * Zero default primitive placeholders!
 */
export class ModelFactory {
  constructor(private tex: TextureLibrary) {}

  // ===========================================================================
  // DETAILED 3D HOUSES & INDUSTRIAL BUILDINGS
  // ===========================================================================
  public createHouse(
    widthM: number,
    depthM: number,
    variant: 'terracotta' | 'blue' | 'cream' | 'shop',
    enterable = false,
  ): THREE.Group {
    const g = new THREE.Group();
    const h = 4.4;

    const wallColor =
      variant === 'terracotta'
        ? '#dfd0b8'
        : variant === 'blue'
          ? '#d4dce3'
          : variant === 'cream'
            ? '#e6dcc5'
            : '#dfd1b6';
    const roofColor =
      variant === 'terracotta'
        ? '#a64d36'
        : variant === 'blue'
          ? '#43607c'
          : variant === 'cream'
            ? '#526e4a'
            : '#a83c32';
    const roofDark =
      variant === 'terracotta'
        ? '#753120'
        : variant === 'blue'
          ? '#2a3f54'
          : variant === 'cream'
            ? '#384f32'
            : '#75251e';

    // 1. Stone foundation plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(widthM + 0.35, 0.55, depthM + 0.35),
      new THREE.MeshStandardMaterial({ color: 0x6f695f, roughness: 0.92 }),
    );
    plinth.position.y = 0.275;
    g.add(plinth);

    // 2. Main textured masonry body
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(widthM, h, depthM),
      new THREE.MeshStandardMaterial({
        map: this.tex.getStucco(wallColor, 2, 1),
        roughness: 0.85,
      }),
    );
    body.position.y = 0.5 + h / 2;
    g.add(body);

    // 3. Cornice trim molding
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(widthM + 0.25, 0.24, depthM + 0.25),
      new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.78 }),
    );
    trim.position.y = 0.5 + h;
    g.add(trim);

    // 4. Pitched tiled roof (beveled extrusion prism)
    const roofH = 2.4;
    const shape = new THREE.Shape();
    shape.moveTo(-depthM / 2 - 0.55, 0);
    shape.lineTo(0, roofH);
    shape.lineTo(depthM / 2 + 0.55, 0);
    shape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(shape, {
      depth: widthM + 0.9,
      bevelEnabled: false,
    });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-(widthM + 0.9) / 2, 0.5 + h, 0);
    const roofMat = new THREE.MeshStandardMaterial({
      map: this.tex.getRoofTiles(roofColor, roofDark, 3, 2),
      roughness: 0.76,
    });
    g.add(new THREE.Mesh(roofGeo, roofMat));

    // 5. Chimney stack
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.2, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x824c3e, roughness: 0.9 }),
    );
    chimney.position.set(widthM * 0.28, 0.5 + h + 1.5, -depthM * 0.18);
    g.add(chimney);

    // 6. Front Wooden Door with brass handle & overhang awning
    const frontZ = depthM / 2 + 0.06;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.55, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.72 }),
    );
    frame.position.set(0, 0.5 + 1.25, frontZ);
    g.add(frame);

    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 2.32, 0.12),
      new THREE.MeshStandardMaterial({
        color: enterable ? 0x6e4226 : 0x543a2b,
        roughness: 0.65,
      }),
    );
    doorPanel.position.set(0, 0.5 + 1.18, frontZ + 0.1);
    g.add(doorPanel);

    const handle = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.85, roughness: 0.22 }),
    );
    handle.position.set(0.45, 0.5 + 1.1, frontZ + 0.2);
    g.add(handle);

    // Front porch steps
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.32, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x999287, roughness: 0.9 }),
    );
    step.position.set(0, 0.16, frontZ + 0.5);
    g.add(step);

    // Shop striped awning OR house porch canopy
    if (variant === 'shop') {
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(widthM - 0.6, 0.25, 1.6),
        new THREE.MeshStandardMaterial({ color: 0xb83a32, roughness: 0.7 }),
      );
      awning.position.set(0, 3.3, frontZ + 0.75);
      awning.rotation.x = 0.25;
      g.add(awning);
    } else {
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.22, 1.25),
        new THREE.MeshStandardMaterial({ color: enterable ? 0x9c4c36 : 0x4b5c69, roughness: 0.75 }),
      );
      canopy.position.set(0, 3.18, frontZ + 0.55);
      canopy.rotation.x = 0.16;
      g.add(canopy);
    }

    // 7. Recessed Glowing Shuttered Windows on front & sides
    const addWindow = (wx: number, wy: number, wz: number, rotY = 0) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.18, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x8d867a, roughness: 0.85 }),
      );
      sill.position.y = -0.68;
      wg.add(sill);
      const wFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 1.4, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x382a20, roughness: 0.7 }),
      );
      wg.add(wFrame);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 1.16, 0.12),
        new THREE.MeshStandardMaterial({
          color: 0xf5d489,
          emissive: 0xe6a84c,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.15,
        }),
      );
      glass.position.z = 0.06;
      wg.add(glass);
      // Mullion cross
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 0.16), new THREE.MeshStandardMaterial({ color: 0x382a20 }));
      m1.position.z = 0.09;
      wg.add(m1);
      const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.16, 0.16), new THREE.MeshStandardMaterial({ color: 0x382a20 }));
      m2.position.z = 0.09;
      wg.add(m2);
      g.add(wg);
    };

    addWindow(-widthM * 0.29, 2.55, frontZ);
    addWindow(widthM * 0.29, 2.55, frontZ);
    addWindow(-widthM * 0.25, 2.55, -frontZ, Math.PI);
    addWindow(widthM * 0.25, 2.55, -frontZ, Math.PI);

    // Subtle porch lantern light indicator for enterable houses!
    if (enterable) {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.34, 0.24),
        new THREE.MeshStandardMaterial({
          color: 0xffe49e,
          emissive: 0xffb84d,
          emissiveIntensity: 1.4,
        }),
      );
      lamp.position.set(1.2, 2.75, frontZ + 0.28);
      g.add(lamp);
    }

    setShadows(g, true, true);
    return g;
  }

  public createIndustrialBuilding(
    w: number,
    d: number,
    h: number,
    wallHex: string,
    stripeHex: string,
    smokestacks = false,
  ): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({
        map: this.tex.getCorrugatedMetal(wallHex, 3, 1),
        roughness: 0.62,
        metalness: 0.45,
      }),
    );
    base.position.y = h / 2;
    g.add(base);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.4, 0.45, d + 0.4),
      new THREE.MeshStandardMaterial({ color: 0x384047, roughness: 0.72, metalness: 0.4 }),
    );
    roof.position.y = h + 0.22;
    g.add(roof);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, 0.45, d + 0.08),
      new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.55 }),
    );
    stripe.position.y = h - 0.9;
    g.add(stripe);

    // Roll-up steel bay door
    const bay = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(3.6, w * 0.4), 3.4, 0.2),
      new THREE.MeshStandardMaterial({
        map: this.tex.getCorrugatedMetal('#4a535c', 1, 2),
        metalness: 0.6,
        roughness: 0.42,
      }),
    );
    bay.position.set(0, 1.7, d / 2 + 0.06);
    g.add(bay);

    // Rooftop ventilation duct
    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.9, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x67727d, metalness: 0.65, roughness: 0.35 }),
    );
    vent.position.set(-w * 0.2, h + 0.85, 0);
    g.add(vent);

    if (smokestacks) {
      [-w * 0.26, -w * 0.08].forEach((sx) => {
        const st = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.88, 6.2, 12),
          new THREE.MeshStandardMaterial({ color: 0x525a61, metalness: 0.5, roughness: 0.55 }),
        );
        st.position.set(sx, h + 3.0, -d * 0.2);
        g.add(st);
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(0.69, 0.72, 0.9, 12),
          new THREE.MeshStandardMaterial({ color: 0xa84330, roughness: 0.6 }),
        );
        band.position.set(sx, h + 5.1, -d * 0.2);
        g.add(band);
      });
    }

    setShadows(g, true, true);
    return g;
  }

  // ===========================================================================
  // NATURAL TREES, VEHICLES, PROPS & INTERACTABLES
  // ===========================================================================
  public createTree(kind: 'oak' | 'cypress'): THREE.Group {
    const g = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ color: 0x5e3e28, roughness: 0.95 });

    if (kind === 'oak') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 3.2, 8), bark);
      trunk.position.y = 1.6;
      g.add(trunk);

      const leafCols = [0x2e6429, 0x3b7a34, 0x4b8f3e, 0x265422];
      const clusters: Array<[number, number, number, number]> = [
        [0, 3.8, 0, 1.85],
        [-1.05, 3.4, 0.5, 1.25],
        [1.0, 3.5, -0.45, 1.3],
        [0.2, 4.9, 0.2, 1.35],
        [-0.4, 3.6, -0.95, 1.1],
      ];
      clusters.forEach(([x, y, z, r], i) => {
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(r, 1),
          new THREE.MeshStandardMaterial({
            color: leafCols[i % leafCols.length],
            roughness: 0.88,
            flatShading: true,
          }),
        );
        crown.position.set(x, y, z);
        crown.scale.set(1.05, 0.86, 1.0);
        g.add(crown);
      });
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 7), bark);
      trunk.position.y = 0.9;
      g.add(trunk);
      const layers: Array<[number, number, number]> = [
        [2.2, 1.05, 2.2],
        [3.6, 0.86, 2.0],
        [4.8, 0.62, 1.7],
        [5.8, 0.35, 1.2],
      ];
      layers.forEach(([y, r, h], idx) => {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(r, h, 8),
          new THREE.MeshStandardMaterial({
            color: idx % 2 === 0 ? 0x244f28 : 0x316634,
            roughness: 0.9,
            flatShading: true,
          }),
        );
        cone.position.y = y;
        g.add(cone);
      });
    }

    setShadows(g, true, true);
    return g;
  }

  public createVehicle(kind: 'sedan_red' | 'sedan_blue' | 'truck' | 'ambulance'): THREE.Group {
    const g = new THREE.Group();
    const isAmb = kind === 'ambulance';
    const isTruck = kind === 'truck';
    const bodyColor =
      kind === 'sedan_red'
        ? 0xa83b34
        : kind === 'sedan_blue'
          ? 0x355f80
          : isTruck
            ? 0x665e52
            : 0xe6ecee;

    const paint = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      roughness: 0.28,
      metalness: 0.45,
      clearcoat: 0.65,
    });
    const glass = new THREE.MeshStandardMaterial({
      color: 0x314a5c,
      roughness: 0.12,
      metalness: 0.7,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.92 });
    const hubMat = new THREE.MeshStandardMaterial({ color: 0xadb8bf, metalness: 0.8, roughness: 0.25 });

    const chassisL = isAmb ? 4.4 : 3.9;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(chassisL, 0.78, 1.8), paint);
    chassis.position.y = 0.72;
    g.add(chassis);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(isAmb ? 2.8 : isTruck ? 1.5 : 2.1, 0.72, 1.62),
      isAmb ? new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.35 }) : paint,
    );
    cabin.position.set(isTruck ? 0.5 : isAmb ? -0.45 : -0.1, 1.42, 0);
    g.add(cabin);

    const win = new THREE.Mesh(
      new THREE.BoxGeometry(isTruck ? 1.56 : 1.9, 0.5, 1.68),
      glass,
    );
    win.position.set(isTruck ? 0.5 : isAmb ? -0.4 : -0.1, 1.42, 0);
    g.add(win);

    // 4 wheels with alloy hubs
    const wx = isAmb ? 1.4 : 1.2;
    [
      [-wx, -0.88],
      [-wx, 0.88],
      [wx, -0.88],
      [wx, 0.88],
    ].forEach(([x, z]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12), wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.38, z);
      g.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.29, 8), hubMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(x, 0.38, z);
      g.add(hub);
    });

    // Headlights
    [-0.58, 0.58].forEach((z) => {
      const hl = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.22, 0.32),
        new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd275, emissiveIntensity: 0.4 }),
      );
      hl.position.set(chassisL / 2 + 0.02, 0.78, z);
      g.add(hl);
    });

    if (isAmb) {
      const barRed = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.18, 0.45),
        new THREE.MeshStandardMaterial({ color: 0xe63939, emissive: 0xe63939, emissiveIntensity: 0.9 }),
      );
      barRed.position.set(0.55, 1.88, 0.3);
      g.add(barRed);
      const barBlue = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.18, 0.45),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.9 }),
      );
      barBlue.position.set(0.55, 1.88, -0.3);
      g.add(barBlue);
    }

    setShadows(g, true, true);
    return g;
  }

  public createStreetLantern(industrial = false): THREE.Group {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 3.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x2c343b, metalness: 0.7, roughness: 0.38 }),
    );
    pole.position.y = 1.9;
    g.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      new THREE.MeshStandardMaterial({
        color: industrial ? 0xb5e6f2 : 0xffe49e,
        emissive: industrial ? 0x6ec6db : 0xffb347,
        emissiveIntensity: 1.5,
      }),
    );
    bulb.position.y = 3.9;
    g.add(bulb);
    setShadows(g, true, false);
    return g;
  }

  public createWell(): THREE.Group {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.2, 1.0, 12),
      new THREE.MeshStandardMaterial({ color: 0x807a70, roughness: 0.9 }),
    );
    base.position.y = 0.5;
    g.add(base);
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 12),
      new THREE.MeshStandardMaterial({ color: 0x2d7d99, roughness: 0.15, metalness: 0.3 }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.92;
    g.add(water);
    [-0.95, 0.95].forEach((x) => {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 1.8, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.85 }),
      );
      post.position.set(x, 1.7, 0);
      g.add(post);
    });
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 1.0, 4),
      new THREE.MeshStandardMaterial({ color: 0x9e4b34, roughness: 0.78 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.95;
    g.add(roof);
    setShadows(g, true, true);
    return g;
  }

  public createContainer(colorHex: number): THREE.Group {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.5, 2.3),
      new THREE.MeshStandardMaterial({
        map: this.tex.getCorrugatedMetal(`#${colorHex.toString(16).padStart(6, '0')}`, 2, 1),
        metalness: 0.45,
        roughness: 0.58,
      }),
    );
    box.position.y = 1.25;
    g.add(box);
    setShadows(g, true, true);
    return g;
  }

  public createStorageTank(): THREE.Group {
    const g = new THREE.Group();
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.85, 3.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x8d9aa3, metalness: 0.65, roughness: 0.36 }),
    );
    cyl.position.y = 1.9;
    g.add(cyl);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xa2b0ba, metalness: 0.68, roughness: 0.32 }),
    );
    cap.position.y = 3.8;
    g.add(cap);
    setShadows(g, true, true);
    return g;
  }

  public createCrate(glow = false): THREE.Group {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.9, 1.1),
      new THREE.MeshStandardMaterial({
        color: glow ? 0xb8803c : 0x8a613a,
        roughness: 0.78,
        emissive: glow ? 0x5c3e10 : 0x000000,
        emissiveIntensity: glow ? 0.4 : 0,
      }),
    );
    box.position.y = 0.45;
    g.add(box);
    if (glow) {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(1.14, 0.16, 1.14),
        new THREE.MeshStandardMaterial({ color: 0xf2c45a, metalness: 0.85, roughness: 0.25 }),
      );
      band.position.y = 0.56;
      g.add(band);
    }
    setShadows(g, true, true);
    return g;
  }

  public createGenerator(powered: boolean): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.4, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x4b5861, metalness: 0.6, roughness: 0.42 }),
    );
    body.position.y = 0.7;
    g.add(body);
    const light = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.28, 0.15),
      new THREE.MeshStandardMaterial({
        color: powered ? 0x4ade80 : 0xef4444,
        emissive: powered ? 0x22c55e : 0xdc2626,
        emissiveIntensity: 1.4,
      }),
    );
    light.position.set(0, 1.05, 0.68);
    g.add(light);
    setShadows(g, true, true);
    return g;
  }

  public createTerminal(isFinal = false): THREE.Group {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.3, 0.75),
      new THREE.MeshStandardMaterial({ color: 0x283540, metalness: 0.65, roughness: 0.35 }),
    );
    stand.position.y = 0.65;
    g.add(stand);
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.6, 0.08),
      new THREE.MeshStandardMaterial({
        color: isFinal ? 0xf7c948 : 0x5eead4,
        emissive: isFinal ? 0xeab308 : 0x14b8a6,
        emissiveIntensity: 1.2,
      }),
    );
    screen.position.set(0, 1.05, 0.38);
    screen.rotation.x = -0.25;
    g.add(screen);
    setShadows(g, true, true);
    return g;
  }

  // ===========================================================================
  // INTERIOR FURNITURE
  // ===========================================================================
  public createFurniture(kind: string): THREE.Group {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x6e4a2d, roughness: 0.72 });
    const fabric = new THREE.MeshStandardMaterial({ color: 0x3b6375, roughness: 0.92 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f2, roughness: 0.55 });

    switch (kind) {
      case 'sofa': {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 0.92), fabric);
        seat.position.y = 0.35;
        g.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.7, 0.24), fabric);
        back.position.set(0, 0.78, -0.34);
        g.add(back);
        [-1.08, 1.08].forEach((x) => {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.55, 0.92), fabric);
          arm.position.set(x, 0.52, 0);
          g.add(arm);
        });
        break;
      }
      case 'table':
      case 'desk': {
        const w = kind === 'desk' ? 2.0 : 1.6;
        const d = 1.0;
        const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), wood);
        top.position.y = 0.76;
        g.add(top);
        [
          [-w / 2 + 0.12, -d / 2 + 0.12],
          [w / 2 - 0.12, -d / 2 + 0.12],
          [-w / 2 + 0.12, d / 2 - 0.12],
          [w / 2 - 0.12, d / 2 - 0.12],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.1), wood);
          leg.position.set(lx, 0.36, lz);
          g.add(leg);
        });
        const paper = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 0.35), whiteMat);
        paper.position.set(0.1, 0.83, 0);
        paper.rotation.y = 0.2;
        g.add(paper);
        break;
      }
      case 'bookshelf': {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.3, 0.52), wood);
        frame.position.y = 1.15;
        g.add(frame);
        const bookCols = [0xa83e36, 0x2f6b7a, 0xc99c3c, 0x456b48, 0x5d4c73];
        [0.55, 1.05, 1.55, 1.98].forEach((by, r) => {
          for (let i = 0; i < 8; i++) {
            const book = new THREE.Mesh(
              new THREE.BoxGeometry(0.22, 0.34, 0.42),
              new THREE.MeshStandardMaterial({ color: bookCols[(r + i) % bookCols.length], roughness: 0.8 }),
            );
            book.position.set(-0.98 + i * 0.28, by, 0.08);
            g.add(book);
          }
        });
        break;
      }
      case 'bed': {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.4, 2.6), wood);
        frame.position.y = 0.28;
        g.add(frame);
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.28, 2.4), whiteMat);
        mattress.position.y = 0.6;
        g.add(mattress);
        const blanket = new THREE.Mesh(
          new THREE.BoxGeometry(1.98, 0.22, 1.55),
          new THREE.MeshStandardMaterial({ color: 0x3b7a8c, roughness: 0.9 }),
        );
        blanket.position.set(0, 0.66, 0.42);
        g.add(blanket);
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.5), whiteMat);
        pillow.position.set(0, 0.78, -0.85);
        g.add(pillow);
        break;
      }
      case 'kitchen_counter': {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.92, 0.82), new THREE.MeshStandardMaterial({ color: 0xd1cbbd, roughness: 0.65 }));
        cab.position.y = 0.46;
        g.add(cab);
        const top = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 0.9), new THREE.MeshStandardMaterial({ color: 0x5c6266, roughness: 0.35 }));
        top.position.y = 0.95;
        g.add(top);
        break;
      }
      case 'wardrobe': {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.2, 0.75), wood);
        box.position.y = 1.1;
        g.add(box);
        break;
      }
      case 'rug': {
        const rug = new THREE.Mesh(
          new THREE.PlaneGeometry(4.2, 3.0),
          new THREE.MeshStandardMaterial({ map: this.tex.getPersianRug(), roughness: 0.95 }),
        );
        rug.rotation.x = -Math.PI / 2;
        rug.position.y = 0.02;
        g.add(rug);
        return g;
      }
      case 'lamp': {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 1.55, 8), new THREE.MeshStandardMaterial({ color: 0x3b332b, metalness: 0.6 }));
        stem.position.y = 0.78;
        g.add(stem);
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.36, 12), new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xffc266, emissiveIntensity: 0.85 }));
        shade.position.y = 1.58;
        g.add(shade);
        break;
      }
      case 'plant': {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 10), new THREE.MeshStandardMaterial({ color: 0x9c553b, roughness: 0.88 }));
        pot.position.y = 0.21;
        g.add(pot);
        const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), new THREE.MeshStandardMaterial({ color: 0x3d7d38, roughness: 0.85, flatShading: true }));
        leaves.position.y = 0.72;
        g.add(leaves);
        break;
      }
      case 'safe': {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.75), new THREE.MeshStandardMaterial({ color: 0x37414a, metalness: 0.75, roughness: 0.35 }));
        s.position.y = 0.425;
        g.add(s);
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.9, roughness: 0.2 }));
        dial.rotation.x = Math.PI / 2;
        dial.position.set(0, 0.48, 0.4);
        g.add(dial);
        break;
      }
      case 'radio': {
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.32), new THREE.MeshStandardMaterial({ color: 0x5c3f28, roughness: 0.6 }));
        r.position.y = 0.78;
        g.add(r);
        const grille = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.04), new THREE.MeshStandardMaterial({ color: 0xd9c293, roughness: 0.8 }));
        grille.position.set(-0.1, 0.78, 0.17);
        g.add(grille);
        const ped = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.56, 0.5), wood);
        ped.position.y = 0.28;
        g.add(ped);
        break;
      }
      case 'bathtub': {
        const tub = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 1.0), whiteMat);
        tub.position.y = 0.325;
        g.add(tub);
        break;
      }
      case 'chair': {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.55), wood);
        seat.position.y = 0.45;
        g.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.08), wood);
        back.position.set(0, 0.75, -0.24);
        g.add(back);
        break;
      }
      default: {
        return this.createCrate(false);
      }
    }
    setShadows(g, true, true);
    return g;
  }

  // ===========================================================================
  // COMPOSITE 3D HUMAN CHARACTERS (Explicitly Female Sara & Ms. Naderi!)
  // ===========================================================================
  public createNPC(kind: NPCKind): THREE.Group {
    const g = new THREE.Group();
    const isFemale = kind === 'survivor' || kind === 'staff';

    const paletteMap: Record<NPCKind, { skin: number; coat: number; pants: number; hair: number; scarf?: number; glasses?: boolean; beard?: number; apron?: boolean; steth?: boolean }> = {
      survivor: {
        // SARA — Explicitly female young Iranian survivor!
        skin: 0xeac0a0,
        coat: 0xc9624c, // Terracotta-coral fitted field jacket
        pants: 0x3b4854,
        hair: 0x3b2416,
        scarf: 0xc4bca0, // Light woven beige-olive headscarf/shawl
      },
      staff: {
        // MS. NADERI — Explicitly female lab researcher!
        skin: 0xebc4a4,
        coat: 0xe8eff2,
        pants: 0x3f5463,
        hair: 0x2e211c,
        scarf: 0x62808c, // Soft teal-grey headscarf
        glasses: true,
      },
      doctor: {
        skin: 0xdfb088,
        coat: 0xf0f4f5,
        pants: 0x2b6e78,
        hair: 0x383c42,
        glasses: true,
        beard: 0x3c4045,
        steth: true,
      },
      merchant: {
        skin: 0xdda57a,
        coat: 0x733845,
        pants: 0x45494f,
        hair: 0x261d18,
        beard: 0x2b201b,
        apron: true,
      },
      elder: {
        skin: 0xe3b996,
        coat: 0x3b6948,
        pants: 0x544b40,
        hair: 0xcfd4d6,
        beard: 0xd9dde0,
        glasses: true,
      },
      mechanic: {
        skin: 0xdcae86,
        coat: 0x385975,
        pants: 0x35424f,
        hair: 0x29201a,
        scarf: 0xd99e30,
      },
    };

    const p = paletteMap[kind];
    const skinMat = new THREE.MeshStandardMaterial({ color: p.skin, roughness: 0.65 });
    const coatMat = new THREE.MeshStandardMaterial({ color: p.coat, roughness: 0.82 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: p.pants, roughness: 0.88 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.78 });
    const hairMat = new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.9 });

    // Legs (grounded at y=0)
    [-0.12, 0.12].forEach((lx) => {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(isFemale ? 0.08 : 0.095, isFemale ? 0.07 : 0.085, 0.76, 10),
        pantsMat,
      );
      leg.position.set(lx, 0.42, 0);
      g.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.24), bootMat);
      shoe.position.set(lx, 0.05, 0.04);
      g.add(shoe);
    });

    // Torso (contoured feminine silhouette for Sara & Ms. Naderi!)
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(
        isFemale ? 0.21 : 0.26,
        isFemale ? 0.19 : 0.24,
        0.64,
        12,
      ),
      coatMat,
    );
    torso.position.y = 1.1;
    g.add(torso);

    // Flared coat hem / tunic for women characters
    if (isFemale) {
      const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.26, 0.24, 12), coatMat);
      hem.position.y = 0.76;
      g.add(hem);
    }

    if (p.apron) {
      const ap = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.62, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xc9b591, roughness: 0.85 }),
      );
      ap.position.set(0, 0.96, 0.23);
      g.add(ap);
    }

    if (p.steth) {
      const st = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.02, 8, 16, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0x303b42, metalness: 0.6 }),
      );
      st.position.set(0, 1.32, 0.14);
      st.rotation.x = 0.5;
      g.add(st);
    }

    // Arms
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(isFemale ? 0.062 : 0.075, isFemale ? 0.055 : 0.065, 0.56, 8),
        coatMat,
      );
      arm.position.set(side * (isFemale ? 0.26 : 0.32), 1.08, 0);
      arm.rotation.z = side * 0.12;
      g.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), skinMat);
      hand.position.set(side * (isFemale ? 0.3 : 0.36), 0.79, 0);
      g.add(hand);
    });

    // Neck & Head
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 10), skinMat);
    neck.position.y = 1.46;
    g.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.185 : 0.2, 16, 16), skinMat);
    head.position.y = 1.66;
    g.add(head);

    // Expressive eyes
    [-0.065, 0.065].forEach((ex) => {
      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.024, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x241914 }),
      );
      eye.position.set(ex, 1.67, isFemale ? 0.165 : 0.175);
      g.add(eye);
    });

    // Hair & Authentic Headscarf/Shawl for Sara & Ms. Naderi!
    if (isFemale && p.scarf) {
      const scarfMat = new THREE.MeshStandardMaterial({ color: p.scarf, roughness: 0.9 });
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.68), scarfMat);
      hood.position.set(0, 1.68, -0.025);
      hood.rotation.x = -0.25;
      g.add(hood);
      // Draping neck shawl
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 12), scarfMat);
      drape.position.set(0, 1.43, 0.01);
      g.add(drape);
      // Visible neat hair bangs at forehead
      const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.08), hairMat);
      bangs.position.set(0, 1.78, 0.145);
      g.add(bangs);
    } else {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.212, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat,
      );
      hair.position.set(0, 1.69, -0.015);
      g.add(hair);
      if (p.scarf) {
        const neckScarf = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 8, 14), new THREE.MeshStandardMaterial({ color: p.scarf, roughness: 0.9 }));
        neckScarf.rotation.x = Math.PI / 2;
        neckScarf.position.y = 1.42;
        g.add(neckScarf);
      }
    }

    if (p.beard) {
      const beard = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshStandardMaterial({ color: p.beard, roughness: 0.95 }),
      );
      beard.scale.set(1, 0.72, 0.7);
      beard.position.set(0, 1.56, 0.09);
      g.add(beard);
    }

    if (p.glasses) {
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e262e, metalness: 0.7 });
      [-0.07, 0.07].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 12), rimMat);
        rim.position.set(gx, 1.67, 0.185);
        g.add(rim);
      });
    }

    setShadows(g, true, true);
    return g;
  }

  public createInfected(variant: InfectedVariant): {
    group: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    leftArm: THREE.Mesh;
    rightArm: THREE.Mesh;
    eyeMat: THREE.MeshStandardMaterial;
  } {
    const g = new THREE.Group();
    const isTank = variant === 'tank';
    const scale = isTank ? 1.14 : 1.0;

    const coatCol =
      variant === 'normal'
        ? 0x56614d
        : variant === 'fast'
          ? 0x73493e
          : variant === 'tank'
            ? 0x424e59
            : 0xaab5b2;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb1bbb0, roughness: 0.72 });
    const coatMat = new THREE.MeshStandardMaterial({ color: coatCol, roughness: 0.9 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x424642, roughness: 0.9 });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xe6a63e,
      emissive: 0xd98a2b,
      emissiveIntensity: 0.7,
    });

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.76, 8), pantsMat);
    leftLeg.position.set(-0.12, 0.4, 0);
    g.add(leftLeg);
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.76, 8), pantsMat);
    rightLeg.position.set(0.12, 0.4, 0);
    g.add(rightLeg);

    // Hunched human torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.68, 0.3), coatMat);
    torso.position.set(0, 1.08, 0.04);
    torso.rotation.x = 0.22;
    g.add(torso);

    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.58, 8), coatMat);
    leftArm.position.set(-0.32, 1.12, 0.16);
    leftArm.rotation.x = -0.85;
    g.add(leftArm);
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.58, 8), coatMat);
    rightArm.position.set(0.32, 1.12, 0.16);
    rightArm.rotation.x = -0.75;
    g.add(rightArm);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), skinMat);
    head.position.set(0, 1.58, 0.14);
    g.add(head);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: 0.95 }),
    );
    hair.position.set(0, 1.61, 0.12);
    g.add(hair);

    [-0.065, 0.065].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
      eye.position.set(ex, 1.59, 0.31);
      g.add(eye);
    });

    g.scale.setScalar(scale);
    setShadows(g, true, true);
    return { group: g, leftLeg, rightLeg, leftArm, rightArm, eyeMat };
  }
}
