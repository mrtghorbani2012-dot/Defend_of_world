import { isTileWalkable } from './collision';

interface Node {
  x: number;
  y: number;
  g: number;
  f: number;
  parent: Node | null;
}

/**
 * Cardinal-only A* pathfinder on tile grid so infected navigate around walls,
 * buildings, tanks, and fences without diagonal clipping or getting stuck.
 */
export function findNextStepAStar(
  grid: boolean[][],
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  maxNodes = 160,
): { x: number; y: number } | null {
  if (startX === goalX && startY === goalY) return null;

  const open: Node[] = [
    {
      x: startX,
      y: startY,
      g: 0,
      f: Math.abs(goalX - startX) + Math.abs(goalY - startY),
      parent: null,
    },
  ];
  const closed = new Set<string>();
  const key = (x: number, y: number) => `${x},${y}`;

  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
  ];

  let explored = 0;
  let bestNode: Node = open[0];
  let bestDist = Math.abs(goalX - startX) + Math.abs(goalY - startY);

  while (open.length > 0 && explored < maxNodes) {
    explored++;
    open.sort((a, b) => a.f - b.f);
    const current = open.shift()!;
    const ck = key(current.x, current.y);
    if (closed.has(ck)) continue;
    closed.add(ck);

    const distToGoal = Math.abs(goalX - current.x) + Math.abs(goalY - current.y);
    if (distToGoal < bestDist) {
      bestDist = distToGoal;
      bestNode = current;
    }

    if (current.x === goalX && current.y === goalY) {
      bestNode = current;
      break;
    }

    for (const d of dirs) {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      const nk = key(nx, ny);
      if (closed.has(nk)) continue;
      // Allow reaching the goal tile itself even if occupied by player
      const walkable = (nx === goalX && ny === goalY) || isTileWalkable(grid, nx, ny);
      if (!walkable) continue;

      const g = current.g + 1;
      const h = Math.abs(goalX - nx) + Math.abs(goalY - ny);
      const existing = open.find((n) => n.x === nx && n.y === ny);
      if (!existing || g < existing.g) {
        if (existing) {
          existing.g = g;
          existing.f = g + h;
          existing.parent = current;
        } else {
          open.push({ x: nx, y: ny, g, f: g + h, parent: current });
        }
      }
    }
  }

  if (!bestNode.parent) return null;
  let step: Node = bestNode;
  while (step.parent && !(step.parent.x === startX && step.parent.y === startY)) {
    step = step.parent;
  }
  return { x: step.x, y: step.y };
}
