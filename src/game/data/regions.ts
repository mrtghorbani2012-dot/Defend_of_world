import { RegionData } from './types';

function makeGrid(width: number, height: number, fill: number): number[][] {
  return Array.from({ length: height }, () => Array.from({ length: width }, () => fill));
}

function fillRect(
  grid: number[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: number,
): void {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      if (grid[y + dy]?.[x + dx] !== undefined) {
        grid[y + dy][x + dx] = tile;
      }
    }
  }
}

function buildPerimeter(grid: number[][], wallTile: number): void {
  const h = grid.length;
  const w = grid[0].length;
  for (let x = 0; x < w; x++) {
    grid[0][x] = wallTile;
    grid[h - 1][x] = wallTile;
  }
  for (let y = 0; y < h; y++) {
    grid[y][0] = wallTile;
    grid[y][w - 1] = wallTile;
  }
}

// =============================================================================
// REGION 1: RESIDENTIAL NEIGHBORHOOD (محله مسکونی)
// =============================================================================
function createResidentialRegion(): RegionData {
  const W = 38;
  const H = 26;
  const tiles = makeGrid(W, H, 0);

  // Subtle wildflower patches on lawns
  const flowerCoords = [
    [3, 9], [4, 10], [7, 8], [13, 8], [17, 10], [18, 9], [20, 8],
    [3, 21], [5, 22], [11, 18], [12, 22], [18, 22], [25, 20], [28, 21],
    [33, 19], [34, 21], [32, 8], [15, 23], [27, 10], [7, 22], [20, 2],
    [10, 2], [29, 2],
  ];
  flowerCoords.forEach(([x, y]) => {
    if (tiles[y]?.[x] !== undefined) tiles[y][x] = 1;
  });

  // Main cobblestone roads
  fillRect(tiles, 1, 11, 36, 3, 3); // Main East-West avenue
  fillRect(tiles, 9, 3, 2, 20, 3); // West vertical street
  fillRect(tiles, 22, 4, 2, 19, 3); // East vertical street

  // Secondary dirt alleys & house walkways
  fillRect(tiles, 4, 7, 2, 4, 2); // Terracotta house path
  fillRect(tiles, 14, 7, 2, 4, 2); // Blue house path
  fillRect(tiles, 24, 10, 4, 1, 2); // Shop porch walkway
  fillRect(tiles, 18, 4, 4, 4, 2); // Elder's garden patio
  fillRect(tiles, 12, 14, 2, 7, 2); // Path down to well
  fillRect(tiles, 11, 19, 5, 3, 2); // Well courtyard
  fillRect(tiles, 5, 19, 4, 2, 2); // South-west house path
  fillRect(tiles, 28, 19, 3, 2, 2); // South-east house path
  fillRect(tiles, 31, 8, 2, 3, 2); // North-east house path

  // Small park pond on bottom left
  fillRect(tiles, 2, 22, 4, 2, 5);

  buildPerimeter(tiles, 18);
  // Open eastern threshold behind gate
  tiles[12][37] = 3;

  // Fence line props at x=36 forcing player through gate at (36, 12)
  const fenceProps = [];
  for (let y = 1; y <= 24; y++) {
    if (y === 12) continue;
    fenceProps.push({
      id: `res_east_fence_${y}`,
      spriteKey: 'fence_v_wood',
      tileX: 36,
      tileY: y,
      solid: true,
    });
  }

  return {
    id: 'residential',
    index: 1,
    name: 'محله مسکونی',
    subtitle: 'کوچه‌های آرام و سرسبز · شروع ماجرا',
    width: W,
    height: H,
    spawnTile: { x: 3, y: 12 },
    tiles,
    buildings: [
      {
        id: 'b_res_house1',
        spriteKey: 'house_terracotta',
        tileX: 2,
        tileY: 3,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
        enterableInteriorId: 'house_homeowner',
      },
      {
        id: 'b_res_house2',
        spriteKey: 'house_blue',
        tileX: 12,
        tileY: 3,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
        enterableInteriorId: 'house_blue_study',
      },
      {
        id: 'b_res_shop',
        spriteKey: 'corner_shop',
        tileX: 24,
        tileY: 6,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
        enterableInteriorId: 'house_shop_backroom',
      },
      {
        id: 'b_res_house3',
        spriteKey: 'house_cream',
        tileX: 30,
        tileY: 4,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
      },
      {
        id: 'b_res_house4',
        spriteKey: 'house_cream',
        tileX: 3,
        tileY: 15,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
        enterableInteriorId: 'house_cream_archive',
      },
      {
        id: 'b_res_house5',
        spriteKey: 'house_terracotta',
        tileX: 16,
        tileY: 16,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
      },
      {
        id: 'b_res_house6',
        spriteKey: 'house_blue',
        tileX: 26,
        tileY: 15,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
      },
    ],
    props: [
      ...fenceProps,
      // Rich trees & foliage
      { id: 't1', spriteKey: 'tree_oak', tileX: 1, tileY: 8, solid: true },
      { id: 't2', spriteKey: 'tree_oak', tileX: 7, tileY: 2, solid: true },
      { id: 't3', spriteKey: 'tree_cypress', tileX: 17, tileY: 2, solid: true },
      { id: 't4', spriteKey: 'tree_oak', tileX: 21, tileY: 2, solid: true },
      { id: 't5', spriteKey: 'tree_cypress', tileX: 29, tileY: 2, solid: true },
      { id: 't6', spriteKey: 'tree_oak', tileX: 34, tileY: 1, solid: true },
      { id: 't7', spriteKey: 'tree_oak', tileX: 1, tileY: 16, solid: true },
      { id: 't8', spriteKey: 'tree_cypress', tileX: 1, tileY: 19, solid: true },
      { id: 't9', spriteKey: 'tree_oak', tileX: 7, tileY: 22, solid: true },
      { id: 't10', spriteKey: 'tree_oak', tileX: 10, tileY: 23, solid: true },
      { id: 't11', spriteKey: 'tree_cypress', tileX: 18, tileY: 23, solid: true },
      { id: 't12', spriteKey: 'tree_oak', tileX: 24, tileY: 22, solid: true },
      { id: 't13', spriteKey: 'tree_cypress', tileX: 32, tileY: 22, solid: true },
      { id: 't14', spriteKey: 'tree_oak', tileX: 34, tileY: 18, solid: true },
      { id: 't15', spriteKey: 'tree_oak', tileX: 33, tileY: 9, solid: true },

      // Bushes & wooden fences
      { id: 'bu1', spriteKey: 'bush', tileX: 3, tileY: 8, solid: true },
      { id: 'bu2', spriteKey: 'bush', tileX: 12, tileY: 8, solid: true },
      { id: 'bu3', spriteKey: 'bush', tileX: 18, tileY: 8, solid: true },
      { id: 'bu4', spriteKey: 'bush', tileX: 28, tileY: 10, solid: true },
      { id: 'bu5', spriteKey: 'bush', tileX: 14, tileY: 15, solid: true },
      { id: 'bu6', spriteKey: 'bush', tileX: 25, tileY: 20, solid: true },
      { id: 'fw1', spriteKey: 'fence_h_wood', tileX: 2, tileY: 10, solid: true },
      { id: 'fw2', spriteKey: 'fence_h_wood', tileX: 6, tileY: 10, solid: true },
      { id: 'fw3', spriteKey: 'fence_h_wood', tileX: 12, tileY: 10, solid: true },
      { id: 'fw4', spriteKey: 'fence_h_wood', tileX: 16, tileY: 10, solid: true },

      // Benches, lanterns, cars, barrels
      { id: 'bn1', spriteKey: 'bench', tileX: 19, tileY: 4, solid: true },
      { id: 'bn2', spriteKey: 'bench', tileX: 11, tileY: 15, solid: true },
      { id: 'ln1', spriteKey: 'lantern', tileX: 8, tileY: 10, solid: false },
      { id: 'ln2', spriteKey: 'lantern', tileX: 11, tileY: 10, solid: false },
      { id: 'ln3', spriteKey: 'lantern', tileX: 21, tileY: 10, solid: false },
      { id: 'ln4', spriteKey: 'lantern', tileX: 29, tileY: 10, solid: false },
      { id: 'ln5', spriteKey: 'lantern', tileX: 35, tileY: 10, solid: false },
      { id: 'car1', spriteKey: 'car_red', tileX: 6, tileY: 13, widthTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'car2', spriteKey: 'car_blue', tileX: 31, tileY: 14, widthTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'br1', spriteKey: 'barrel', tileX: 29, tileY: 9, solid: true },
      { id: 'br2', spriteKey: 'barrel', tileX: 21, tileY: 19, solid: true },
      { id: 'cr_dec1', spriteKey: 'crate', tileX: 2, tileY: 7, solid: true },
    ],
    npcs: [
      {
        id: 'npc_sara',
        name: 'سارا',
        role: 'بازمانده محله',
        gender: 'female',
        kind: 'survivor',
        portraitKey: 'survivor',
        tileX: 11,
        tileY: 12,
        facing: 'left',
        dialogueId: 'sara_intro',
        altDialogueId: 'sara_after',
        altDialogueFlag: 'met_sara',
      },
      {
        id: 'npc_elder',
        name: 'آقا بزرگمهر',
        role: 'سالمند آگاه',
        gender: 'male',
        kind: 'elder',
        portraitKey: 'elder',
        tileX: 19,
        tileY: 6,
        facing: 'down',
        dialogueId: 'elder_intro',
        altDialogueId: 'elder_after',
        altDialogueFlag: 'solved_elder_quiz',
      },
      {
        id: 'npc_merchant',
        name: 'آقا کریم',
        role: 'فروشنده محله',
        gender: 'male',
        kind: 'merchant',
        portraitKey: 'merchant',
        tileX: 24,
        tileY: 10,
        facing: 'down',
        dialogueId: 'merchant_intro',
      },
    ],
    infected: [
      { id: 'r1_i1', variant: 'normal', tileX: 15, tileY: 14, patrolRadius: 3 },
      { id: 'r1_i2', variant: 'normal', tileX: 21, tileY: 21, patrolRadius: 3 },
      { id: 'r1_i3', variant: 'normal', tileX: 33, tileY: 16, patrolRadius: 3 },
      { id: 'r1_i4', variant: 'fast', tileX: 31, tileY: 12, patrolRadius: 3 },
    ],
    interactables: [
      {
        id: 'res_well',
        kind: 'well',
        name: 'چاه آب محله',
        tileX: 13,
        tileY: 20,
        solid: true,
        openMessage: 'آب چاه هنوز زلال است. صندوق رمزدار کنار چاه را بررسی کنید.',
        spriteKey: 'well',
      },
      {
        id: 'res_well_chest',
        kind: 'chest',
        name: 'صندوق رمزدار چاه',
        tileX: 14,
        tileY: 20,
        solid: true,
        questionId: 'q_res_well_math',
        spriteKey: 'chest',
      },
      {
        id: 'res_science_crate',
        kind: 'crate',
        name: 'جعبه امدادی قدیمی',
        tileX: 6,
        tileY: 20,
        solid: true,
        questionId: 'q_res_crate_science',
        spriteKey: 'chest',
      },
      {
        id: 'res_coin_pickup1',
        kind: 'pickup',
        name: 'کیسه سکه',
        tileX: 2,
        tileY: 9,
        solid: false,
        rewardCoins: 15,
        spriteKey: 'coin_bag',
      },
      {
        id: 'res_coin_pickup2',
        kind: 'pickup',
        name: 'جیره غذایی',
        tileX: 34,
        tileY: 8,
        solid: false,
        rewardItemId: 'food_ration',
        rewardItemQty: 1,
        rewardCoins: 10,
        spriteKey: 'supply_box',
      },
      {
        id: 'res_coin_pickup3',
        kind: 'pickup',
        name: 'کیسه سکه پنهان',
        tileX: 25,
        tileY: 23,
        solid: false,
        rewardCoins: 20,
        spriteKey: 'coin_bag',
      },
      {
        id: 'res_house1_door',
        kind: 'house_door',
        name: 'در خانه آجری (استاد فرهادی)',
        tileX: 4,
        tileY: 7,
        solid: false,
        interiorId: 'house_homeowner',
        openMessage: 'وارد فضای داخلی خانه آجری می‌شوید.',
      },
      {
        id: 'res_house2_door',
        kind: 'house_door',
        name: 'در خانه آبی (خانواده رضایی)',
        tileX: 14,
        tileY: 7,
        solid: false,
        interiorId: 'house_blue_study',
        openMessage: 'وارد فضای داخلی خانه آبی می‌شوید.',
      },
      {
        id: 'res_house4_door',
        kind: 'house_door',
        name: 'در خانه بایگانی',
        tileX: 5,
        tileY: 19,
        solid: false,
        interiorId: 'house_cream_archive',
        openMessage: 'وارد فضای داخلی خانه بایگانی می‌شوید.',
      },
      {
        id: 'res_shop_door',
        kind: 'house_door',
        name: 'در انبار فروشگاه آقا کریم',
        tileX: 26,
        tileY: 10,
        solid: false,
        interiorId: 'house_shop_backroom',
        openMessage: 'وارد فضای داخلی فروشگاه می‌شوید.',
      },
      {
        id: 'res_sign_start',
        kind: 'sign',
        name: 'تابلو راهنمای محله',
        tileX: 7,
        tileY: 10,
        solid: true,
        openMessage: '← مرکز محله (سارا) | ↑ آقا بزرگمهر | → فروشگاه آقا کریم و دروازه منطقه صنعتی',
        spriteKey: 'sign',
      },
      {
        id: 'gate_res_to_ind',
        kind: 'gate',
        name: 'دروازه محدوده صنعتی',
        tileX: 36,
        tileY: 12,
        solid: true,
        requireItemId: 'neighborhood_key',
        targetRegionId: 'industrial',
        targetSpawn: { x: 2, y: 12 },
        lockedMessage: 'دروازه قفل است! ابتدا کلید دروازه را از آقا کریم (با تحویل چرخ‌دنده کنار چاه آب) دریافت کنید.',
        openMessage: 'دروازه محله با موفقیت باز شد!',
        spriteKey: 'gate_metal',
      },
    ],
  };
}

// =============================================================================
// REGION 2: INDUSTRIAL ZONE (محدوده صنعتی)
// =============================================================================
function createIndustrialRegion(): RegionData {
  const W = 38;
  const H = 26;
  const tiles = makeGrid(W, H, 9); // Gravel base

  // Concrete factory yards
  fillRect(tiles, 1, 2, 13, 22, 8);
  fillRect(tiles, 17, 2, 19, 22, 8);

  // Main cracked asphalt road with lane stripes
  fillRect(tiles, 1, 11, 36, 3, 6);
  for (let x = 2; x < 35; x += 3) {
    tiles[12][x] = 7;
  }

  // Secondary vertical asphalt lanes
  fillRect(tiles, 11, 4, 2, 18, 6);
  fillRect(tiles, 21, 5, 2, 17, 6);
  fillRect(tiles, 31, 6, 2, 10, 6);

  // Drainage canal splitting West & East industrial sectors
  fillRect(tiles, 15, 1, 2, 24, 5);
  // Two steel bridges!
  fillRect(tiles, 15, 11, 2, 3, 10);
  fillRect(tiles, 15, 19, 2, 3, 10);

  // Hazard floor markings around generator & exit gate
  fillRect(tiles, 17, 19, 4, 3, 11);
  fillRect(tiles, 34, 11, 2, 4, 11);

  buildPerimeter(tiles, 18);
  tiles[13][37] = 6;

  // Metal fence line at x=36 forcing player through gate at (36, 13)
  const fenceProps = [];
  for (let y = 1; y <= 24; y++) {
    if (y === 13) continue;
    fenceProps.push({
      id: `ind_east_fence_${y}`,
      spriteKey: 'fence_v_metal',
      tileX: 36,
      tileY: y,
      solid: true,
    });
  }

  return {
    id: 'industrial',
    index: 2,
    name: 'محدوده صنعتی',
    subtitle: 'کارخانه‌ها و تأسیسات برق · مسیر پرخطر',
    width: W,
    height: H,
    spawnTile: { x: 2, y: 12 },
    tiles,
    buildings: [
      {
        id: 'b_ind_guard',
        spriteKey: 'guard_booth',
        tileX: 5,
        tileY: 6,
        widthTiles: 3,
        heightTiles: 3,
        solidRect: { ox: 0, oy: 1, w: 3, h: 2 },
      },
      {
        id: 'b_ind_wh_west',
        spriteKey: 'warehouse_west',
        tileX: 2,
        tileY: 16,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
      },
      {
        id: 'b_ind_wh_north',
        spriteKey: 'warehouse_north',
        tileX: 18,
        tileY: 2,
        widthTiles: 6,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 6, h: 3 },
      },
      {
        id: 'b_ind_control',
        spriteKey: 'control_room',
        tileX: 28,
        tileY: 4,
        widthTiles: 5,
        heightTiles: 4,
        solidRect: { ox: 0, oy: 1, w: 5, h: 3 },
      },
      {
        id: 'b_ind_factory',
        spriteKey: 'factory_main',
        tileX: 24,
        tileY: 15,
        widthTiles: 7,
        heightTiles: 5,
        solidRect: { ox: 0, oy: 1, w: 7, h: 4 },
      },
    ],
    props: [
      ...fenceProps,
      // Shipping containers
      { id: 'cn1', spriteKey: 'container_rust', tileX: 2, tileY: 3, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 2 } },
      { id: 'cn2', spriteKey: 'container_blue', tileX: 9, tileY: 2, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 2 } },
      { id: 'cn3', spriteKey: 'container_yellow', tileX: 8, tileY: 17, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 2 } },
      { id: 'cn4', spriteKey: 'container_rust', tileX: 33, tileY: 18, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 2 } },
      // Storage tanks & pipes
      { id: 'tk1', spriteKey: 'storage_tank', tileX: 12, tileY: 21, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 2 } },
      { id: 'tk2', spriteKey: 'storage_tank', tileX: 24, tileY: 2, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 2 } },
      { id: 'pp1', spriteKey: 'pipe_row', tileX: 2, tileY: 22, widthTiles: 3, solid: true, solidFootprint: { ox: 0, oy: 0, w: 3, h: 1 } },
      { id: 'pp2', spriteKey: 'pipe_row', tileX: 24, tileY: 22, widthTiles: 3, solid: true, solidFootprint: { ox: 0, oy: 0, w: 3, h: 1 } },
      // Broken vehicles & oil drums
      { id: 'tr1', spriteKey: 'truck_broken', tileX: 4, tileY: 13, widthTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'tr2', spriteKey: 'truck_broken', tileX: 32, tileY: 9, widthTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'dr1', spriteKey: 'oil_drum', tileX: 13, tileY: 9, solid: true },
      { id: 'dr2', spriteKey: 'oil_drum', tileX: 22, tileY: 15, solid: true },
      { id: 'dr3', spriteKey: 'oil_drum', tileX: 33, tileY: 6, solid: true },
      { id: 'ln_i1', spriteKey: 'lamp_post', tileX: 14, tileY: 10, solid: false },
      { id: 'ln_i2', spriteKey: 'lamp_post', tileX: 17, tileY: 10, solid: false },
      { id: 'ln_i3', spriteKey: 'lamp_post', tileX: 30, tileY: 10, solid: false },
      { id: 'ln_i4', spriteKey: 'lamp_post', tileX: 17, tileY: 18, solid: false },
    ],
    npcs: [
      {
        id: 'npc_mechanic',
        name: 'فرهاد',
        role: 'مکانیک تأسیسات',
        gender: 'male',
        kind: 'mechanic',
        portraitKey: 'mechanic',
        tileX: 8,
        tileY: 10,
        facing: 'down',
        dialogueId: 'mechanic_intro',
        altDialogueId: 'mechanic_after',
        altDialogueFlag: 'met_mechanic',
      },
    ],
    infected: [
      { id: 'r2_i1', variant: 'normal', tileX: 12, tileY: 15, patrolRadius: 3 },
      { id: 'r2_i2', variant: 'fast', tileX: 13, tileY: 7, patrolRadius: 3 },
      { id: 'r2_i3', variant: 'normal', tileX: 22, tileY: 10, patrolRadius: 3 },
      { id: 'r2_i4', variant: 'normal', tileX: 22, tileY: 22, patrolRadius: 3 },
      { id: 'r2_i5', variant: 'tank', tileX: 27, tileY: 12, patrolRadius: 3 },
      { id: 'r2_i6', variant: 'fast', tileX: 32, tileY: 16, patrolRadius: 2 },
    ],
    interactables: [
      {
        id: 'ind_guard_chest',
        kind: 'crate',
        name: 'کمد اتاق نگهبانی',
        tileX: 6,
        tileY: 9,
        solid: true,
        questionId: 'q_ind_guard_math',
        spriteKey: 'chest',
      },
      {
        id: 'ind_fuse_crate',
        kind: 'crate',
        name: 'جعبه فیوزهای صنعتی',
        tileX: 18,
        tileY: 6,
        solid: true,
        questionId: 'q_ind_fuse_science',
        spriteKey: 'supply_box',
      },
      {
        id: 'ind_generator',
        kind: 'generator',
        name: 'ژنراتور اصلی کارخانه',
        tileX: 18,
        tileY: 20,
        solid: true,
        requireItemId: 'fuse_cell',
        lockedMessage: 'ژنراتور بدون فیوز روشن نمی‌شود! ابتدا فیوز صنعتی را از انبار شمالی بردارید.',
        openMessage: 'فیوز جایگذاری شد. حالا روی تابلو برق کنار ژنراتور کلید E بزنید تا مدار متصل شود.',
        spriteKey: 'generator_off',
      },
      {
        id: 'ind_electric_panel',
        kind: 'panel',
        name: 'تابلو برق اصلی',
        tileX: 19,
        tileY: 20,
        solid: true,
        requireItemId: 'fuse_cell',
        isElectricPuzzle: true,
        lockedMessage: 'برای راه‌اندازی مدار برق ابتدا به یک فیوز صنعتی سالم از انبار شمالی نیاز دارید.',
        spriteKey: 'electric_panel',
      },
      {
        id: 'ind_access_console',
        kind: 'terminal',
        name: 'کنسول امنیتی کارت دسترسی',
        tileX: 30,
        tileY: 8,
        solid: true,
        requireFlag: 'generator_powered',
        questionId: 'q_ind_card_general',
        lockedMessage: 'کنسول خاموش است! ابتدا ژنراتور جنوبی و تابلو برق را فعال کنید.',
        spriteKey: 'terminal',
      },
      {
        id: 'ind_pickup_1',
        kind: 'pickup',
        name: 'بسته درمانی',
        tileX: 3,
        tileY: 20,
        solid: false,
        rewardItemId: 'medkit',
        rewardItemQty: 1,
        rewardCoins: 15,
        spriteKey: 'supply_box',
      },
      {
        id: 'ind_pickup_2',
        kind: 'pickup',
        name: 'کیسه سکه صنعتی',
        tileX: 29,
        tileY: 22,
        solid: false,
        rewardCoins: 30,
        spriteKey: 'coin_bag',
      },
      {
        id: 'ind_sign',
        kind: 'sign',
        name: 'تابلو ایمنی محدوده صنعتی',
        tileX: 3,
        tileY: 10,
        solid: true,
        openMessage: '← اتاق نگهبانی (فرهاد) | ↗ انبار شمالی (فیوز) | ↘ پل جنوبی و ژنراتور | → دروازه مرکز درمانی',
        spriteKey: 'sign',
      },
      {
        id: 'gate_ind_to_med',
        kind: 'gate',
        name: 'دروازه الکترونیکی مرکز درمانی',
        tileX: 36,
        tileY: 13,
        solid: true,
        requireItemId: 'access_card',
        targetRegionId: 'medical',
        targetSpawn: { x: 2, y: 20 },
        lockedMessage: 'دروازه امنیتی بسته است! کارت دسترسی الکترونیکی را از اتاق کنترل شرق تهیه کنید.',
        openMessage: 'کارت دسترسی تأیید شد. ورود به مرکز درمانی...',
        spriteKey: 'gate_electronic',
      },
    ],
  };
}

// =============================================================================
// REGION 3: MEDICAL CENTER (مرکز درمانی)
// =============================================================================
function createMedicalRegion(): RegionData {
  const W = 38;
  const H = 26;
  const tiles = makeGrid(W, H, 12); // Courtyard paving

  // Manicured hospital front lawns
  fillRect(tiles, 1, 18, 7, 7, 0);
  fillRect(tiles, 30, 18, 7, 7, 0);
  fillRect(tiles, 1, 2, 7, 15, 0);
  fillRect(tiles, 33, 2, 4, 15, 0);
  // Courtyard flower accent
  tiles[20][4] = 1; tiles[22][3] = 1; tiles[21][33] = 1; tiles[23][34] = 1;
  // Walkable path from spawn (2,20) to main entrance (18,17)
  fillRect(tiles, 2, 19, 18, 3, 12);

  // Main Hospital Structure (x=8..32, y=2..17)
  // Floors
  fillRect(tiles, 14, 10, 9, 8, 13); // Reception & Main Lobby
  fillRect(tiles, 9, 10, 5, 7, 17);  // Doctor's Office (West lower)
  fillRect(tiles, 23, 10, 9, 7, 14); // Treatment Wing (East lower)
  fillRect(tiles, 23, 3, 9, 7, 16);  // Pharmacy Storage (East upper)
  fillRect(tiles, 9, 3, 14, 7, 15);  // Central Research Lab (North West)

  // Exterior hospital walls (19)
  for (let x = 8; x <= 32; x++) {
    tiles[2][x] = 19;
    tiles[17][x] = 19;
  }
  for (let y = 2; y <= 17; y++) {
    tiles[y][8] = 19;
    tiles[y][32] = 19;
  }

  // Interior partition walls (20)
  for (let x = 9; x <= 31; x++) {
    tiles[9][x] = 20;
  }
  for (let y = 3; y <= 16; y++) {
    tiles[y][22] = 20;
  }
  for (let y = 10; y <= 16; y++) {
    tiles[y][14] = 20;
  }

  // Doorways (carved cleanly)
  tiles[17][18] = 13; // Main Entrance
  tiles[17][17] = 13;
  tiles[14][14] = 17; // To Doctor's Office
  tiles[14][22] = 14; // To Treatment Wing
  tiles[9][18] = 15;  // To Research Lab
  tiles[9][26] = 16;  // To Pharmacy

  buildPerimeter(tiles, 18);

  return {
    id: 'medical',
    index: 3,
    name: 'مرکز درمانی',
    subtitle: 'آزمایشگاه و کشف حقیقت نهایی',
    width: W,
    height: H,
    spawnTile: { x: 2, y: 20 },
    tiles,
    buildings: [],
    props: [
      // Exterior ambulances & trees
      { id: 'amb1', spriteKey: 'ambulance', tileX: 11, tileY: 20, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'amb2', spriteKey: 'ambulance', tileX: 24, tileY: 20, widthTiles: 2, heightTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'mt1', spriteKey: 'tree_cypress', tileX: 4, tileY: 4, solid: true },
      { id: 'mt2', spriteKey: 'tree_oak', tileX: 3, tileY: 10, solid: true },
      { id: 'mt3', spriteKey: 'tree_cypress', tileX: 5, tileY: 14, solid: true },
      { id: 'mt4', spriteKey: 'tree_oak', tileX: 34, tileY: 6, solid: true },
      { id: 'mt5', spriteKey: 'tree_cypress', tileX: 35, tileY: 13, solid: true },
      { id: 'mt6', spriteKey: 'tree_oak', tileX: 33, tileY: 21, solid: true },
      { id: 'mp1', spriteKey: 'planter', tileX: 16, tileY: 18, solid: true },
      { id: 'mp2', spriteKey: 'planter', tileX: 20, tileY: 18, solid: true },

      // Reception desk & seating
      { id: 'rd1', spriteKey: 'med_desk', tileX: 16, tileY: 13, widthTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'rd2', spriteKey: 'bench', tileX: 20, tileY: 15, solid: true },

      // Treatment room beds & curtains
      { id: 'bd1', spriteKey: 'med_bed', tileX: 25, tileY: 11, solid: true },
      { id: 'bd2', spriteKey: 'med_bed', tileX: 29, tileY: 11, solid: true },
      { id: 'bd3', spriteKey: 'med_bed', tileX: 25, tileY: 15, solid: true },

      // Doctor's office desk & bookshelf
      { id: 'dd1', spriteKey: 'med_desk', tileX: 10, tileY: 11, solid: true },
      { id: 'ds1', spriteKey: 'med_shelf', tileX: 9, tileY: 15, solid: true },

      // Pharmacy shelves
      { id: 'ps1', spriteKey: 'med_shelf', tileX: 24, tileY: 4, solid: true },
      { id: 'ps2', spriteKey: 'med_shelf', tileX: 28, tileY: 4, solid: true },
      { id: 'ps3', spriteKey: 'med_shelf', tileX: 30, tileY: 6, solid: true },

      // Research Lab equipment
      { id: 'lb1', spriteKey: 'lab_bench', tileX: 10, tileY: 3, widthTiles: 2, solid: true, solidFootprint: { ox: 0, oy: 0, w: 2, h: 1 } },
      { id: 'lb2', spriteKey: 'lab_pod', tileX: 15, tileY: 3, solid: true },
      { id: 'lb3', spriteKey: 'lab_bench', tileX: 20, tileY: 5, solid: true },
      { id: 'lb4', spriteKey: 'lab_pod', tileX: 10, tileY: 7, solid: true },
    ],
    npcs: [
      {
        id: 'npc_doctor',
        name: 'دکتر راد',
        role: 'پزشک بازمانده',
        gender: 'male',
        kind: 'doctor',
        portraitKey: 'doctor',
        tileX: 18,
        tileY: 15,
        facing: 'down',
        dialogueId: 'doctor_intro',
        altDialogueId: 'doctor_after',
        altDialogueFlag: 'met_doctor',
      },
      {
        id: 'npc_staff',
        name: 'خانم نادری',
        role: 'تکنسین آزمایشگاه',
        gender: 'female',
        kind: 'staff',
        portraitKey: 'staff',
        tileX: 29,
        tileY: 8,
        facing: 'left',
        dialogueId: 'staff_intro',
        altDialogueId: 'staff_after',
        altDialogueFlag: 'met_staff',
      },
    ],
    infected: [
      { id: 'r3_i1', variant: 'normal', tileX: 9, tileY: 22, patrolRadius: 3 },
      { id: 'r3_i2', variant: 'normal', tileX: 27, tileY: 22, patrolRadius: 3 },
      { id: 'r3_i3', variant: 'fast', tileX: 27, tileY: 13, patrolRadius: 2 },
      { id: 'r3_i4', variant: 'tank', tileX: 26, tileY: 6, patrolRadius: 2 },
      { id: 'r3_i5', variant: 'special', tileX: 13, tileY: 7, patrolRadius: 2 },
      { id: 'r3_i6', variant: 'special', tileX: 17, tileY: 5, patrolRadius: 2 },
    ],
    interactables: [
      {
        id: 'med_key_cabinet',
        kind: 'cabinet',
        name: 'کمد رمزدار پذیرش',
        tileX: 12,
        tileY: 12,
        solid: true,
        questionId: 'q_med_reception_logic',
        spriteKey: 'cabinet',
      },
      {
        id: 'med_door_pharmacy',
        kind: 'door',
        name: 'در الکترونیکی انبار دارو',
        tileX: 26,
        tileY: 9,
        solid: true,
        requireItemId: 'pharmacy_key',
        lockedMessage: 'در قفل است! کلید بخش داروخانه و آزمایشگاه را از کمد رمزدار پذیرش بگیرید.',
        openMessage: 'در انبار دارو باز شد.',
        spriteKey: 'door_electronic',
      },
      {
        id: 'med_door_lab',
        kind: 'door',
        name: 'در امنیتی آزمایشگاه مرکزی',
        tileX: 18,
        tileY: 9,
        solid: true,
        requireItemId: 'pharmacy_key',
        lockedMessage: 'در آزمایشگاه قفل است! ابتدا کلید بخش داخلی را از پذیرش پیدا کنید.',
        openMessage: 'دسترسی به آزمایشگاه مرکزی باز شد.',
        spriteKey: 'door_electronic',
      },
      {
        id: 'med_dossier_1',
        kind: 'dossier',
        name: 'پرونده شماره ۱: علائم اولیه',
        tileX: 10,
        tileY: 14,
        solid: true,
        rewardItemId: 'virus_dossier_1',
        rewardItemQty: 1,
        rewardCoins: 25,
        flagOnInteract: 'got_dossier_1',
        openMessage: 'پرونده ۱ پیدا شد: «مبتلایان دچار کاهش کنترل رفتار می‌شوند اما حافظه محیطی ساده‌ای دارند. منشأ دقیق هنوز نامعلوم است.»',
        spriteKey: 'dossier',
      },
      {
        id: 'med_dossier_2',
        kind: 'dossier',
        name: 'پرونده شماره ۲: نمونه محیطی',
        tileX: 28,
        tileY: 14,
        solid: true,
        rewardItemId: 'virus_dossier_2',
        rewardItemQty: 1,
        rewardCoins: 25,
        flagOnInteract: 'got_dossier_2',
        openMessage: 'پرونده ۲ پیدا شد: «ذرات اولیه دو هفته پیش نزدیک تأسیسات قدیمی شمال شهر ثبت شده‌اند. ادامه گزارش در آزمایشگاه مرکزی است.»',
        spriteKey: 'dossier',
      },
      {
        id: 'med_lab_analyzer',
        kind: 'terminal',
        name: 'دستگاه تحلیل نمونه',
        tileX: 11,
        tileY: 5,
        solid: true,
        questionId: 'q_med_lab_science',
        spriteKey: 'terminal',
      },
      {
        id: 'med_final_terminal',
        kind: 'terminal',
        name: 'ترمینال مرکزی آزمایشگاه',
        tileX: 19,
        tileY: 4,
        solid: true,
        requireFlag: 'solved_med_lab_quiz',
        isFinalTerminal: true,
        questionId: 'q_med_final_general',
        lockedMessage: 'ابتدا باید نمونه را در دستگاه تحلیل آزمایشگاه (سمت چپ) بررسی کنید.',
        spriteKey: 'terminal_final',
      },
      {
        id: 'med_pickup_1',
        kind: 'pickup',
        name: 'بسته درمانی',
        tileX: 31,
        tileY: 15,
        solid: false,
        rewardItemId: 'medkit',
        rewardItemQty: 1,
        rewardCoins: 20,
        spriteKey: 'supply_box',
      },
    ],
  };
}

export const REGIONS: Record<string, RegionData> = {
  residential: createResidentialRegion(),
  industrial: createIndustrialRegion(),
  medical: createMedicalRegion(),
};
