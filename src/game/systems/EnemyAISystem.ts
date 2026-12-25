import { AIState, InfectedVariant } from '../data/types';
import { directionBetween, manhattanDist } from '../utils/grid';
import { findNextStepAStar } from '../utils/pathfinding';
import { isTileWalkable } from '../utils/collision';

export interface InfectedAIProfile {
  stepDurationMs: number;
  detectRange: number;
  loseRange: number;
  wanderChance: number;
  pauseMs: number;
  damage: number;
}

export const INFECTED_PROFILES: Record<InfectedVariant, InfectedAIProfile> = {
  normal: {
    stepDurationMs: 440,
    detectRange: 5,
    loseRange: 8,
    wanderChance: 0.45,
    pauseMs: 850,
    damage: 1,
  },
  fast: {
    stepDurationMs: 310,
    detectRange: 6,
    loseRange: 9,
    wanderChance: 0.65,
    pauseMs: 480,
    damage: 1,
  },
  tank: {
    stepDurationMs: 560,
    detectRange: 5,
    loseRange: 7,
    wanderChance: 0.35,
    pauseMs: 1100,
    damage: 2,
  },
  special: {
    stepDurationMs: 340,
    detectRange: 7,
    loseRange: 10,
    wanderChance: 0.6,
    pauseMs: 520,
    damage: 1,
  },
};

export interface InfectedBrain {
  state: AIState;
  homeX: number;
  homeY: number;
  patrolRadius: number;
  lastSeenX: number;
  lastSeenY: number;
  thinkCooldownMs: number;
  searchTimerMs: number;
}

export function createInfectedBrain(homeX: number, homeY: number, patrolRadius: number): InfectedBrain {
  return {
    state: 'IDLE',
    homeX,
    homeY,
    patrolRadius,
    lastSeenX: homeX,
    lastSeenY: homeY,
    thinkCooldownMs: Math.floor(Math.random() * 500),
    searchTimerMs: 0,
  };
}

/**
 * Decides the next grid tile step using a 6-state AI machine
 * (IDLE, WANDER, DETECT, CHASE, SEARCH, RETURN) with cardinal A* pathfinding.
 */
export function decideNextInfectedMove(
  brain: InfectedBrain,
  profile: InfectedAIProfile,
  curX: number,
  curY: number,
  playerX: number,
  playerY: number,
  grid: boolean[][],
  decoyTarget: { x: number; y: number } | null,
  dtMs: number,
  occupiedKeys: Set<string>,
): { nextX: number; nextY: number; stateChanged: boolean } | null {
  brain.thinkCooldownMs -= dtMs;
  const distToPlayer = manhattanDist(curX, curY, playerX, playerY);
  const distToHome = manhattanDist(curX, curY, brain.homeX, brain.homeY);
  const prevState = brain.state;

  // Priority 1: Fictional Decoy chime draws infected toward it safely
  if (decoyTarget && manhattanDist(curX, curY, decoyTarget.x, decoyTarget.y) <= 7) {
    brain.state = 'SEARCH';
    brain.lastSeenX = decoyTarget.x;
    brain.lastSeenY = decoyTarget.y;
    brain.searchTimerMs = 2600;
  } else {
    // Player detection
    if (distToPlayer <= profile.detectRange) {
      if (brain.state === 'IDLE' || brain.state === 'WANDER' || brain.state === 'RETURN') {
        brain.state = 'DETECT';
      } else {
        brain.state = 'CHASE';
      }
      brain.lastSeenX = playerX;
      brain.lastSeenY = playerY;
    } else if (brain.state === 'CHASE' || brain.state === 'DETECT') {
      if (distToPlayer > profile.loseRange) {
        brain.state = 'SEARCH';
        brain.searchTimerMs = 2400;
      }
    }
  }

  if (brain.thinkCooldownMs > 0) {
    return null;
  }

  let nextTile: { x: number; y: number } | null = null;

  switch (brain.state) {
    case 'IDLE': {
      brain.thinkCooldownMs = profile.pauseMs;
      if (Math.random() < profile.wanderChance) {
        brain.state = 'WANDER';
      }
      break;
    }
    case 'WANDER': {
      const dirs = [
        { dx: 0, dy: -1 },
        { dx: 0, dy: 1 },
        { dx: -1, dy: 0 },
        { dx: 1, dy: 0 },
      ].sort(() => Math.random() - 0.5);

      for (const d of dirs) {
        const tx = curX + d.dx;
        const ty = curY + d.dy;
        if (
          manhattanDist(tx, ty, brain.homeX, brain.homeY) <= brain.patrolRadius &&
          isTileWalkable(grid, tx, ty) &&
          !occupiedKeys.has(`${tx},${ty}`)
        ) {
          nextTile = { x: tx, y: ty };
          break;
        }
      }
      brain.thinkCooldownMs = profile.pauseMs * 0.7;
      if (Math.random() < 0.35) brain.state = 'IDLE';
      break;
    }
    case 'DETECT': {
      // Brief visible alert pause before chasing
      brain.thinkCooldownMs = 300;
      brain.state = 'CHASE';
      break;
    }
    case 'CHASE': {
      nextTile = findNextStepAStar(grid, curX, curY, playerX, playerY, 130);
      brain.thinkCooldownMs = 90;
      break;
    }
    case 'SEARCH': {
      if (curX === brain.lastSeenX && curY === brain.lastSeenY) {
        brain.searchTimerMs -= 380;
        brain.thinkCooldownMs = 380;
        if (brain.searchTimerMs <= 0) {
          brain.state = 'RETURN';
        }
      } else {
        nextTile = findNextStepAStar(grid, curX, curY, brain.lastSeenX, brain.lastSeenY, 120);
        if (!nextTile) {
          brain.state = 'RETURN';
        }
        brain.thinkCooldownMs = 150;
      }
      break;
    }
    case 'RETURN': {
      if (distToHome <= 1) {
        brain.state = 'IDLE';
        brain.thinkCooldownMs = profile.pauseMs;
      } else {
        nextTile = findNextStepAStar(grid, curX, curY, brain.homeX, brain.homeY, 130);
        if (!nextTile) brain.state = 'IDLE';
        brain.thinkCooldownMs = 180;
      }
      break;
    }
  }

  if (nextTile && occupiedKeys.has(`${nextTile.x},${nextTile.y}`)) {
    return null;
  }

  if (nextTile) {
    // Keep heading consistent
    void directionBetween(curX, curY, nextTile.x, nextTile.y);
    return { nextX: nextTile.x, nextY: nextTile.y, stateChanged: prevState !== brain.state };
  }

  return null;
}
