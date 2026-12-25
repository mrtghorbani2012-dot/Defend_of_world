export interface InteriorWall {
  x: number;
  z: number;
  w: number;
  d: number;
  h?: number;
  color?: 'plaster' | 'brick' | 'wood' | 'tile';
}

export interface InteriorDoor {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  rotationY?: number;
  lockedByFlag?: string;
  puzzleId?: string;
  label: string;
}

export interface InteriorProp {
  kind:
    | 'sofa'
    | 'table'
    | 'desk'
    | 'bookshelf'
    | 'bed'
    | 'kitchen_counter'
    | 'wardrobe'
    | 'rug'
    | 'lamp'
    | 'plant'
    | 'chair'
    | 'crate'
    | 'safe'
    | 'radio'
    | 'bathtub';
  x: number;
  z: number;
  rotY?: number;
  solid: boolean;
  w?: number;
  d?: number;
}

export interface InteriorInteractable {
  id: string;
  kind: 'note' | 'puzzle' | 'exit' | 'pickup' | 'radio_clue' | 'door';
  name: string;
  x: number;
  z: number;
  y?: number;
  title?: string;
  body?: string;
  puzzleId?: string;
  rewardCoins?: number;
  rewardItemId?: string;
  rewardItemQty?: number;
  requireFlag?: string;
  flagOnInteract?: string;
}

export interface InteriorDef {
  id: string;
  name: string;
  subtitle: string;
  width: number;  // meters (significantly larger than exterior house facade!)
  depth: number;  // meters
  height: number; // ceiling height meters
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  floorTheme: 'wood' | 'tile' | 'warm_wood' | 'shop';
  wallColor: number;
  ambientColor: number;
  walls: InteriorWall[];
  doors: InteriorDoor[];
  props: InteriorProp[];
  interactables: InteriorInteractable[];
  lights: Array<{ x: number; y: number; z: number; color: number; intensity: number }>;
  rooms: Array<{ label: string; x: number; z: number; w: number; d: number }>;
}

export const INTERIORS: Record<string, InteriorDef> = {
  // 1. Brick Terracotta House (خانه استاد فرهادی) — Spacious 18m × 16m multi-room interior
  house_homeowner: {
    id: 'house_homeowner',
    name: 'فضای داخلی خانه آجری (استاد فرهادی)',
    subtitle: 'پذیرایی · آشپزخانه · اتاق مطالعه · اتاق خواب قفل‌شده',
    width: 18,
    depth: 16,
    height: 3.4,
    spawnX: 0,
    spawnZ: 6.2,
    spawnYaw: 0,
    floorTheme: 'wood',
    wallColor: 0xdccfb9,
    ambientColor: 0xffe4bc,
    rooms: [
      { label: 'پذیرایی', x: -3.5, z: 2.5, w: 9, d: 8 },
      { label: 'آشپزخانه', x: 5.5, z: 3, w: 6, d: 8 },
      { label: 'اتاق مطالعه', x: -4.5, z: -4.5, w: 8, d: 6 },
      { label: 'اتاق خواب قفل‌شده', x: 4.5, z: -4.5, w: 8, d: 6 },
    ],
    walls: [
      // Divider between living room & kitchen (doorway gap at z=2..4)
      { x: 2, z: -0.5, w: 0.3, d: 4.5 },
      { x: 2, z: 6.2, w: 0.3, d: 3.4 },
      // Horizontal divider separating north rooms (study & locked bedroom)
      { x: -6.8, z: -1.5, w: 4.2, d: 0.3 }, // West doorway gap x=-4.7..-2.7
      { x: 0.5, z: -1.5, w: 6.2, d: 0.3 },   // East bedroom doorway gap x=3.6..5.6
      { x: 7.5, z: -1.5, w: 2.8, d: 0.3 },
      // Vertical divider between study & bedroom
      { x: 1.5, z: -4.8, w: 0.3, d: 6.4 },
    ],
    doors: [
      {
        id: 'int_door_bedroom',
        x: 4.6,
        z: -1.5,
        w: 2.0,
        d: 0.25,
        lockedByFlag: 'unlocked_homeowner_bedroom',
        puzzleId: 'puzzle_homeowner_keypad',
        label: 'در اتاق خواب قفل‌شده (رمز سه‌رقمی)',
      },
    ],
    props: [
      // Living Room
      { kind: 'rug', x: -3.2, z: 2.6, solid: false },
      { kind: 'sofa', x: -5.4, z: 2.6, rotY: Math.PI / 2, solid: true, w: 2.4, d: 1.0 },
      { kind: 'table', x: -3.2, z: 2.6, solid: true, w: 1.6, d: 1.0 },
      { kind: 'lamp', x: -6.2, z: 5.5, solid: true, w: 0.6, d: 0.6 },
      { kind: 'plant', x: -7.5, z: 6.2, solid: true, w: 0.7, d: 0.7 },
      // Kitchen
      { kind: 'kitchen_counter', x: 7.2, z: 3.5, rotY: -Math.PI / 2, solid: true, w: 3.4, d: 0.9 },
      { kind: 'table', x: 4.8, z: 3.2, solid: true, w: 1.5, d: 1.1 },
      { kind: 'chair', x: 4.8, z: 4.3, solid: true, w: 0.6, d: 0.6 },
      { kind: 'plant', x: 7.5, z: 0.6, solid: true, w: 0.7, d: 0.7 },
      { kind: 'plant', x: 7.5, z: 6.0, solid: true, w: 0.7, d: 0.7 },
      // Study
      { kind: 'desk', x: -5.2, z: -5.8, solid: true, w: 2.0, d: 1.0 },
      { kind: 'bookshelf', x: -7.8, z: -4.2, rotY: Math.PI / 2, solid: true, w: 2.8, d: 0.6 },
      { kind: 'chair', x: -5.2, z: -4.6, solid: true, w: 0.6, d: 0.6 },
      // Locked Bedroom
      { kind: 'bed', x: 6.2, z: -5.6, solid: true, w: 2.2, d: 2.8 },
      { kind: 'wardrobe', x: 2.8, z: -6.8, solid: true, w: 1.8, d: 0.8 },
      { kind: 'safe', x: 7.2, z: -2.8, solid: true, w: 0.9, d: 0.8 },
    ],
    interactables: [
      {
        id: 'exit_homeowner',
        kind: 'exit',
        name: 'خروج به محله مسکونی',
        x: 0,
        z: 7.4,
      },
      {
        id: 'note_homeowner_living',
        kind: 'note',
        name: 'یادداشت صاحب‌خانه روی میز پذیرایی',
        x: -3.2,
        z: 2.6,
        title: 'یادداشت استاد فرهادی',
        body: '«در اتاق خواب را با رمز سه‌رقمی قفل کردم. رقم اول تعداد گلدان‌های کنار دیوار آشپزخانه است (۲). بقیه رمز را در آشپزخانه و اتاق مطالعه گذاشته‌ام.»',
        flagOnInteract: 'read_homeowner_note1',
      },
      {
        id: 'note_homeowner_kitchen',
        kind: 'note',
        name: 'دفترچه یادداشت آشپزخانه',
        x: 4.8,
        z: 3.2,
        title: 'زمان قطع برق',
        body: '«برق تمام محله دقیقاً ساعت ۴ عصر قطع شد. همین عدد رقم دوم رمز اتاق خواب است.»',
        flagOnInteract: 'read_homeowner_note2',
      },
      {
        id: 'note_homeowner_study',
        kind: 'note',
        name: 'نامه روی میز مطالعه',
        x: -5.2,
        z: -5.8,
        title: 'نامه آزمایشگاه مرکزی',
        body: '«پرونده نهایی در اتاق شماره ۸ آزمایشگاه ثبت شده است. رقم سوم رمز اتاق خواب: ۸. (رمز کامل: ۲۴۸)»',
        flagOnInteract: 'read_homeowner_note3',
      },
      {
        id: 'puzzle_btn_bedroom',
        kind: 'puzzle',
        name: 'صفحه‌کلید رمز اتاق خواب',
        x: 3.6,
        z: -0.9,
        puzzleId: 'puzzle_homeowner_keypad',
      },
      {
        id: 'pickup_bedroom_stash',
        kind: 'pickup',
        name: 'صندوقچه اضطراری استاد فرهادی',
        x: 7.0,
        z: -2.8,
        requireFlag: 'unlocked_homeowner_bedroom',
        rewardCoins: 35,
        rewardItemId: 'medkit',
        rewardItemQty: 1,
      },
      {
        id: 'pickup_kitchen_food',
        kind: 'pickup',
        name: 'جیره غذایی روی پیشخوان',
        x: 6.4,
        z: 3.5,
        rewardItemId: 'food_ration',
        rewardItemQty: 1,
      },
    ],
    lights: [
      { x: -3.2, y: 2.9, z: 2.5, color: 0xffd79e, intensity: 14 },
      { x: 5.5, y: 2.9, z: 3.0, color: 0xffe8c2, intensity: 12 },
      { x: -4.5, y: 2.9, z: -4.5, color: 0xffd08a, intensity: 12 },
      { x: 5.0, y: 2.9, z: -4.5, color: 0x9ec5e6, intensity: 10 },
    ],
  },

  // 2. Blue Slate House (خانه خانواده رضایی) — Study & Locked Basement Hatch
  house_blue_study: {
    id: 'house_blue_study',
    name: 'فضای داخلی خانه آبی (خانواده رضایی)',
    subtitle: 'راهرو · اتاق غذاخوری · اتاق مطالعه · دریچه زیرزمین',
    width: 17,
    depth: 15,
    height: 3.3,
    spawnX: 0,
    spawnZ: 5.8,
    spawnYaw: 0,
    floorTheme: 'warm_wood',
    wallColor: 0xcbd6de,
    ambientColor: 0xdbeeff,
    rooms: [
      { label: 'راهرو ورودی', x: 0, z: 4, w: 14, d: 5 },
      { label: 'اتاق مطالعه', x: -4, z: -3, w: 8, d: 8 },
      { label: 'دریچه زیرزمین', x: 4.5, z: -3, w: 7, d: 8 },
    ],
    walls: [
      { x: -4.2, z: 0.8, w: 5.2, d: 0.3 },
      { x: 4.6, z: 0.8, w: 5.0, d: 0.3 },
      { x: 0.6, z: -3.2, w: 0.3, d: 7.8 },
    ],
    doors: [
      {
        id: 'int_door_basement',
        x: 1.5,
        z: 0.8,
        w: 2.0,
        d: 0.25,
        lockedByFlag: 'unlocked_blue_basement',
        puzzleId: 'puzzle_blue_basement',
        label: 'دریچه قفل‌شده زیرزمین',
      },
    ],
    props: [
      { kind: 'rug', x: -4, z: -3, solid: false },
      { kind: 'desk', x: -4.8, z: -4.8, solid: true, w: 2.2, d: 1.0 },
      { kind: 'bookshelf', x: -7.6, z: -2.2, rotY: Math.PI / 2, solid: true, w: 3.0, d: 0.6 },
      { kind: 'sofa', x: -2.8, z: -1.5, solid: true, w: 2.2, d: 0.9 },
      { kind: 'table', x: 4.5, z: 4.0, solid: true, w: 1.8, d: 1.1 },
      { kind: 'bathtub', x: 6.4, z: -5.2, solid: true, w: 2.0, d: 1.2 },
      { kind: 'crate', x: 3.6, z: -4.6, solid: true, w: 1.2, d: 1.2 },
      { kind: 'radio', x: -4.2, z: 4.2, solid: true, w: 0.8, d: 0.6 },
      { kind: 'plant', x: -6.8, z: 5.5, solid: true, w: 0.7, d: 0.7 },
    ],
    interactables: [
      { id: 'exit_blue', kind: 'exit', name: 'خروج به محله مسکونی', x: 0, z: 6.9 },
      {
        id: 'note_blue_desk',
        kind: 'note',
        name: 'دفترچه مطالعه خانواده رضایی',
        x: -4.8,
        z: -4.8,
        title: 'رمز دریچه زیرزمین',
        body: '«برای جلوگیری از ورود مبتلایان، دریچه زیرزمین را قفل کردیم. رمز سه‌رقمی: ۳۶۱ — درون زیرزمین یک زنگوله حواس‌پرتی و یادداشت کارخانه هست.»',
      },
      {
        id: 'blue_radio',
        kind: 'radio_clue',
        name: 'رادیو موج کوتاه',
        x: -4.2,
        z: 4.2,
        title: 'پیام رادیویی محلی',
        body: '«صدای ضبط‌شده: ...اگر از محدوده صنعتی می‌گذرید، ژنراتور جنوبی را با فیوز انبار شمالی روشن کنید...»',
      },
      {
        id: 'puzzle_btn_basement',
        kind: 'puzzle',
        name: 'قفل رمزدار زیرزمین',
        x: 1.8,
        z: 1.4,
        puzzleId: 'puzzle_blue_basement',
      },
      {
        id: 'pickup_basement_coins',
        kind: 'pickup',
        name: 'صندوق ابزار زیرزمین',
        x: 3.6,
        z: -4.6,
        requireFlag: 'unlocked_blue_basement',
        rewardCoins: 30,
        rewardItemId: 'shield_charm',
        rewardItemQty: 1,
      },
    ],
    lights: [
      { x: 0, y: 2.8, z: 4.0, color: 0xffe4bd, intensity: 12 },
      { x: -4.0, y: 2.8, z: -3.2, color: 0xffd594, intensity: 13 },
      { x: 4.5, y: 2.8, z: -3.2, color: 0x8cc2e0, intensity: 10 },
    ],
  },

  // 3. Cream Stucco House (خانه بایگانی) — Chronological Family Outbreak Timeline
  house_cream_archive: {
    id: 'house_cream_archive',
    name: 'فضای داخلی خانه بایگانی',
    subtitle: 'تالار اسناد · کتابخانه · بایگانی وقایع شیوع',
    width: 16,
    depth: 14,
    height: 3.4,
    spawnX: 0,
    spawnZ: 5.4,
    spawnYaw: 0,
    floorTheme: 'tile',
    wallColor: 0xe3dac6,
    ambientColor: 0xffe9c7,
    rooms: [
      { label: 'تالار مطالعه', x: 0, z: 1.5, w: 14, d: 8 },
      { label: 'بایگانی اسناد', x: 0, z: -4.5, w: 14, d: 4.5 },
    ],
    walls: [
      { x: -4.2, z: -2.0, w: 5.8, d: 0.3 },
      { x: 4.2, z: -2.0, w: 5.8, d: 0.3 },
    ],
    doors: [],
    props: [
      { kind: 'rug', x: 0, z: 1.2, solid: false },
      { kind: 'bookshelf', x: -6.4, z: -4.2, solid: true, w: 2.8, d: 0.6 },
      { kind: 'bookshelf', x: 6.4, z: -4.2, solid: true, w: 2.8, d: 0.6 },
      { kind: 'desk', x: 0, z: -4.6, solid: true, w: 2.4, d: 1.0 },
      { kind: 'sofa', x: -4.6, z: 2.0, rotY: Math.PI / 2, solid: true, w: 2.2, d: 0.9 },
      { kind: 'sofa', x: 4.6, z: 2.0, rotY: -Math.PI / 2, solid: true, w: 2.2, d: 0.9 },
      { kind: 'table', x: 0, z: 1.4, solid: true, w: 1.8, d: 1.2 },
    ],
    interactables: [
      { id: 'exit_archive', kind: 'exit', name: 'خروج به محله مسکونی', x: 0, z: 6.4 },
      {
        id: 'note_archive_clue1',
        kind: 'note',
        name: 'سند خانوادگی اول (تاریخ: هفته اول)',
        x: -4.2,
        z: -4.2,
        title: 'گزارش اول: مه آلود',
        body: '«در اولین روز بحران، مه غلیظی با بوی غیرعادی نزدیک تأسیسات صنعتی شمال شرقی مشاهده شد.»',
      },
      {
        id: 'note_archive_clue2',
        kind: 'note',
        name: 'سند خانوادگی دوم (تاریخ: هفته دوم)',
        x: 4.2,
        z: -4.2,
        title: 'گزارش دوم: خاموشی کارخانه',
        body: '«دو روز بعد، برق بخش‌های صنعتی قطع شد و آژیر ایمنی کارخانه‌ها به صدا درآمد.»',
      },
      {
        id: 'puzzle_btn_timeline',
        kind: 'puzzle',
        name: 'میز مرتب‌سازی پرونده خانوادگی',
        x: 0,
        z: -4.2,
        puzzleId: 'puzzle_archive_timeline',
      },
      {
        id: 'pickup_archive_bonus',
        kind: 'pickup',
        name: 'سکه یادگاری',
        x: 0,
        z: 1.4,
        rewardCoins: 25,
      },
    ],
    lights: [
      { x: 0, y: 2.9, z: 1.5, color: 0xffe4bd, intensity: 14 },
      { x: 0, y: 2.9, z: -4.5, color: 0xffcf87, intensity: 12 },
    ],
  },

  // 4. Shop Interior (انبار فروشگاه آقا کریم)
  house_shop_backroom: {
    id: 'house_shop_backroom',
    name: 'فضای داخلی فروشگاه آقا کریم',
    subtitle: 'سالن فروشگاه · قفسه‌ها · انبار پشتی',
    width: 14,
    depth: 12,
    height: 3.2,
    spawnX: 0,
    spawnZ: 4.6,
    spawnYaw: 0,
    floorTheme: 'shop',
    wallColor: 0xd9cbb8,
    ambientColor: 0xffe8c4,
    rooms: [
      { label: 'فروشگاه', x: 0, z: 1.5, w: 12, d: 7 },
      { label: 'انبار پشتی', x: 0, z: -3.5, w: 12, d: 4 },
    ],
    walls: [
      { x: -3.5, z: -1.5, w: 5.0, d: 0.3 },
      { x: 3.5, z: -1.5, w: 5.0, d: 0.3 },
    ],
    doors: [],
    props: [
      { kind: 'kitchen_counter', x: 0, z: 0.5, solid: true, w: 4.0, d: 0.9 },
      { kind: 'bookshelf', x: -5.4, z: 1.8, rotY: Math.PI / 2, solid: true, w: 3.0, d: 0.6 },
      { kind: 'bookshelf', x: 5.4, z: 1.8, rotY: -Math.PI / 2, solid: true, w: 3.0, d: 0.6 },
      { kind: 'crate', x: -3.5, z: -3.5, solid: true, w: 1.4, d: 1.4 },
      { kind: 'crate', x: 3.5, z: -3.5, solid: true, w: 1.4, d: 1.4 },
      { kind: 'radio', x: 0, z: -3.8, solid: true, w: 0.9, d: 0.6 },
    ],
    interactables: [
      { id: 'exit_shop', kind: 'exit', name: 'خروج به محله مسکونی', x: 0, z: 5.3 },
      {
        id: 'shop_radio',
        kind: 'radio_clue',
        name: 'رادیو قدیمی انبار',
        x: 0,
        z: -3.8,
        title: 'گزارش رادیویی محله',
        body: '«آقا کریم از همه می‌خواهد مراقب منابع باشند؛ کلید دروازه شرقی با تحویل چرخ‌دنده برنجی کنار چاه آب ساخته می‌شود.»',
      },
      {
        id: 'shop_backroom_crate',
        kind: 'pickup',
        name: 'جیره انبار پشتی',
        x: -3.5,
        z: -3.5,
        rewardCoins: 15,
        rewardItemId: 'food_ration',
        rewardItemQty: 1,
      },
    ],
    lights: [
      { x: 0, y: 2.7, z: 2.0, color: 0xffe2b3, intensity: 14 },
      { x: 0, y: 2.7, z: -3.5, color: 0xffd088, intensity: 10 },
    ],
  },
};
