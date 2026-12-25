/**
 * Logical backup marker created before upgrading Defense of Knowledge World
 * from 2D Phaser Top-Down to true 3D First-Person Three.js architecture.
 *
 * Preserved legacy story & data modules:
 * - src/game/data/items.ts
 * - src/game/data/quests.ts
 * - src/game/data/dialogues.ts
 * - src/game/data/questions.ts
 * - src/game/data/regions.ts (kept as reference layout for 3D conversion)
 *
 * Critical bug fixes included in v2.0 3D overhaul:
 * 1. Centralized one-time HelperSupportManager preventing repeated heals from Dr. Rad & NPCs.
 * 2. Independent RetryManager with configurable retries (default 3) & checkpoint restoration.
 * 3. Sara fully corrected to female identity across 3D model, portrait, roles & dialogues.
 * 4. Independent large 3D house interiors with multi-room exploration & linked puzzles.
 */
export const BACKUP_META = {
  previousVersion: '1.0-phaser-2d',
  upgradedVersion: '2.0-threejs-fps',
  timestamp: '2026-12-19',
};
