import { RegionData } from './data/types';
import { buildWalkabilityGrid, isTileWalkable } from './utils/collision';

export class CollisionManager {
  private region: RegionData;
  private walkGrid: boolean[][] = [];
  private unlockedIds = new Set<string>();
  private flags: Record<string, boolean> = {};

  constructor(region: RegionData, unlockedIds: Set<string>, flags: Record<string, boolean>) {
    this.region = region;
    this.unlockedIds = unlockedIds;
    this.flags = flags;
    this.rebuild();
  }

  public updateState(unlockedIds: Set<string>, flags: Record<string, boolean>) {
    this.unlockedIds = unlockedIds;
    this.flags = flags;
    this.rebuild();
  }

  public rebuild() {
    this.walkGrid = buildWalkabilityGrid(this.region, this.unlockedIds, this.flags);
  }

  public getGrid(): boolean[][] {
    return this.walkGrid;
  }

  public canWalk(tileX: number, tileY: number): boolean {
    return isTileWalkable(this.walkGrid, tileX, tileY);
  }

  public getSurfaceType(tileX: number, tileY: number): 'soft' | 'stone' | 'metal' {
    const t = this.region.tiles[tileY]?.[tileX] ?? 0;
    if (t === 10 || t === 11) return 'metal';
    if (t === 3 || t === 6 || t === 7 || t === 8 || t === 12 || t === 13 || t === 14 || t === 15 || t === 16) {
      return 'stone';
    }
    return 'soft';
  }
}
