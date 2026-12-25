import { DialogueNode } from './types';

export const DIALOGUES: Record<string, DialogueNode> = {
  // Region 1: Sara (Explicitly female survivor!)
  sara_intro: {
    id: 'sara_intro',
    speaker: 'سارا (بازمانده محله)',
    portraitKey: 'survivor',
    text: 'سلام! چقدر خوشحالم که هنوز یک نفر سالم توی این محله می‌بینم. من سارا هستم؛ چند روزی است که ویروس رفتار بعضی از همسایه‌ها را تغییر داده. بهتر است خمیده (Ctrl) و بی‌صدا از کنارشان بگذری و داخل خانه‌ها را هم خوب بگردی.',
    options: [
      {
        label: 'داخل خانه‌ها چه چیزی پیدا می‌شود؟',
        nextId: 'sara_route',
      },
      {
        label: 'ممنون سارا، این سرنخ‌ها را دنبال می‌کنم.',
        action: { type: 'advance_quest', questId: 'q1_explore' },
      },
    ],
  },
  sara_route: {
    id: 'sara_route',
    speaker: 'سارا (بازمانده محله)',
    portraitKey: 'survivor',
    text: 'خانه‌های محله را که باز کنی، داخلشان یادداشت‌ها، رمزها و سرنخ‌هایی از آغاز شیوع هست! در ضمن دروازه شرقی به محدوده صنعتی وصل می‌شود اما قفل است؛ برای پیدا کردن مسیر، با آقا بزرگمهر در بخش شمالی هم صحبت کن.',
    options: [
      {
        label: 'دریافت کمک یک‌بارمصرف سارا (جیره غذایی)',
        action: { type: 'claim_support', npcId: 'npc_sara' },
      },
      {
        label: 'ممنون سارا، الان می‌روم بررسی کنم.',
        action: { type: 'advance_quest', questId: 'q1_explore' },
      },
    ],
  },
  sara_after: {
    id: 'sara_after',
    speaker: 'سارا (بازمانده محله)',
    portraitKey: 'survivor',
    text: 'چراغ‌قوه را می‌توانی با کلید F روشن کنی و با کلید R پیام‌های رادیویی را بشنوی. اگر هنوز کمک یک‌بارمصرف من را نگرفته‌ای، جیره غذایی‌ام برای توست!',
    options: [
      {
        label: 'دریافت کمک یک‌بارمصرف سارا (جیره غذایی)',
        action: { type: 'claim_support', npcId: 'npc_sara' },
      },
      { label: 'ممنون سارا، مراقب خودت باش!', action: { type: 'close' } },
    ],
  },

  elder_intro: {
    id: 'elder_intro',
    speaker: 'آقا بزرگمهر',
    portraitKey: 'elder',
    text: 'سلام جوان. این محله زمانی آرام‌ترین جای شهر بود. چند هفته پیش مه غلیظی از سمت کارخانه بلند شد و پس از آن بیماری عجیبی میان مردم پخش شد. در خانه بایگانی هم چند سند قدیمی درباره ترتیب وقایع باقی مانده است.',
    options: [
      {
        label: 'چطور می‌توانم از محله خارج شوم؟',
        nextId: 'elder_challenge',
      },
      {
        label: 'دریافت هدیه یک‌بارمصرف آقا بزرگمهر (۱۵ سکه)',
        action: { type: 'claim_support', npcId: 'npc_elder' },
      },
      {
        label: 'فعلاً می‌روم خانه‌ها را بگردم.',
        action: { type: 'close' },
      },
    ],
  },
  elder_challenge: {
    id: 'elder_challenge',
    speaker: 'آقا بزرگمهر',
    portraitKey: 'elder',
    text: 'راه تو از سمت شرق می‌گذرد، اما پیش از آنکه یادداشت قدیمی‌ام درباره مسیرهای امن را بدهم، می‌خواهم یک پرسش ادبی بپرسم تا مطمئن شوم اهل دانش و دقت هستی.',
    options: [
      {
        label: 'بپرسید، آماده‌ام.',
        action: { type: 'open_question', questionId: 'q_res_elder_lit' },
      },
      {
        label: 'بعداً برمی‌گردم.',
        action: { type: 'close' },
      },
    ],
  },
  elder_after: {
    id: 'elder_after',
    speaker: 'آقا بزرگمهر',
    portraitKey: 'elder',
    text: 'یادداشتم همراهت است. به خانه آجری و خانه آبی سر بزن؛ معماهای داخلشان رازهای مهمی دارند. برای باز کردن دروازه شرقی هم چرخ‌دنده کنار چاه آب را به آقا کریم تحویل بده.',
    options: [
      {
        label: 'دریافت هدیه یک‌بارمصرف آقا بزرگمهر (۱۵ سکه)',
        action: { type: 'claim_support', npcId: 'npc_elder' },
      },
      { label: 'سپاسگزارم آقا بزرگمهر.', action: { type: 'close' } },
    ],
  },

  merchant_intro: {
    id: 'merchant_intro',
    speaker: 'آقا کریم (فروشنده)',
    portraitKey: 'merchant',
    text: 'به فروشگاه محله خوش آمدی! می‌توانی با سکه‌هایی که از خانه‌ها و معماها پیدا می‌کنی، بسته درمانی یا زنگوله حواس‌پرتی بخری. انبار پشت مغازه را هم باز گذاشته‌ام اگر خواستی بگردی.',
    options: [
      {
        label: 'فروشگاه را نشان بده.',
        action: { type: 'open_shop' },
      },
      {
        label: 'دریافت هدیه یک‌بارمصرف آقا کریم (زنگوله حواس‌پرتی)',
        action: { type: 'claim_support', npcId: 'npc_merchant' },
      },
      {
        label: 'چرخ‌دنده برنجی را آورده‌ام تا کلید دروازه را بسازی.',
        requireItem: 'gear_part',
        hideIfFlag: 'got_neighborhood_key',
        nextId: 'merchant_make_key',
      },
      {
        label: 'درباره دروازه شرقی بگو.',
        hideIfFlag: 'got_neighborhood_key',
        nextId: 'merchant_key_hint',
      },
      {
        label: 'خداحافظ.',
        action: { type: 'close' },
      },
    ],
  },
  merchant_key_hint: {
    id: 'merchant_key_hint',
    speaker: 'آقا کریم (فروشنده)',
    portraitKey: 'merchant',
    text: 'قفل دروازه به یک چرخ‌دنده برنجی نیاز دارد. اگر از صندوق رمزدار کنار چاه آب آن را بیاوری، همان لحظه کلید دروازه را برایت می‌سازم.',
    options: [
      { label: 'فروشگاه را باز کن.', action: { type: 'open_shop' } },
      { label: 'متوجه شدم.', action: { type: 'close' } },
    ],
  },
  merchant_make_key: {
    id: 'merchant_make_key',
    speaker: 'آقا کریم (فروشنده)',
    portraitKey: 'merchant',
    text: 'عالیه! این همان چرخ‌دنده اصلی است. بفرما، کلید دروازه محله را ساختم! یادت باشد در محدوده صنعتی افراد مبتلا بیشترند و با خم شدن (Ctrl) بهتر دیده نمی‌شوی.',
    options: [
      {
        label: 'کلید را می‌گیرم، ممنون!',
        action: { type: 'advance_quest', questId: 'q1_key' },
      },
    ],
  },

  // Region 2 NPCs
  mechanic_intro: {
    id: 'mechanic_intro',
    speaker: 'فرهاد (مکانیک)',
    portraitKey: 'mechanic',
    text: 'بالاخره یک نفر از محله مسکونی رسید! این محدوده صنعتی بدون برق گیر افتاده. دروازه شرقی که به مرکز درمانی می‌رود کاملاً الکترونیکی است.',
    options: [
      {
        label: 'چطور برق کارخانه را برگردانیم؟',
        nextId: 'mechanic_plan',
      },
      {
        label: 'دریافت کمک یک‌بارمصرف فرهاد (محافظ موقت)',
        action: { type: 'claim_support', npcId: 'npc_mechanic' },
      },
      {
        label: 'وسیله یا تجهیزاتی برای فروش داری؟',
        action: { type: 'open_shop' },
      },
    ],
  },
  mechanic_plan: {
    id: 'mechanic_plan',
    speaker: 'فرهاد (مکانیک)',
    portraitKey: 'mechanic',
    text: 'اول یک فیوز سالم از انبار شمالی بردار. بعد برو کنار ژنراتور جنوبی و مدار تابلو برق را درست کن. وقتی برق وصل شود، می‌توانی کارت دسترسی را از اتاق کنترل شرق برداری.',
    options: [
      {
        label: 'بسیار خب، شروع می‌کنم.',
        action: { type: 'advance_quest', questId: 'q2_entry' },
      },
    ],
  },
  mechanic_after: {
    id: 'mechanic_after',
    speaker: 'فرهاد (مکانیک)',
    portraitKey: 'mechanic',
    text: 'از پل‌های فولادی روی کانال آب عبور کن و اگر نزدیک مبتلایان شدی، خم شو یا یک زنگوله حواس‌پرتی پرتاب کن.',
    options: [
      {
        label: 'دریافت کمک یک‌بارمصرف فرهاد (محافظ موقت)',
        action: { type: 'claim_support', npcId: 'npc_mechanic' },
      },
      { label: 'نمایش فروشگاه', action: { type: 'open_shop' } },
      { label: 'فعلاً خداحافظ.', action: { type: 'close' } },
    ],
  },

  // Region 3 NPCs: Dr. Rad uses STRICT ONE-TIME claim_support!
  doctor_intro: {
    id: 'doctor_intro',
    speaker: 'دکتر راد',
    portraitKey: 'doctor',
    text: 'باورنکردنی است که سالم به مرکز درمانی رسیدی! این‌جا بخش پذیرش امن‌تر است اما آزمایشگاه و داروخانه قفل شده‌اند. من فقط یک بسته درمان کامل ویژه برای شرایط اضطراری نگه داشته‌ام.',
    options: [
      {
        label: 'من می‌توانم کمکتان کنم. چه کاری لازم است؟',
        nextId: 'doctor_plan',
      },
      {
        label: 'درخواست مراقبت درمانی یک‌بارمصرف دکتر راد',
        action: { type: 'claim_support', npcId: 'npc_doctor' },
      },
    ],
  },
  doctor_plan: {
    id: 'doctor_plan',
    speaker: 'دکتر راد',
    portraitKey: 'doctor',
    text: 'ابتدا کلید بخش‌های داخلی را از کمد رمزدار پذیرش پیدا کن. سپس دو پرونده پژوهشی را در اتاق درمان و دفتر پزشکان جمع کن و با خانم نادری در انبار دارو حرف بزن.',
    options: [
      {
        label: 'تمام سعیم را می‌کنم دکتر.',
        action: { type: 'advance_quest', questId: 'q3_entrance' },
      },
    ],
  },
  doctor_after: {
    id: 'doctor_after',
    speaker: 'دکتر راد',
    portraitKey: 'doctor',
    text: 'همه سرنخ‌ها به آزمایشگاه مرکزی ختم می‌شود. مراقب خودت باش و اگر هنوز از مراقبت درمانی ویژه من استفاده نکرده‌ای، فقط یک بار در دسترس است.',
    options: [
      {
        label: 'درخواست مراقبت درمانی یک‌بارمصرف دکتر راد',
        action: { type: 'claim_support', npcId: 'npc_doctor' },
      },
      { label: 'باز کردن فروشگاه امدادی', action: { type: 'open_shop' } },
      { label: 'درباره پرونده‌های ویروس بیشتر بگو.', nextId: 'doctor_lore' },
      { label: 'ادامه می‌دهم.', action: { type: 'close' } },
    ],
  },
  doctor_lore: {
    id: 'doctor_lore',
    speaker: 'دکتر راد',
    portraitKey: 'doctor',
    text: 'نمونه‌های اولیه نشان می‌دهند این ویروس سیستم تصمیم‌گیری انسان‌ها را مختل می‌کند، اما هیچ‌کس از دلیل دقیق شروع آن در تأسیسات قدیمی شهر باخبر نبود. شاید داده‌های آزمایشگاه مرکزی جواب را داشته باشند.',
    options: [{ label: 'ممنون دکتر، بررسی می‌کنم.', action: { type: 'close' } }],
  },

  // Ms. Naderi (Explicitly female lab technician!)
  staff_intro: {
    id: 'staff_intro',
    speaker: 'خانم نادری (پژوهشگر آزمایشگاه)',
    portraitKey: 'staff',
    text: 'من نادری هستم، تکنسین سابق این آزمایشگاه. این پرونده‌ها... همگی به یک محموله آب‌وهوای ناشناخته از سمت برج قدیمی شهر اشاره دارند! یعنی این شیوع تصادفی نبوده است؟',
    options: [
      {
        label: 'چطور می‌توانم از حقیقت مطمئن شوم؟',
        nextId: 'staff_truth',
      },
      {
        label: 'دریافت کمک یک‌بارمصرف خانم نادری (بسته درمانی)',
        action: { type: 'claim_support', npcId: 'npc_staff' },
      },
    ],
  },
  staff_truth: {
    id: 'staff_truth',
    speaker: 'خانم نادری (پژوهشگر آزمایشگاه)',
    portraitKey: 'staff',
    text: 'دستگاه تحلیلگر آزمایشگاه مرکزی هنوز فعال است. نمونه را بررسی کن و ترمینال اصلی را رمزگشایی کن تا گزارش کامل را ببینیم.',
    options: [
      {
        label: 'الان به آزمایشگاه می‌روم.',
        action: { type: 'advance_quest', questId: 'q3_staff' },
      },
    ],
  },
  staff_after: {
    id: 'staff_after',
    speaker: 'خانم نادری (پژوهشگر آزمایشگاه)',
    portraitKey: 'staff',
    text: 'مواظب مبتلای ویژه در راهروی آزمایشگاه باش؛ سرعت تشخیص او بیشتر از بقیه است.',
    options: [
      {
        label: 'دریافت کمک یک‌بارمصرف خانم نادری (بسته درمانی)',
        action: { type: 'claim_support', npcId: 'npc_staff' },
      },
      { label: 'حواسم هست.', action: { type: 'close' } },
    ],
  },
};
