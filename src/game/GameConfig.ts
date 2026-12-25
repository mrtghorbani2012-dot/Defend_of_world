import { RegionId } from './data/types';

export const GAME_CONFIG = {
  INTERNAL_WIDTH: 640,
  INTERNAL_HEIGHT: 360,
  TILE_SIZE: 32,
  /** World meters per 2D logical tile unit in the 3D First-Person engine */
  WORLD_CELL_METERS: 2.2,
  SUBSTEPS_PER_TILE: 4,
  BASE_STEP_DURATION_MS: 168,
  UPGRADED_STEP_DURATION_MS: 124,
  PLAYER_MAX_HP: 6,
  DEFAULT_MAX_RETRIES: 3,
  INVULN_DURATION_MS: 1350,
  SHIELD_DURATION_MS: 12000,
  DECOY_DURATION_MS: 7000,
  DECOY_RADIUS_TILES: 6,
  DECOY_COOLDOWN_MS: 8000,
  SAVE_KEY: 'defa_jahan_danesh_save_v2_3d',
  SETTINGS_KEY: 'defa_jahan_danesh_settings_v2_3d',
};

export const PORTRAIT_ASSETS = {
  titleKeyArt: '/src/assets/images/title_3d_keyart_1797713540670.jpg',
  player: '/src/assets/images/player_portrait_1797711672834.jpg',
  infected: '/src/assets/images/infected_portrait_1797711672016.jpg',
  doctor: '/src/assets/images/npc_doctor_portrait_1797711673883.jpg',
  merchant: '/src/assets/images/npc_merchant_portrait_1797711673098.jpg',
  elder: '/src/assets/images/npc_elder_portrait_1797711674783.jpg',
  // Authentic dedicated portraits fixing Sara's gender identity & upgrading Farhad/Naderi!
  mechanic: '/src/assets/images/farhad_mechanic_portrait_1797713539815.jpg',
  survivor: '/src/assets/images/sara_female_portrait_1797713541843.jpg',
  staff: '/src/assets/images/naderi_female_portrait_1797713541937.jpg',
};

export const REGION_ORDER: RegionId[] = ['residential', 'industrial', 'medical'];

export const REGION_NAMES: Record<RegionId, { title: string; subtitle: string; index: number }> = {
  residential: {
    title: 'منطقه اول: محله مسکونی',
    subtitle: 'کوچه‌های سنگ‌فرش و خانه‌های قابل ورود · شروع ماجرا',
    index: 1,
  },
  industrial: {
    title: 'منطقه دوم: محدوده صنعتی',
    subtitle: 'کارخانه‌ها، انبارها و تأسیسات برق · مسیر پرخطر',
    index: 2,
  },
  medical: {
    title: 'منطقه سوم: مرکز درمانی',
    subtitle: 'بخش‌های درمانی، پرونده‌ها و آزمایشگاه مرکزی',
    index: 3,
  },
};
