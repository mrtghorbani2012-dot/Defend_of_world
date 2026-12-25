import { Direction } from '../data/types';
import { GAME_CONFIG } from '../GameConfig';

export const DIR_VECTORS: Record<Direction, { dx: number; dy: number }> = {
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
  up: { dx: 0, dy: -1 },
};

export function tileToWorldX(tileX: number): number {
  return Math.round(tileX * GAME_CONFIG.TILE_SIZE + GAME_CONFIG.TILE_SIZE / 2);
}

export function tileToWorldY(tileY: number): number {
  return Math.round(tileY * GAME_CONFIG.TILE_SIZE + GAME_CONFIG.TILE_SIZE);
}

export function tileCenterWorld(tileX: number, tileY: number): { x: number; y: number } {
  return {
    x: Math.round(tileX * GAME_CONFIG.TILE_SIZE + GAME_CONFIG.TILE_SIZE / 2),
    y: Math.round(tileY * GAME_CONFIG.TILE_SIZE + GAME_CONFIG.TILE_SIZE / 2),
  };
}

export function manhattanDist(ax: number, ay: number, bx: number, by: number): number {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

export function directionBetween(ax: number, ay: number, bx: number, by: number): Direction {
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}
