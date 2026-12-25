import { BuildingDef, PropDef, RegionData } from '../data/types';

/** Tiles that cannot be walked on by player or infected */
export const IMPASSABLE_TILES = new Set<number>([5, 18, 19, 20]);

export function buildWalkabilityGrid(
  region: RegionData,
  unlockedInteractableIds: Set<string>,
  hiddenFlags: Record<string, boolean>,
): boolean[][] {
  const grid: boolean[][] = [];
  for (let y = 0; y < region.height; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < region.width; x++) {
      const code = region.tiles[y]?.[x] ?? 18;
      row.push(!IMPASSABLE_TILES.has(code));
    }
    grid.push(row);
  }

  // Mark buildings solid footprints
  region.buildings.forEach((b: BuildingDef) => {
    const ox = b.solidRect?.ox ?? 0;
    const oy = b.solidRect?.oy ?? 1;
    const w = b.solidRect?.w ?? b.widthTiles;
    const h = b.solidRect?.h ?? Math.max(1, b.heightTiles - 1);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const gx = b.tileX + ox + dx;
        const gy = b.tileY + oy + dy;
        if (grid[gy]?.[gx] !== undefined) grid[gy][gx] = false;
      }
    }
  });

  // Mark solid props
  region.props.forEach((p: PropDef) => {
    if (!p.solid) return;
    const ox = p.solidFootprint?.ox ?? 0;
    const oy = p.solidFootprint?.oy ?? 0;
    const w = p.solidFootprint?.w ?? 1;
    const h = p.solidFootprint?.h ?? 1;
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        const gx = p.tileX + ox + dx;
        const gy = p.tileY + oy + dy;
        if (grid[gy]?.[gx] !== undefined) grid[gy][gx] = false;
      }
    }
  });

  // Mark solid interactables (unlocked gates become walkable)
  region.interactables.forEach((it) => {
    if (it.hiddenUntilFlag && !hiddenFlags[it.hiddenUntilFlag]) return;
    if (!it.solid) return;
    if (unlockedInteractableIds.has(it.id)) return;
    if (grid[it.tileY]?.[it.tileX] !== undefined) {
      grid[it.tileY][it.tileX] = false;
    }
  });

  // NPC tiles are solid so player interacts face-to-face instead of overlapping
  region.npcs.forEach((npc) => {
    if (grid[npc.tileY]?.[npc.tileX] !== undefined) {
      grid[npc.tileY][npc.tileX] = false;
    }
  });

  return grid;
}

export function isTileWalkable(grid: boolean[][], x: number, y: number): boolean {
  if (y < 0 || y >= grid.length) return false;
  if (x < 0 || x >= (grid[0]?.length ?? 0)) return false;
  return grid[y][x];
}
